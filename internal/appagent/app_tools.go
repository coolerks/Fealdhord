package appagent

import (
	"context"
	"net/url"
	"runtime/debug"
	"slices"

	"github.com/coolerks/Fealdhord/internal/agentrun"
	"github.com/coolerks/Fealdhord/internal/articleai"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/feed"
	"github.com/coolerks/Fealdhord/internal/library"
	"github.com/coolerks/Fealdhord/internal/navigation"
	"github.com/coolerks/Fealdhord/internal/notification"
	"github.com/coolerks/Fealdhord/internal/reader"
	"github.com/coolerks/Fealdhord/internal/refresh"
	"github.com/coolerks/Fealdhord/internal/settings"
	"github.com/coolerks/Fealdhord/internal/theme"
	"github.com/coolerks/Fealdhord/internal/transfer"
)

type Services struct {
	Store         *database.Store
	Transfer      *transfer.API
	Library       *library.Service
	Feed          *feed.Service
	Navigation    *navigation.Service
	Reader        *reader.Service
	Refresh       *refresh.Service
	Settings      *settings.Service
	ArticleAI     *articleai.API
	Notifications *notification.Service
	Themes        *theme.Service
}

type empty struct{}
type id struct {
	ID string `json:"id" jsonschema:"required"`
}
type articleInput struct {
	ID       string `json:"id" jsonschema:"required"`
	Offset   int    `json:"offset,omitempty" jsonschema:"description=续读起点（UTF-8 字节），需与 version 一起使用"`
	Version  string `json:"version,omitempty" jsonschema:"description=先前结果返回的正文版本"`
	PageOnly bool   `json:"page_only,omitempty" jsonschema:"description=只读取一页原文以核对引文"`
}

func toolArticleResult(input articleInput, source, body string, legacy any) any {
	article, err := agentrun.ResumeArticle(agentrun.NewArticleSource(input.ID, source, body), input.Offset, input.Version)
	if err != nil {
		return map[string]string{"error": err.Error()}
	}
	article.PageOnly = input.PageOnly
	return articleResult{source: article, legacy: legacy}
}

type ids struct {
	IDs []string `json:"ids" jsonschema:"required"`
}

func Builtins(s Services) *Registry {
	r := NewRegistry()
	if s.Notifications != nil {
		registerNotificationTools(r, s.Notifications)
		registerAskUserQuestionTool(r)
	}
	registerConfirmPlanTool(r)
	if s.Themes != nil {
		registerThemeTools(r, s.Themes)
	}
	if s.Store != nil {
		r.scopeDB = s.Store.ChatQueries()
	}
	query := func(ctx context.Context, input library.QueryRequest) library.ListResult {
		if input.Scope.Kind == "" {
			input.Scope.Kind = "all"
		}
		switch input.Sort {
		case "":
			if input.Search != "" {
				input.Sort = "relevance"
			} else {
				input.Sort = "published_desc"
			}
		case "newest":
			input.Sort = "published_desc"
		case "oldest":
			input.Sort = "published_asc"
		}
		if input.Limit == 0 {
			input.Limit = 12
		}
		input.Limit = min(input.Limit, 50)
		result := s.Library.Query(ctx, input)
		if result.Data != nil {
			for i := range result.Data.Items {
				result.Data.Items[i].Cover = nil
				result.Data.Items[i].URL = cleanToolURL(result.Data.Items[i].URL)
			}
		}
		return result
	}
	registerPlanningTool(r, "article.list", "按范围、状态、订阅或时间列出文章摘要。scope.kind 可为 all/unread/favorites/featured/feed/category（feed/category 需提供 scope.id），read 可为 all/read/unread，since/until 支持 YYYY-MM-DD（本地时区）或 RFC3339，sort 可为 published_desc/published_asc", query)
	registerPlanningTool(r, "article.search", "按关键词搜索本地文章（含标题、译文标题与译文摘要、作者、订阅源名与正文）。支持英文前缀匹配、\"精确短语\"、-排除词、title:/author:/summary:/feed: 字段限定及 since/until 时间范围，返回稳定文章 ID、命中总数 total_count 与高亮片段 match_snippet", query)
	registerPlanningTool(r, "article.stats", "只读聚合统计文章更新频次与分布。支持 days（默认 30，0 表示全部）、since/until（YYYY-MM-DD 或 RFC3339）、scope（all/unread/favorites/feed/category）与 top_feeds，返回总量、按日更新数、按订阅源与按分类统计", func(ctx context.Context, input database.ArticleStatsQuery) any {
		return s.Library.GetArticleStats(ctx, input)
	})
	registerPlanningTool(r, "reading.stats", "只读查看阅读时长、有效阅读篇数、连续阅读天数、重读排行、24 小时阅读分布与 AI 用量统计。range 可为 7d/30d/1y/all（默认 30d），heatmap_year 可选", func(ctx context.Context, input library.GetReadingStatsRequest) any {
		return s.Library.GetReadingStats(ctx, input)
	})
	registerPlanningTool(r, "reading.day_detail", "只读查看某一自然日（day_key 格式 YYYY-MM-DD）具体阅读的文章明细、时长与重读记录", func(ctx context.Context, input library.GetReadingDayDetailRequest) any {
		return s.Library.GetReadingDayDetail(ctx, input)
	})
	registerPlanningTool(r, "storage.scan", "只读扫描本地文章库、缓存与媒体存储占用及文章时间分布", func(ctx context.Context, _ empty) any {
		return s.Library.ScanStorage(ctx)
	})
	registerPlanningTool(r, "article.get", "读取指定文章的订阅正文，支持续读", func(ctx context.Context, input articleInput) any {
		result := s.Library.Get(ctx, library.IDRequest{ArticleID: input.ID})
		if result.Data == nil {
			return result
		}
		text, source := result.Data.ContentText, "feed"
		if text == "" {
			source = "summary_only"
			if s.Store != nil {
				if article, err := s.Store.ChatQueries().ChatArticleContext(ctx, input.ID); err == nil {
					text = article.Summary
				}
			}
			result.Data.ContentText = text
		}
		return toolArticleResult(input, source, text, struct {
			library.DetailResult
			Source string `json:"source"`
		}{result, source})
	})
	Register(r, "article.extract", "提取已保存文章的原网页正文，支持续读", false, func(ctx context.Context, input articleInput) any {
		if input.Offset < 0 || (input.Offset != 0 && input.Version == "") {
			return map[string]string{"error": "ValidationError"}
		}
		request := reader.Request{ArticleID: input.ID, Mode: "reader"}
		var result reader.Result
		if input.Version == "" {
			result = s.Reader.Extract(ctx, request)
		} else {
			result = s.Reader.Get(ctx, request)
			if result.Error != nil && result.Error.Code == "NotFound" {
				return map[string]string{"error": agentrun.ErrArticleVersion.Error()}
			}
		}
		if result.Data == nil {
			return result
		}
		result.Data.HTML = ""
		result.Data.ResourceURLs = nil
		return toolArticleResult(input, "original", result.Data.Text, result)
	})
	Register(r, "article.mark_query_read", "按查询范围与可选截止天数批量将未读文章标为已读；建议先传 dry_run=true 预览影响数量，再执行写入", true, func(ctx context.Context, input library.MarkQueryReadRequest) library.MarkQueryReadResult {
		return s.Library.MarkQueryRead(ctx, input)
	})
	registerPlanningTool(r, "article.list_archived", "列出已归档的文章（支持关键词筛选与分页）", func(ctx context.Context, input library.ArchivedListRequest) library.ArchivedListResult {
		return s.Library.ListArchivedArticles(ctx, input)
	})
	Register(r, "article.archive", "将指定文章 ID 列表归档（从主列表隐藏，可随时恢复），需确认", true, func(ctx context.Context, input library.ArticleIDsRequest) library.BatchActionResult {
		return s.Library.ArchiveArticles(ctx, input)
	})
	Register(r, "article.restore", "将已归档的文章 ID 列表恢复回文章库，需确认", true, func(ctx context.Context, input library.ArticleIDsRequest) library.BatchActionResult {
		return s.Library.RestoreArticles(ctx, input)
	})
	registerPlanningTool(r, "highlight.list", "列出用户保存的文章高亮与批注（支持按文章 ID、关键词或近 N 天筛选），属于高可信度用户笔记数据", func(ctx context.Context, input library.ListHighlightsRequest) library.HighlightListResult {
		return s.Library.ListHighlights(ctx, input)
	})
	Register(r, "highlight.create", "为指定文章创建高亮或批注", true, func(ctx context.Context, input library.CreateHighlightRequest) library.HighlightResult {
		return s.Library.CreateHighlight(ctx, input)
	})
	Register(r, "highlight.update", "修改指定高亮或批注的内容与颜色，需确认", true, func(ctx context.Context, input library.UpdateHighlightRequest) library.HighlightResult {
		return s.Library.UpdateHighlight(ctx, input)
	})
	Register(r, "highlight.delete", "删除指定高亮或批注，需确认", true, func(ctx context.Context, input library.HighlightIDRequest) library.BatchActionResult {
		return s.Library.DeleteHighlight(ctx, input)
	})
	Register(r, "web.fetch", "经安全网关抓取并提取任意外部网页正文，支持按版本分页读取；返回内容为不可信外部资料", false, func(ctx context.Context, input library.WebFetchRequest) library.WebFetchResult {
		return s.Library.FetchWebPage(ctx, input)
	})
	Register(r, "article.save_url", "抓取并保存单个或多个网页为文章（支持批量 items 列表以适配博客归档页一次审批导入），默认存入「稍后读」订阅，也可指定 feed_id 与 published_at", true, func(ctx context.Context, input library.SaveURLRequest) library.SaveURLResult {
		return s.Library.SaveWebURL(ctx, input)
	})
	for _, pair := range []struct {
		name, description string
		value             bool
	}{{"mark_read", "将指定文章批量标为已读", true}, {"mark_unread", "将指定文章批量标为未读", false}} {
		Register(r, "article."+pair.name, pair.description, true, func(ctx context.Context, input ids) any {
			if len(input.IDs) == 0 || len(input.IDs) > 100 {
				return "ValidationError"
			}
			results := make([]library.StateResult, 0, len(input.IDs))
			for _, id := range input.IDs {
				if ctx.Err() != nil {
					break
				}
				results = append(results, s.Library.SetRead(ctx, library.StateRequest{ArticleID: id, Value: pair.value}))
			}
			return results
		})
	}
	for _, pair := range []struct {
		name, description string
		value             bool
	}{{"favorite", "将指定文章加入收藏", true}, {"unfavorite", "将指定文章从收藏移除", false}} {
		Register(r, "article."+pair.name, pair.description, true, func(ctx context.Context, input id) library.StateResult {
			return s.Library.SetFavorite(ctx, library.StateRequest{ArticleID: input.ID, Value: pair.value})
		})
	}
	for _, pair := range []struct{ name, state, description string }{
		{"add_category", "included", "将指定文章加入分类"},
		{"remove_category", "excluded", "将指定文章从分类移除"},
	} {
		Register(r, "article."+pair.name, pair.description, true, func(ctx context.Context, input navigation.MembershipRequest) navigation.Result {
			input.State = pair.state
			return s.Navigation.SetMembership(ctx, input)
		})
	}
	registerPlanningTool(r, "feed.list", "列出已保存订阅", func(ctx context.Context, input feed.ListRequest) feed.ListResult {
		result := s.Feed.List(ctx, input)
		if result.Data != nil {
			for i := range result.Data.Items {
				redactFeed(&result.Data.Items[i])
			}
		}
		return result
	})
	registerPlanningTool(r, "feed.get", "读取订阅详情", func(ctx context.Context, input feed.IDRequest) feed.Result {
		result := s.Feed.Get(ctx, input)
		if result.Data != nil {
			redactFeed(result.Data)
		}
		return result
	})
	Register(r, "feed.discover", "从指定网页或 HTTP(S) 订阅地址发现订阅，可分页浏览所有发现结果", true, func(ctx context.Context, input feed.URLRequest) feed.DiscoverResult {
		return feed.DiscoverAll(ctx, s.Feed, input)
	})
	Register(r, "feed.add", "添加订阅", true, s.Feed.Add)
	Register(r, "feed.update", "按版本更新订阅", true, s.Feed.Update)
	Register(r, "feed.remove", "归档订阅并保留历史文章", true, s.Feed.Remove)
	Register(r, "feed.restore", "恢复已归档订阅", true, s.Feed.Restore)
	Register(r, "feed.refresh", "刷新指定订阅", true, func(ctx context.Context, input id) any {
		if input.ID == "" {
			return "ValidationError"
		}
		return s.Refresh.Start(ctx, refresh.StartRequest{FeedIDs: []string{input.ID}})
	})
	Register(r, "feed.refresh_all", "刷新全部订阅", true, func(ctx context.Context, _ empty) any { return s.Refresh.Start(ctx, refresh.StartRequest{}) })
	registerPlanningTool(r, "feed.refresh_status", "查询刷新任务进度", s.Refresh.Get)
	Register(r, "feed.cancel_refresh", "取消刷新任务", true, s.Refresh.Cancel)
	registerPlanningTool(r, "category.list", "列出分类及阅读计数", func(ctx context.Context, _ empty) any {
		result := s.Navigation.List(ctx)
		if result.OK {
			return result.Data.Categories
		}
		return result.Error
	})
	registerPlanningTool(r, "category.get", "查找指定分类详情", func(ctx context.Context, input id) any {
		result := s.Navigation.List(ctx)
		if !result.OK {
			return result.Error
		}
		i := slices.IndexFunc(result.Data.Categories, func(value database.CategoryInfo) bool { return value.ID == input.ID })
		if i < 0 {
			return "NotFound"
		}
		return result.Data.Categories[i]
	})
	Register(r, "category.create", "创建分类", true, func(ctx context.Context, input database.CategoryInput) navigation.Result {
		input.ID = ""
		return s.Navigation.Save(ctx, input)
	})
	Register(r, "category.update", "按版本更新分类", true, func(ctx context.Context, input database.CategoryInput) any {
		if input.ID == "" {
			return "ValidationError"
		}
		return s.Navigation.Save(ctx, input)
	})
	registerPlanningTool(r, "category.preview_remove", "预览移除分类的影响", s.Navigation.PreviewDelete)
	Register(r, "category.remove", "按预览版本移除分类，保留文章", true, s.Navigation.Remove)
	registerPlanningTool(r, "category.article_memberships", "查看文章分类关系", s.Navigation.Memberships)
	registerPlanningTool(r, "view.list", "列出应用内置的文章视图", func(_ context.Context, _ empty) []string {
		return []string{"all", "unread", "favorites", "featured"}
	})
	registerPlanningTool(r, "view.get_counts", "获取文章和已读状态计数", func(ctx context.Context, _ empty) any {
		result := s.Navigation.List(ctx)
		if result.OK {
			return result.Data.Totals
		}
		return result.Error
	})
	registerPlanningTool(r, "app.get_settings", "查看公开的阅读偏好", func(ctx context.Context, _ empty) any {
		result := s.Settings.Get(ctx)
		if !result.OK {
			return result.Error
		}
		prefs := result.Data.Preferences
		return map[string]any{"theme": prefs.Theme, "reader_font_size": prefs.ReaderFontSize, "reader_layout": prefs.ReaderLayout, "revision": result.Data.Revision}
	})
	registerAssessmentTools(r, s.ArticleAI)
	for _, preview := range []bool{true, false} {
		name := "article_ai.evaluate"
		if preview {
			name = "article_ai.preview"
		}
		Register(r, name, "运行文章分类或精选评估，可能消耗模型额度", true, func(ctx context.Context, input articleai.Request) any {
			input.Preview = preview
			result, err := s.ArticleAI.Evaluate(ctx, input)
			if err != nil {
				return map[string]string{"error": err.Error()}
			}
			return result
		})
	}
	registerPlanningTool(r, "article_ai.get_featured_assessment", "读取文章现有的精选评分和理由", func(ctx context.Context, input id) any {
		if s.ArticleAI == nil {
			return map[string]string{"error": "StorageError"}
		}
		result, err := s.ArticleAI.FeaturedAssessment(ctx, input.ID)
		if err != nil {
			return map[string]string{"error": err.Error()}
		}
		return result
	})
	registerPlanningTool(r, "article.get_metadata", "按 ID 获取文章标题和摘要", func(ctx context.Context, input id) any {
		if s.Store == nil {
			return map[string]string{"error": "StorageError"}
		}
		item, err := s.Store.ChatQueries().ChatArticleContext(ctx, input.ID)
		if err != nil {
			return map[string]string{"error": "ArticleUnavailable"}
		}
		return map[string]string{"id": input.ID, "title": item.Title, "summary": item.Summary}
	})
	type categoryFeed struct {
		FeedID     string `json:"feed_id"`
		CategoryID string `json:"category_id"`
		Revision   int64  `json:"revision"`
	}
	for _, add := range []bool{true, false} {
		name := "category.remove_feed"
		if add {
			name = "category.add_feed"
		}
		Register(r, name, "更新订阅继承的分类关系", true, func(ctx context.Context, input categoryFeed) any {
			current := s.Feed.Get(ctx, feed.IDRequest{ID: input.FeedID})
			if !current.OK {
				return current.Error
			}
			value := current.Data
			if input.Revision != value.Revision || input.CategoryID == "" {
				return "Conflict"
			}
			categories := slices.Clone(value.CategoryIDs)
			exists := slices.Contains(categories, input.CategoryID)
			if add && !exists {
				categories = append(categories, input.CategoryID)
			}
			if !add {
				categories = slices.DeleteFunc(categories, func(value string) bool { return value == input.CategoryID })
			}
			if categories == nil {
				categories = []string{}
			}
			return s.Feed.Update(ctx, feed.UpdateRequest{ID: value.ID, Revision: value.Revision, Title: value.Title, URL: value.URL, CategoryIDs: categories})
		})
	}
	type readingUpdate struct {
		Revision int64   `json:"revision"`
		Theme    *string `json:"theme,omitempty"`
		FontSize *int    `json:"reader_font_size,omitempty"`
		Layout   *string `json:"reader_layout,omitempty"`
	}
	Register(r, "app.update_reading_settings", "按版本修改主题和阅读排版", true, func(ctx context.Context, input readingUpdate) any {
		result := s.Settings.Get(ctx)
		if !result.OK {
			return result.Error
		}
		prefs := result.Data.Preferences
		if input.Theme != nil {
			prefs.Theme = *input.Theme
		}
		if input.FontSize != nil {
			prefs.ReaderFontSize = *input.FontSize
		}
		if input.Layout != nil {
			prefs.ReaderLayout = *input.Layout
		}
		saved := s.Settings.Update(ctx, settings.UpdateRequest{Preferences: prefs, Revision: input.Revision})
		if !saved.OK {
			return saved.Error
		}
		return map[string]any{"revision": saved.Data.Revision}
	})
	registerPlanningTool(r, "app.get_refresh_settings", "查看订阅自动刷新间隔", func(ctx context.Context, _ empty) any {
		result := s.Settings.Get(ctx)
		if !result.OK {
			return result.Error
		}
		return map[string]any{"revision": result.Data.Revision, "minutes": result.Data.Preferences.RefreshIntervalMinutes}
	})
	type interval struct {
		Revision int64 `json:"revision"`
		Minutes  int   `json:"minutes"`
	}
	Register(r, "app.update_refresh_settings", "按版本修改订阅刷新间隔", true, func(ctx context.Context, input interval) any {
		result := s.Settings.Get(ctx)
		if !result.OK {
			return result.Error
		}
		prefs := result.Data.Preferences
		prefs.RefreshIntervalMinutes = input.Minutes
		saved := s.Settings.Update(ctx, settings.UpdateRequest{Preferences: prefs, Revision: input.Revision})
		if !saved.OK {
			return saved.Error
		}
		return map[string]any{"revision": saved.Data.Revision, "minutes": input.Minutes}
	})
	registerPlanningTool(r, "app.get_version", "读取应用版本", func(_ context.Context, _ empty) any {
		version := "开发版本"
		if info, ok := debug.ReadBuildInfo(); ok && info.Main.Version != "(devel)" {
			version = info.Main.Version
		}
		return map[string]string{"name": "Fealdhord", "version": version}
	})
	registerPlanningTool(r, "app.get_diagnostics", "查看脱敏的刷新状态", func(ctx context.Context, _ empty) any { return refresh.NewAPI(s.Refresh).Current(ctx) })
	registerTool(r, Tool{Name: "opml.preview_import", Description: "打开桌面文件选择器，预览 OPML；需本机用户完成选择",
		RequiresApproval: true, requiresInteraction: true}, func(ctx context.Context, _ empty) any {
		chosen := s.Transfer.ChooseImport(ctx)
		if !chosen.OK || chosen.Data == nil || chosen.Data.Cancelled {
			return chosen
		}
		return s.Transfer.PreviewOPML(ctx, transfer.TokenRequest{Token: chosen.Data.Token})
	})
	Register(r, "opml.import", "导入已预览并由用户确认的 OPML 项", true, s.Transfer.ImportOPML)
	registerTool(r, Tool{Name: "opml.export", Description: "请用户选择保存位置后导出 OPML",
		RequiresApproval: true, requiresInteraction: true}, func(ctx context.Context, _ empty) any {
		chosen := s.Transfer.ChooseExport(ctx)
		if !chosen.OK || chosen.Data == nil || chosen.Data.Cancelled {
			return chosen
		}
		return s.Transfer.ExportOPML(ctx, transfer.TokenRequest{Token: chosen.Data.Token})
	})
	return r
}

func cleanToolURL(value string) string {
	parsed, err := url.Parse(value)
	if err != nil || (parsed.Scheme != "https" && parsed.Scheme != "http") || parsed.Hostname() == "" {
		return ""
	}
	parsed.User = nil
	parsed.RawQuery = ""
	parsed.ForceQuery = false
	parsed.Fragment = ""
	return parsed.String()
}

func redactFeed(value *feed.Feed) {
	value.CustomIconURL = ""
	value.IconData = ""
	value.URL = cleanToolURL(value.URL)
	value.SiteURL = cleanToolURL(value.SiteURL)
}
