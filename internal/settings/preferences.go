// Package settings 保存本地界面偏好，不保存文章或凭据。
package settings

import (
	"errors"
	"math"
	"path/filepath"
	"regexp"
	"strings"
	"unicode/utf8"

	"github.com/coolerks/Fealdhord/internal/agentrun"
)

type ScrollAnchor struct {
	ArticleID string  `json:"article_id"`
	Offset    float64 `json:"offset"`
}

type Preferences struct {
	DeveloperMode               bool                    `json:"developer_mode"`
	QuitOnWindowClose           bool                    `json:"quit_on_window_close"`
	RefreshIntervalMinutes      int                     `json:"refresh_interval_minutes"`
	NotificationMode                 string                  `json:"notification_mode"`
	SystemNotificationMode           string                  `json:"system_notification_mode"`
	BellBadgeMode                    string                  `json:"bell_badge_mode"`
	AICompletionNotificationsEnabled bool                    `json:"ai_completion_notifications_enabled"`
	RefreshNotificationsEnabled      bool                    `json:"refresh_notifications_enabled"`
	RefreshToastAutoDismiss          bool                    `json:"refresh_toast_auto_dismiss"`
	ArticleShareCount           int                     `json:"article_share_count"`
	ArticleShareSummaryLimit    int                     `json:"article_share_summary_limit"`
	WebImageFallback            bool                    `json:"web_image_fallback"`
	RemoteImages                string                  `json:"remote_images"`
	MediaCacheEnabled           bool                    `json:"media_cache_enabled"`
	Theme                       string                  `json:"theme"`
	LightThemeID                string                  `json:"light_theme_id"`
	DarkThemeID                 string                  `json:"dark_theme_id"`
	ArticleViewMode             string                  `json:"article_view_mode"`
	ListDensity                 string                  `json:"list_density"`
	ListThumbnail               string                  `json:"list_thumbnail"`
	MasonryImageMode            string                  `json:"masonry_image_mode"`
	Animation                   string                  `json:"animation"`
	FollowSystemReduceMotion    bool                    `json:"follow_system_reduce_motion"`
	SidebarCollapsed            bool                    `json:"sidebar_collapsed"`
	SettingsSidebarCollapsed    bool                    `json:"settings_sidebar_collapsed,omitempty"`
	SettingsSidebarWidth        int                     `json:"settings_sidebar_width,omitempty"`
	SidebarWidth                int                     `json:"sidebar_width"`
	ListWidth                   int                     `json:"list_width"`
	ReaderLayout                string                  `json:"reader_layout"`
	ReaderPinned                bool                    `json:"reader_pinned"`
	ReaderOpen                  bool                    `json:"reader_open"`
	SelectedScopeID             string                  `json:"selected_scope_id"`
	SelectedScope               string                  `json:"selected_scope"`
	SelectedArticleID           string                  `json:"selected_article_id"`
	ScrollAnchors               map[string]ScrollAnchor `json:"scroll_anchors"`
	ReaderToolbarPinned         []string                `json:"reader_toolbar_pinned"`
	SettingsOpenMode            string                  `json:"settings_open_mode"`
	ReaderOpenMode              string                  `json:"reader_open_mode"`
	ReaderAutoRead              bool                    `json:"reader_auto_read"`
	ReaderFontFamily            string                  `json:"reader_font_family"`
	ReaderFontSize              int                     `json:"reader_font_size"`
	ReaderLineHeight            float64                 `json:"reader_line_height"`
	ReaderWidth                 int                     `json:"reader_width"`
	ReaderImageWheel            string                  `json:"reader_image_wheel"`
	ReaderImageBackdropClose    bool                    `json:"reader_image_backdrop_close"`
	ReaderCodeTheme             string                  `json:"reader_code_theme"`
	ChatCodeTheme               string                  `json:"chat_code_theme"`
	ChatFilePreviewCodeTheme    string                  `json:"chat_file_preview_code_theme"`
	ChatToolbarPinned           []string                `json:"chat_toolbar_pinned"`
	ChatShowModelProvider       bool                    `json:"chat_show_model_provider"`
	ChatGenerativeUIEnabled     bool                    `json:"chat_generative_ui_enabled"`
	ChatDefaultWorkspaceDir     string                  `json:"chat_default_workspace_dir"`
	ChatFilesPanelWidth         int                     `json:"chat_files_panel_width,omitempty"`
	ChatModelID                 string                  `json:"chat_model_id"`
	ChatApprovalMode            string                  `json:"chat_approval_mode"`
	ChatApprovalPresentation    string                  `json:"chat_approval_presentation"`
	ChatBusySendMode            string                  `json:"chat_busy_send_mode"`
	ChatMaxRetries              int                     `json:"chat_max_retries"`
	ChatMaxModelRounds          int                     `json:"chat_max_model_rounds"`
	ChatMaxToolCalls            int                     `json:"chat_max_tool_calls"`
	ReaderOutline               string                  `json:"reader_outline"`
	ReaderTranslationDisplay    string                  `json:"reader_translation_display"`
	ListShowTranslated          bool                    `json:"list_show_translated"`
	SelectionToolbarEnabled     bool                    `json:"selection_toolbar_enabled"`
	InlineChatMode              string                  `json:"inline_chat_mode"`
	InlineChatFloatingWidth     int                     `json:"inline_chat_floating_width,omitempty"`
	InlineChatFloatingHeight    int                     `json:"inline_chat_floating_height,omitempty"`
	InlineChatDockedWidth       int                     `json:"inline_chat_docked_width,omitempty"`
	LogRetentionDays            int                     `json:"log_retention_days"`
	LogDir                      string                  `json:"log_dir"`
	AutoReadEnabled             bool                    `json:"auto_read_enabled"`
	AutoReadDays                int                     `json:"auto_read_days"`
	AutoReadBasis               string                  `json:"auto_read_basis"`
	AutoReadSkipFavorites       bool                    `json:"auto_read_skip_favorites"`
	CustomHighlightColors       []string                `json:"custom_highlight_colors,omitempty"`
	HighlightHoverNoteEnabled   bool                    `json:"highlight_hover_note_enabled"`
	ArticleCopyFormat           string                  `json:"article_copy_format"`
	ChatCopyFormat              string                  `json:"chat_copy_format"`
	ClipboardWatchEnabled       bool                    `json:"clipboard_watch_enabled"`
	WindowTranslucentMaterial   bool                    `json:"window_translucent_material"`
	CommandPaletteShowTabs      bool                    `json:"command_palette_show_tabs"`
	SearchJumpToMatch           bool                    `json:"search_jump_to_match"`
	DefaultThemeRadius          string                  `json:"default_theme_radius"`
	DefaultThemeAccent          string                  `json:"default_theme_accent"`
	DefaultThemeSurface         string                  `json:"default_theme_surface"`
	DefaultThemeNavStyle        string                  `json:"default_theme_nav_style"`
	DefaultThemeDensity         string                  `json:"default_theme_density"`
	DefaultStartupScope         string                  `json:"default_startup_scope"`
	TodayStyle                  string                  `json:"today_style"`
	TodayHiddenModules          []string                `json:"today_hidden_modules"`
	TodayBriefingRefreshHours   int                     `json:"today_briefing_refresh_hours"`
	TodayExcludedCategories     []string                `json:"today_excluded_categories"`
	TodayExcludedFeeds          []string                `json:"today_excluded_feeds"`
	OnboardingCompleted         bool                    `json:"onboarding_completed"`
}

const (
	DefaultLogRetentionDays = 7
	MaxLogRetentionDays     = 90
)

func Defaults() Preferences {
	return Preferences{RefreshIntervalMinutes: 30, NotificationMode: "toast", SystemNotificationMode: "background", BellBadgeMode: "count", AICompletionNotificationsEnabled: true, RefreshNotificationsEnabled: false, ArticleShareCount: 10, ArticleShareSummaryLimit: DefaultArticleShareSummaryLimit, ReaderLayout: "fill", ReaderOpenMode: "full", ReaderAutoRead: true, ReaderFontFamily: "sans", RemoteImages: "subscriptions", MediaCacheEnabled: true,
		Theme: "system", LightThemeID: "default", DarkThemeID: "default", SettingsOpenMode: "full", ArticleViewMode: "masonry", ListDensity: "compact", ListThumbnail: "none",
		MasonryImageMode: "original_ratio", Animation: "full", FollowSystemReduceMotion: true,
		SidebarWidth: 248, SettingsSidebarWidth: 220, ListWidth: 360, ReaderOpen: false, SelectedScope: "all",
		ReaderToolbarPinned: []string{"refresh", "favorite", "translate", "summary", "ai"},
		ScrollAnchors:       map[string]ScrollAnchor{}, ReaderFontSize: 17, ReaderLineHeight: 1.7, ReaderWidth: 720,
		ReaderImageWheel: "zoom", ReaderImageBackdropClose: true, ReaderOutline: "ticks", ReaderCodeTheme: "app", ChatCodeTheme: "app",
		ChatFilePreviewCodeTheme: "app", ChatToolbarPinned: []string{"files"}, ChatFilesPanelWidth: 400, ChatGenerativeUIEnabled: true,
		ChatApprovalMode: agentrun.ApprovalAsk, ChatApprovalPresentation: "composer", ChatBusySendMode: "queue", ChatMaxRetries: DefaultChatMaxRetries,
		ChatMaxModelRounds: DefaultChatMaxModelRounds, ChatMaxToolCalls: DefaultChatMaxToolCalls,
		ReaderTranslationDisplay: "bilingual", ListShowTranslated: true,
		SelectionToolbarEnabled: true, InlineChatMode: "floating",
		InlineChatFloatingWidth: 420, InlineChatFloatingHeight: 560, InlineChatDockedWidth: 420,
		LogRetentionDays: DefaultLogRetentionDays,
		AutoReadEnabled:  false, AutoReadDays: 7, AutoReadBasis: "fetched_at", AutoReadSkipFavorites: true,
		HighlightHoverNoteEnabled: true,
		WindowTranslucentMaterial: true,
		CommandPaletteShowTabs:    true,
		SearchJumpToMatch:         true,
		DefaultThemeRadius:        "default",
		DefaultThemeAccent:        "default",
		DefaultThemeSurface:       "default",
		DefaultThemeNavStyle:      "default",
		DefaultThemeDensity:       "default",
		DefaultStartupScope:       "",
		TodayStyle:                "bento",
		TodayHiddenModules:        []string{},
		TodayBriefingRefreshHours: 0,
		TodayExcludedCategories:   []string{},
		TodayExcludedFeeds:        []string{},
		ArticleCopyFormat: "default", ChatCopyFormat: "default",
	}
}

func oneOf(value string, choices ...string) bool {
	for _, choice := range choices {
		if value == choice {
			return true
		}
	}
	return false
}

var codeThemeID = regexp.MustCompile(`^(base16/)?[a-z0-9][a-z0-9-]{0,70}$`)
var colorThemeID = regexp.MustCompile(`^(builtin:)?[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$`)

const (
	maxListWidth                    = 760
	maxChatModelID                  = 128
	MaxArticleShareCount            = 50
	DefaultArticleShareSummaryLimit = 50
	MaxArticleShareSummaryLimit     = 500
	DefaultChatMaxRetries           = 5
	MaxChatMaxRetries               = 10
	DefaultChatMaxModelRounds       = 200
	DefaultChatMaxToolCalls         = 300
)

func validReaderToolbarPinned(actions []string) bool {
	if len(actions) > 9 {
		return false
	}
	seen := make(map[string]bool, len(actions))
	for _, action := range actions {
		if seen[action] || !oneOf(action, "refresh", "favorite", "translate", "summary", "ai", "categories", "read", "view", "original") {
			return false
		}
		seen[action] = true
	}
	return true
}

func validChatToolbarPinned(actions []string) bool {
	if len(actions) > 8 {
		return false
	}
	seen := make(map[string]bool, len(actions))
	for _, action := range actions {
		if seen[action] || !oneOf(action, "files", "open-folder", "context", "new-chat", "branch", "rename", "archive", "delete") {
			return false
		}
		seen[action] = true
	}
	return true
}

func validWorkspaceDir(dir string) bool {
	if dir == "" {
		return true
	}
	return len(dir) <= 1024 && utf8.ValidString(dir) && !strings.ContainsRune(dir, 0) && filepath.IsAbs(dir)
}

func validTodayModules(modules []string) bool {
	if len(modules) > 16 {
		return false
	}
	seen := make(map[string]bool, len(modules))
	for _, m := range modules {
		if seen[m] || !oneOf(m, "briefing", "picks", "rare_gems", "topics", "reading_pace", "read_later", "on_this_day", "today_notes", "feed_pulse", "article_stream") {
			return false
		}
		seen[m] = true
	}
	return true
}

func validIDList(ids []string, maxLen int) bool {
	if len(ids) > maxLen {
		return false
	}
	seen := make(map[string]bool, len(ids))
	for _, id := range ids {
		if id == "" || len(id) > 128 || seen[id] {
			return false
		}
		seen[id] = true
	}
	return true
}

func (p Preferences) Validate() error {
	if !agentrun.ValidApprovalMode(p.ChatApprovalMode) || !oneOf(p.ChatApprovalPresentation, "composer", "dialog") {
		return errors.New("聊天工具审批选项无效。")
	}
	if !oneOf(p.ChatBusySendMode, "queue", "steer") {
		return errors.New("聊天执行中发送模式无效。")
	}
	if p.AutoReadDays < 1 || p.AutoReadDays > 3650 || !oneOf(p.AutoReadBasis, "fetched_at", "sort_at") {
		return errors.New("自动已读配置无效。")
	}
	if !oneOf(p.ArticleCopyFormat, "default", "plain", "rich", "markdown") || !oneOf(p.ChatCopyFormat, "default", "plain", "rich", "markdown") {
		return errors.New("复制格式选项无效。")
	}
	if p.ChatMaxRetries < 0 || p.ChatMaxRetries > MaxChatMaxRetries {
		return errors.New("聊天失败重试次数须为 0 至 10 次。")
	}
	if p.ChatMaxModelRounds < 1 || p.ChatMaxToolCalls < 1 {
		return errors.New("聊天模型轮次与工具调用上限须为正整数。")
	}
	if !codeThemeID.MatchString(p.ReaderCodeTheme) || !codeThemeID.MatchString(p.ChatCodeTheme) || !codeThemeID.MatchString(p.ChatFilePreviewCodeTheme) {
		return errors.New("代码块主题选项无效。")
	}
	if !validChatToolbarPinned(p.ChatToolbarPinned) {
		return errors.New("聊天工具栏选项无效。")
	}
	if !validWorkspaceDir(p.ChatDefaultWorkspaceDir) {
		return errors.New("默认会话文件目录必须是有效的绝对路径。")
	}
	if p.LogRetentionDays < 1 || p.LogRetentionDays > MaxLogRetentionDays {
		return errors.New("日志保留天数须为 1 至 90 天。")
	}
	if !validWorkspaceDir(p.LogDir) {
		return errors.New("日志文件夹必须是有效的绝对路径。")
	}
	if p.ChatFilesPanelWidth < 280 || p.ChatFilesPanelWidth > 720 {
		return errors.New("文件面板宽度超出允许范围。")
	}
	if len(p.ChatModelID) > maxChatModelID {
		return errors.New("聊天模型标识无效。")
	}
	if !validReaderToolbarPinned(p.ReaderToolbarPinned) {
		return errors.New("阅读工具栏选项无效。")
	}
	if p.RefreshIntervalMinutes < 5 || p.RefreshIntervalMinutes > 1440 {
		return errors.New("订阅刷新间隔须为 5 至 1440 分钟。")
	}
	if !oneOf(p.NotificationMode, "toast", "native") {
		return errors.New("通知方式无效。")
	}
	if !oneOf(p.SystemNotificationMode, "background", "always", "off") {
		return errors.New("系统通知策略无效。")
	}
	if !oneOf(p.BellBadgeMode, "count", "dot", "none") {
		return errors.New("通知角标样式无效。")
	}
	if p.ArticleShareCount < 1 || p.ArticleShareCount > MaxArticleShareCount ||
		p.ArticleShareSummaryLimit < 1 || p.ArticleShareSummaryLimit > MaxArticleShareSummaryLimit {
		return errors.New("文章发送条数或摘要字数超出允许范围。")
	}
	if !oneOf(p.ReaderLayout, "fill", "drawer", "split") {
		return errors.New("阅读布局无效。")
	}
	if !oneOf(p.SettingsOpenMode, "full", "dialog") {
		return errors.New("设置打开方式无效。")
	}
	if !oneOf(p.ReaderOpenMode, "feed", "full") {
		return errors.New("文章打开方式无效。")
	}
	if !validReaderFontFamily(p.ReaderFontFamily) {
		return errors.New("阅读字体选项无效。")
	}
	if !oneOf(p.ReaderImageWheel, "zoom", "navigate") || !oneOf(p.ReaderOutline, "ticks", "auto", "fixed", "hidden") {
		return errors.New("看图或目录选项无效。")
	}
	if !oneOf(p.ReaderTranslationDisplay, "bilingual", "translated", "original") {
		return errors.New("阅读器翻译显示方式无效。")
	}
	if !oneOf(p.InlineChatMode, "floating", "docked") {
		return errors.New("文章内 AI 面板展示方式无效。")
	}
	if p.InlineChatFloatingWidth < 320 || p.InlineChatFloatingWidth > 760 ||
		p.InlineChatFloatingHeight < 360 || p.InlineChatFloatingHeight > 960 ||
		p.InlineChatDockedWidth < 320 || p.InlineChatDockedWidth > 760 {
		return errors.New("文章内 AI 面板尺寸超出允许范围。")
	}
	if !oneOf(p.DefaultThemeRadius, "", "default", "sharp", "rounded", "pill") ||
		!oneOf(p.DefaultThemeAccent, "", "default", "cinnabar", "cobalt", "jade", "amber", "violet", "rose") ||
		!oneOf(p.DefaultThemeSurface, "", "default", "outlined", "elevated", "borderless") ||
		!oneOf(p.DefaultThemeNavStyle, "", "default", "bar", "solid", "outline") ||
		!oneOf(p.DefaultThemeDensity, "", "default", "compact", "spacious") {
		return errors.New("默认主题定制选项无效。")
	}
	if !oneOf(p.RemoteImages, "always", "subscriptions", "never") || !oneOf(p.Theme, "light", "dark", "system") || !oneOf(p.ArticleViewMode, "list", "masonry") ||
		!oneOf(p.ListDensity, "compact", "comfortable") || !oneOf(p.ListThumbnail, "none", "small") ||
		!oneOf(p.MasonryImageMode, "original_ratio", "cropped") || !oneOf(p.Animation, "full", "subtle", "off") {
		return errors.New("外观设置选项无效。")
	}
	if !colorThemeID.MatchString(p.LightThemeID) || !colorThemeID.MatchString(p.DarkThemeID) {
		return errors.New("主题标识无效。")
	}
	if p.SettingsSidebarWidth < 160 || p.SettingsSidebarWidth > 300 || p.SidebarWidth < 220 || p.SidebarWidth > 360 || p.ListWidth < 300 || p.ListWidth > maxListWidth ||
		p.ReaderFontSize < 14 || p.ReaderFontSize > 24 || p.ReaderWidth < 680 || p.ReaderWidth > 760 ||
		math.IsNaN(p.ReaderLineHeight) || p.ReaderLineHeight < 1.4 || p.ReaderLineHeight > 2 {
		return errors.New("布局或阅读尺寸超出允许范围。")
	}
	if !oneOf(p.SelectedScope, "today", "all", "unread", "favorites", "featured", "notes", "feed", "category") || ((p.SelectedScope == "feed" || p.SelectedScope == "category") && p.SelectedScopeID == "") || len(p.SelectedScopeID) > 256 || len(p.SelectedArticleID) > 256 || len(p.ScrollAnchors) > 32 {
		return errors.New("视图恢复设置无效。")
	}
	if !oneOf(p.DefaultStartupScope, "", "today", "all", "unread", "featured") {
		return errors.New("默认启动视图选项无效。")
	}
	if !oneOf(p.TodayStyle, "bento", "editorial", "digest", "focus") {
		return errors.New("Today 视图风格选项无效。")
	}
	if !validTodayModules(p.TodayHiddenModules) {
		return errors.New("Today 隐藏模块配置无效。")
	}
	if p.TodayBriefingRefreshHours < 0 || p.TodayBriefingRefreshHours > 168 {
		return errors.New("Today 简报自动刷新频率须为 0 至 168 小时。")
	}
	if !validIDList(p.TodayExcludedCategories, 200) || !validIDList(p.TodayExcludedFeeds, 500) {
		return errors.New("Today 排除来源配置无效。")
	}
	for key, anchor := range p.ScrollAnchors {
		if len(key) > 512 || len(anchor.ArticleID) > 256 || math.IsNaN(anchor.Offset) || math.IsInf(anchor.Offset, 0) || math.Abs(anchor.Offset) > 10_000_000 {
			return errors.New("浏览位置超出允许范围。")
		}
	}
	return nil
}

// normalize 只用于读取旧设置；非法字段分别回退，保留其他有效偏好。
func (p *Preferences) normalize() {
	d := Defaults()
	if !agentrun.ValidApprovalMode(p.ChatApprovalMode) {
		p.ChatApprovalMode = d.ChatApprovalMode
	}
	if !oneOf(p.ChatApprovalPresentation, "composer", "dialog") {
		p.ChatApprovalPresentation = d.ChatApprovalPresentation
	}
	if !oneOf(p.ChatBusySendMode, "queue", "steer") {
		p.ChatBusySendMode = d.ChatBusySendMode
	}
	if p.ChatMaxRetries < 0 || p.ChatMaxRetries > MaxChatMaxRetries {
		p.ChatMaxRetries = d.ChatMaxRetries
	}
	if p.ChatMaxModelRounds < 1 {
		p.ChatMaxModelRounds = d.ChatMaxModelRounds
	}
	if p.ChatMaxToolCalls < 1 {
		p.ChatMaxToolCalls = d.ChatMaxToolCalls
	}
	if !codeThemeID.MatchString(p.ReaderCodeTheme) {
		p.ReaderCodeTheme = d.ReaderCodeTheme
	}
	if !codeThemeID.MatchString(p.ChatCodeTheme) {
		p.ChatCodeTheme = d.ChatCodeTheme
	}
	if !codeThemeID.MatchString(p.ChatFilePreviewCodeTheme) {
		p.ChatFilePreviewCodeTheme = d.ChatFilePreviewCodeTheme
	}
	if p.ChatToolbarPinned == nil || !validChatToolbarPinned(p.ChatToolbarPinned) {
		p.ChatToolbarPinned = d.ChatToolbarPinned
	}
	if !validWorkspaceDir(p.ChatDefaultWorkspaceDir) {
		p.ChatDefaultWorkspaceDir = d.ChatDefaultWorkspaceDir
	}
	if p.LogRetentionDays < 1 || p.LogRetentionDays > MaxLogRetentionDays {
		p.LogRetentionDays = d.LogRetentionDays
	}
	if !validWorkspaceDir(p.LogDir) {
		p.LogDir = d.LogDir
	}
	if p.ChatFilesPanelWidth < 280 || p.ChatFilesPanelWidth > 720 {
		p.ChatFilesPanelWidth = d.ChatFilesPanelWidth
	}
	if len(p.ChatModelID) > maxChatModelID {
		p.ChatModelID = d.ChatModelID
	}
	if p.ReaderToolbarPinned == nil || !validReaderToolbarPinned(p.ReaderToolbarPinned) {
		p.ReaderToolbarPinned = d.ReaderToolbarPinned
	}
	if p.RefreshIntervalMinutes < 5 || p.RefreshIntervalMinutes > 1440 {
		p.RefreshIntervalMinutes = d.RefreshIntervalMinutes
	}
	if !oneOf(p.NotificationMode, "toast", "native") {
		p.NotificationMode = d.NotificationMode
	}
	if !oneOf(p.SystemNotificationMode, "background", "always", "off") {
		p.SystemNotificationMode = d.SystemNotificationMode
	}
	if !oneOf(p.BellBadgeMode, "count", "dot", "none") {
		p.BellBadgeMode = d.BellBadgeMode
	}
	if p.ArticleShareCount < 1 || p.ArticleShareCount > MaxArticleShareCount {
		p.ArticleShareCount = d.ArticleShareCount
	}
	if p.ArticleShareSummaryLimit < 1 || p.ArticleShareSummaryLimit > MaxArticleShareSummaryLimit {
		p.ArticleShareSummaryLimit = d.ArticleShareSummaryLimit
	}
	if p.ReaderLayout == "" && p.ReaderPinned {
		p.ReaderLayout = "split"
	}
	if !oneOf(p.ReaderLayout, "fill", "drawer", "split") {
		p.ReaderLayout = d.ReaderLayout
	}
	if !oneOf(p.SettingsOpenMode, "full", "dialog") {
		p.SettingsOpenMode = d.SettingsOpenMode
	}
	if !oneOf(p.ReaderOpenMode, "feed", "full") {
		p.ReaderOpenMode = d.ReaderOpenMode
	}
	p.ReaderFontFamily = strings.TrimSpace(p.ReaderFontFamily)
	if !validReaderFontFamily(p.ReaderFontFamily) {
		p.ReaderFontFamily = d.ReaderFontFamily
	}
	if !oneOf(p.ReaderImageWheel, "zoom", "navigate") {
		p.ReaderImageWheel = d.ReaderImageWheel
	}
	if !oneOf(p.ReaderOutline, "ticks", "auto", "fixed", "hidden") {
		p.ReaderOutline = d.ReaderOutline
	}
	if !oneOf(p.ReaderTranslationDisplay, "bilingual", "translated", "original") {
		p.ReaderTranslationDisplay = d.ReaderTranslationDisplay
	}
	if !oneOf(p.InlineChatMode, "floating", "docked") {
		p.InlineChatMode = d.InlineChatMode
	}
	if p.InlineChatFloatingWidth < 320 || p.InlineChatFloatingWidth > 760 {
		p.InlineChatFloatingWidth = d.InlineChatFloatingWidth
	}
	if p.InlineChatFloatingHeight < 360 || p.InlineChatFloatingHeight > 960 {
		p.InlineChatFloatingHeight = d.InlineChatFloatingHeight
	}
	if p.InlineChatDockedWidth < 320 || p.InlineChatDockedWidth > 760 {
		p.InlineChatDockedWidth = d.InlineChatDockedWidth
	}
	if !oneOf(p.DefaultThemeRadius, "default", "sharp", "rounded", "pill") {
		p.DefaultThemeRadius = d.DefaultThemeRadius
	}
	if !oneOf(p.DefaultThemeAccent, "default", "cinnabar", "cobalt", "jade", "amber", "violet", "rose") {
		p.DefaultThemeAccent = d.DefaultThemeAccent
	}
	if !oneOf(p.DefaultThemeSurface, "default", "outlined", "elevated", "borderless") {
		p.DefaultThemeSurface = d.DefaultThemeSurface
	}
	if !oneOf(p.DefaultThemeNavStyle, "default", "bar", "solid", "outline") {
		p.DefaultThemeNavStyle = d.DefaultThemeNavStyle
	}
	if !oneOf(p.DefaultThemeDensity, "default", "compact", "spacious") {
		p.DefaultThemeDensity = d.DefaultThemeDensity
	}
	if !oneOf(p.RemoteImages, "always", "subscriptions", "never") {
		p.RemoteImages = d.RemoteImages
	}
	if !oneOf(p.Theme, "light", "dark", "system") {
		p.Theme = d.Theme
	}
	if !colorThemeID.MatchString(p.LightThemeID) {
		p.LightThemeID = d.LightThemeID
	}
	if !colorThemeID.MatchString(p.DarkThemeID) {
		p.DarkThemeID = d.DarkThemeID
	}
	if !oneOf(p.ArticleViewMode, "list", "masonry") {
		p.ArticleViewMode = d.ArticleViewMode
	}
	if !oneOf(p.ListDensity, "compact", "comfortable") {
		p.ListDensity = d.ListDensity
	}
	if !oneOf(p.ListThumbnail, "none", "small") {
		p.ListThumbnail = d.ListThumbnail
	}
	if !oneOf(p.MasonryImageMode, "original_ratio", "cropped") {
		p.MasonryImageMode = d.MasonryImageMode
	}
	if !oneOf(p.Animation, "full", "subtle", "off") {
		p.Animation = d.Animation
	}
	if p.SettingsSidebarWidth < 160 || p.SettingsSidebarWidth > 300 {
		p.SettingsSidebarWidth = d.SettingsSidebarWidth
	}
	if p.SidebarWidth < 220 || p.SidebarWidth > 360 {
		p.SidebarWidth = d.SidebarWidth
	}
	if p.ListWidth < 300 || p.ListWidth > maxListWidth {
		p.ListWidth = d.ListWidth
	}
	if p.ReaderFontSize < 14 || p.ReaderFontSize > 24 {
		p.ReaderFontSize = d.ReaderFontSize
	}
	if p.ReaderWidth < 680 || p.ReaderWidth > 760 {
		p.ReaderWidth = d.ReaderWidth
	}
	if math.IsNaN(p.ReaderLineHeight) || p.ReaderLineHeight < 1.4 || p.ReaderLineHeight > 2 {
		p.ReaderLineHeight = d.ReaderLineHeight
	}
	if !oneOf(p.SelectedScope, "today", "all", "unread", "favorites", "featured", "notes", "feed", "category") {
		p.SelectedScope = d.SelectedScope
	}
	if !oneOf(p.DefaultStartupScope, "", "today", "all", "unread", "featured") {
		p.DefaultStartupScope = d.DefaultStartupScope
	}
	if !oneOf(p.TodayStyle, "bento", "editorial", "digest", "focus") {
		p.TodayStyle = d.TodayStyle
	}
	if p.TodayHiddenModules == nil || !validTodayModules(p.TodayHiddenModules) {
		p.TodayHiddenModules = []string{}
	}
	if p.TodayBriefingRefreshHours < 0 || p.TodayBriefingRefreshHours > 168 {
		p.TodayBriefingRefreshHours = d.TodayBriefingRefreshHours
	}
	if p.TodayExcludedCategories == nil || !validIDList(p.TodayExcludedCategories, 200) {
		p.TodayExcludedCategories = []string{}
	}
	if p.TodayExcludedFeeds == nil || !validIDList(p.TodayExcludedFeeds, 500) {
		p.TodayExcludedFeeds = []string{}
	}
	if len(p.SelectedArticleID) > 256 {
		p.SelectedArticleID = ""
	}
	if len(p.SelectedScopeID) > 256 || ((p.SelectedScope == "feed" || p.SelectedScope == "category") && p.SelectedScopeID == "") {
		p.SelectedScope = "all"
		p.SelectedScopeID = ""
	}
	if p.SelectedScope != "feed" && p.SelectedScope != "category" {
		p.SelectedScopeID = ""
	}
	if p.ScrollAnchors == nil || len(p.ScrollAnchors) > 32 {
		p.ScrollAnchors = d.ScrollAnchors
	}
	for key, anchor := range p.ScrollAnchors {
		if len(key) > 512 || len(anchor.ArticleID) > 256 || math.IsNaN(anchor.Offset) || math.IsInf(anchor.Offset, 0) || math.Abs(anchor.Offset) > 10_000_000 {
			delete(p.ScrollAnchors, key)
		}
	}
}
