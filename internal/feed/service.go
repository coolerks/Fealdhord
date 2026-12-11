package feed

import (
	"context"
	"crypto/rand"
	"errors"
	"github.com/coolerks/Fealdhord/internal/app"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
	"log/slog"
	"net/http"
	"strings"
	"time"
)

type Repository interface {
	Subscriptions(context.Context, bool) ([]database.Subscription, error)
	GetSubscription(context.Context, string) (database.Subscription, error)
	AddSubscription(context.Context, database.SubscriptionInput, []database.ArticleInput, database.FeedCheck) (string, error)
	UpdateSubscription(context.Context, string, int64, database.SubscriptionInput) error
	ArchiveFeed(context.Context, string, int64) error
	RestoreSubscription(context.Context, string, int64) error
	ReorderFeeds(context.Context, []string) error
	Categories(context.Context) ([]database.CategorySummary, error)
}
type Service struct {
	repository   Repository
	fetcher      netpolicy.Fetcher
	now          func() time.Time
	onChange     func()
	iconsAllowed func(context.Context) bool
	afterCommit  func(context.Context, string, *Document)
}

func NewService(repository Repository, fetcher netpolicy.Fetcher, onChange func(), afterCommit func(context.Context, string, *Document), iconsAllowed func(context.Context) bool) *Service {
	return &Service{repository: repository, fetcher: fetcher, now: time.Now, onChange: onChange, afterCommit: afterCommit, iconsAllowed: iconsAllowed}
}

type Feed struct {
	CustomIconURL         string   `json:"custom_icon_url,omitempty"`
	ReaderOpenMode        string   `json:"reader_open_mode,omitempty"`
	AutoTranslateMode     string   `json:"auto_translate_mode,omitempty"`
	AutoReadMode          string   `json:"auto_read_mode,omitempty"`
	AutoReadDays          *int64   `json:"auto_read_days,omitempty"`
	AutoReadBasis         string   `json:"auto_read_basis,omitempty"`
	AutoReadSkipFavorites bool     `json:"auto_read_skip_favorites"`
	SystemKind            string   `json:"system_kind,omitempty"`
	ID                    string   `json:"id"`
	Title                 string   `json:"title"`
	URL                   string   `json:"url"`
	SiteURL               string   `json:"site_url"`
	IconData              string   `json:"icon_data,omitempty"`
	Description           string   `json:"description"`
	Revision              int64    `json:"revision"`
	Archived              bool     `json:"archived"`
	LastError             string   `json:"last_error"`
	NextCheckAt           *string  `json:"next_check_at,omitempty"`
	CategoryIDs           []string `json:"category_ids"`
}
type Page struct {
	Items      []Feed                     `json:"items"`
	Categories []database.CategorySummary `json:"categories"`
}
type ListRequest struct {
	IncludeArchived bool `json:"include_archived"`
}
type URLRequest struct {
	URL string `json:"url"`
}
type IDRequest struct {
	ID string `json:"id"`
}
type RevisionRequest struct {
	ID       string `json:"id"`
	Revision int64  `json:"revision"`
}
type ReorderRequest struct {
	IDs []string `json:"ids"`
}
type ReorderResult struct {
	OK        bool          `json:"ok"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}
type AddRequest struct {
	CustomIconURL         string   `json:"custom_icon_url,omitempty"`
	Icon                  string   `json:"icon,omitempty"`
	IconColor             string   `json:"icon_color,omitempty"`
	UseDefaultIcon        bool     `json:"use_default_icon,omitempty"`
	ReaderOpenMode        string   `json:"reader_open_mode,omitempty"`
	AutoTranslateMode     string   `json:"auto_translate_mode,omitempty"`
	AutoReadMode          string   `json:"auto_read_mode,omitempty"`
	AutoReadDays          *int64   `json:"auto_read_days,omitempty"`
	AutoReadBasis         string   `json:"auto_read_basis,omitempty"`
	AutoReadSkipFavorites *bool    `json:"auto_read_skip_favorites,omitempty"`
	URL                   string   `json:"url"`
	Title                 string   `json:"title"`
	CategoryIDs           []string `json:"category_ids"`
}
type UpdateRequest struct {
	CustomIconURL         string   `json:"custom_icon_url,omitempty"`
	Icon                  string   `json:"icon,omitempty"`
	IconColor             string   `json:"icon_color,omitempty"`
	UseDefaultIcon        *bool    `json:"use_default_icon,omitempty"`
	ApplyExisting         *bool    `json:"apply_existing,omitempty"`
	ReaderOpenMode        string   `json:"reader_open_mode,omitempty"`
	AutoTranslateMode     string   `json:"auto_translate_mode,omitempty"`
	AutoReadMode          string   `json:"auto_read_mode,omitempty"`
	AutoReadDays          *int64   `json:"auto_read_days,omitempty"`
	AutoReadBasis         string   `json:"auto_read_basis,omitempty"`
	AutoReadSkipFavorites *bool    `json:"auto_read_skip_favorites,omitempty"`
	ID                    string   `json:"id"`
	Revision              int64    `json:"revision"`
	URL                   string   `json:"url"`
	Title                 string   `json:"title"`
	CategoryIDs           []string `json:"category_ids"`
}
type Result struct {
	ConfirmationTarget string        `json:"confirmation_target,omitempty"`
	OK                 bool          `json:"ok"`
	Data               *Feed         `json:"data,omitempty"`
	Error              *app.AppError `json:"error,omitempty"`
	RequestID          string        `json:"request_id"`
}
type ListResult struct {
	OK        bool          `json:"ok"`
	Data      *Page         `json:"data,omitempty"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}
type DiscoverData struct {
	Candidates []Candidate `json:"candidates"`
}
type DiscoverResult struct {
	ConfirmationTarget string        `json:"confirmation_target,omitempty"`
	OK                 bool          `json:"ok"`
	Data               *DiscoverData `json:"data,omitempty"`
	Error              *app.AppError `json:"error,omitempty"`
	RequestID          string        `json:"request_id"`
}

func SafeError(err error) *app.AppError {
	code, message, retry := "NetworkError", "无法连接订阅源，请稍后重试。", true
	switch {
	case errors.Is(err, netpolicy.ErrBlocked):
		code, message, retry = "PermissionError", "该地址不允许用于订阅或媒体请求。", false
	case errors.Is(err, netpolicy.ErrInvalidURL), errors.Is(err, database.ErrInvalidInput):
		code, message, retry = "ValidationError", "网址或订阅参数无效。", false
	case errors.Is(err, netpolicy.ErrTooLarge):
		code, message, retry = "ValidationError", "远端内容超过安全大小限制。", false
	case errors.Is(err, errCustomIcon):
		code, message = "IconLoadError", "无法加载自定义图标，请检查图片地址、格式和远程图片设置。"
	case errors.Is(err, ErrParse):
		code, message, retry = "FeedParseError", "订阅内容无法解析，原数据已保留。", true
	case errors.Is(err, ErrNoFeed):
		code, message, retry = "NotFound", "网页没有提供可用订阅地址。", false
	case errors.Is(err, database.ErrNotFound):
		code, message, retry = "NotFound", "订阅已不存在。", false
	case errors.Is(err, database.ErrConflict), errors.Is(err, database.ErrIdentityConflict):
		code, message, retry = "Conflict", "订阅或文章身份已变化，请重新载入。", true
	case errors.Is(err, context.Canceled):
		code, message, retry = "Cancelled", "操作已取消。", false
	case errors.Is(err, context.DeadlineExceeded):
		code, message = "Timeout", "请求超时，请稍后重试。"
	}
	return &app.AppError{Code: code, Message: message, Retryable: retry}
}
func DataError(err error) *app.AppError {
	safe := SafeError(err)
	if safe.Code == "NetworkError" {
		safe.Code = "DatabaseError"
		safe.Message = "无法读取或更新本地订阅，请重试。"
	}
	return safe
}
func wire(row database.Subscription) Feed {
	mode := row.ReaderOpenMode
	if mode == "" {
		mode = "global"
	}
	translateMode := row.AutoTranslateMode
	if translateMode == "" {
		translateMode = "global"
	}
	result := Feed{ID: row.ID, Title: row.Title, URL: row.URL, SiteURL: row.SiteURL, IconData: row.IconData, CustomIconURL: row.CustomIconURL, ReaderOpenMode: mode, AutoTranslateMode: translateMode, AutoReadMode: row.AutoReadMode, AutoReadDays: row.AutoReadDays, AutoReadBasis: row.AutoReadBasis, AutoReadSkipFavorites: row.AutoReadSkipFavorites, SystemKind: row.SystemKind, Description: row.Description, Revision: row.Revision, Archived: row.Archived, LastError: row.LastError, CategoryIDs: row.CategoryIDs}
	if row.NextCheckAt != nil {
		value := time.UnixMilli(*row.NextCheckAt).UTC().Format(time.RFC3339Nano)
		result.NextCheckAt = &value
	}
	if result.CategoryIDs == nil {
		result.CategoryIDs = []string{}
	}
	return result
}
func (s *Service) List(ctx context.Context, request ListRequest) ListResult {
	out := ListResult{RequestID: rand.Text()}
	if s.repository == nil {
		out.Error = &app.AppError{Code: "DatabaseError", Message: "本地订阅数据库不可用。", Retryable: true}
		return out
	}
	rows, err := s.repository.Subscriptions(ctx, request.IncludeArchived)
	if err != nil {
		out.Error = DataError(err)
		return out
	}
	page := &Page{Items: []Feed{}}
	page.Categories, err = s.repository.Categories(ctx)
	if err != nil {
		out.Error = DataError(err)
		return out
	}
	if page.Categories == nil {
		page.Categories = []database.CategorySummary{}
	}
	for _, row := range rows {
		page.Items = append(page.Items, wire(row))
	}
	out.OK = true
	out.Data = page
	return out
}
func (s *Service) Get(ctx context.Context, request IDRequest) Result {
	out := Result{RequestID: rand.Text()}
	if s.repository == nil || request.ID == "" {
		out.Error = SafeError(database.ErrInvalidInput)
		return out
	}
	row, err := s.repository.GetSubscription(ctx, request.ID)
	if err != nil {
		out.Error = DataError(err)
		return out
	}
	value := wire(row)
	out.OK = true
	out.Data = &value
	return out
}
func (s *Service) Discover(ctx context.Context, request URLRequest) DiscoverResult {
	return s.discover(ctx, request, 32, nil)
}

// DiscoverAll retains every eligible result from the bounded source for tool pagination.
func DiscoverAll(ctx context.Context, s *Service, request URLRequest) DiscoverResult {
	return s.discover(ctx, request, 0, nil)
}

func (s *Service) DiscoverWithConfirmation(ctx context.Context, request URLRequest, approved []string) DiscoverResult {
	if len(approved) > netpolicy.MaxRestrictedTargets {
		return DiscoverResult{RequestID: rand.Text(), Error: SafeError(netpolicy.ErrInvalidURL)}
	}
	return s.discover(ctx, request, 32, append([]string{}, approved...))
}

func confirmationTarget(err error) string {
	var confirmation *netpolicy.ConfirmationRequired
	if errors.As(err, &confirmation) {
		return confirmation.Target
	}
	return ""
}

func (s *Service) discover(ctx context.Context, request URLRequest, limit int, approved []string) DiscoverResult {
	out := DiscoverResult{RequestID: rand.Text()}
	if s.fetcher == nil {
		out.Error = SafeError(netpolicy.ErrInvalidURL)
		return out
	}
	candidates, err := discover(ctx, s.fetcher, request.URL, limit, approved)
	if err != nil {
		out.Error = SafeError(err)
		out.ConfirmationTarget = confirmationTarget(err)
		return out
	}
	out.OK = true
	out.Data = &DiscoverData{Candidates: candidates}
	return out
}

// PreviewIcon returns an empty string when a subscription has no usable favicon.
func (s *Service) PreviewIcon(ctx context.Context, request URLRequest) string {
	if s.fetcher == nil || !s.iconsAllowed(ctx) {
		return ""
	}
	document, response, err := FetchDocument(ctx, s.fetcher, request.URL, netpolicy.Request{Timeout: 5 * time.Second})
	if err != nil {
		return ""
	}
	return s.favicon(ctx, document.SiteURL, response.URL)
}

func FetchDocument(ctx context.Context, fetcher netpolicy.Fetcher, raw string, options netpolicy.Request) (*Document, netpolicy.Response, error) {
	response, err := fetcher.Fetch(ctx, raw, options)
	if err != nil {
		return nil, response, err
	}
	if response.Status != http.StatusOK {
		return nil, response, ErrParse
	}
	document, err := Parse(ctx, response.Body, response.URL)
	return document, response, err
}
func ArticleInputs(document *Document) []database.ArticleInput {
	items := make([]database.ArticleInput, 0, len(document.Items))
	for _, item := range document.Items {
		items = append(items, database.ArticleInput{GUID: item.GUID, Title: item.Title, URL: item.URL, Author: item.Author, Summary: item.Summary, HTML: item.HTML, Text: item.Text, FeedContentExplicit: item.ExplicitContent, PublishedAt: item.PublishedAt, UpdatedAt: item.UpdatedAt})
	}
	return items
}
func (s *Service) Add(ctx context.Context, request AddRequest) Result {
	return s.add(ctx, request, nil)
}

func (s *Service) AddWithConfirmation(ctx context.Context, request AddRequest, approved []string) Result {
	if len(approved) > netpolicy.MaxRestrictedTargets {
		return Result{RequestID: rand.Text(), Error: SafeError(netpolicy.ErrInvalidURL)}
	}
	return s.add(ctx, request, append([]string{}, approved...))
}

func (s *Service) add(ctx context.Context, request AddRequest, approved []string) Result {
	if s.repository == nil || s.fetcher == nil {
		return Result{RequestID: rand.Text(), Error: SafeError(database.ErrInvalidInput)}
	}
	document, response, err := FetchDocument(ctx, s.fetcher, request.URL, netpolicy.Request{RestrictedTargets: approved})
	if err != nil {
		result := Result{RequestID: rand.Text(), Error: SafeError(err), ConfirmationTarget: confirmationTarget(err)}
		slog.WarnContext(ctx, "添加订阅抓取失败", "component", "feed", "operation_id", result.RequestID, "code", result.Error.Code)
		return result
	}
	canonical, err := netpolicy.NormalizeURLSyntax(request.URL)
	if err != nil {
		return Result{RequestID: rand.Text(), Error: SafeError(err)}
	}
	title := strings.TrimSpace(request.Title)
	if title == "" {
		title = document.Title
	}
	icon, customURL := "", ""
	if request.CustomIconURL != "" {
		customURL, icon, err = s.customIcon(ctx, request.CustomIconURL)
		if err != nil {
			return Result{RequestID: rand.Text(), Error: SafeError(err)}
		}
	} else if request.Icon != "" || request.IconColor != "" {
		name := request.Icon
		if name == "" {
			name = "radio-tower"
		}
		if !database.ValidIconName(name) || !database.ValidHexColor(request.IconColor) {
			return Result{RequestID: rand.Text(), Error: SafeError(database.ErrInvalidInput)}
		}
		icon = "icon:" + name
		if request.IconColor != "" {
			icon += "|" + request.IconColor
		}
	} else if !request.UseDefaultIcon {
		icon = s.favicon(ctx, document.SiteURL, response.URL)
	}
	now := s.now().UTC().UnixMilli()
	id, err := s.repository.AddSubscription(ctx, database.SubscriptionInput{URL: canonical, RestrictedTargets: approved, Title: title, SiteURL: document.SiteURL, IconData: &icon, CustomIconURL: customURL, ReaderOpenMode: request.ReaderOpenMode, AutoTranslateMode: request.AutoTranslateMode, AutoReadMode: request.AutoReadMode, AutoReadDays: request.AutoReadDays, AutoReadBasis: request.AutoReadBasis, AutoReadSkipFavorites: request.AutoReadSkipFavorites, Description: document.Description, CategoryIDs: request.CategoryIDs}, ArticleInputs(document), database.FeedCheck{At: now, Next: now + int64(30*time.Minute/time.Millisecond), ETag: response.Header.Get("ETag"), LastModified: response.Header.Get("Last-Modified")})
	if err != nil {
		result := Result{RequestID: rand.Text(), Error: DataError(err)}
		slog.ErrorContext(ctx, "保存新订阅失败", "component", "feed", "operation_id", result.RequestID, "code", result.Error.Code)
		return result
	}
	slog.InfoContext(ctx, "已添加订阅", "component", "feed", "feed_id", id, "articles", len(document.Items))
	if s.onChange != nil {
		s.onChange()
	}
	if s.afterCommit != nil {
		s.afterCommit(ctx, id, document)
	}
	return s.Get(ctx, IDRequest{ID: id})
}
func (s *Service) Update(ctx context.Context, request UpdateRequest) Result {
	return s.update(ctx, request, nil)
}

func (s *Service) UpdateWithConfirmation(ctx context.Context, request UpdateRequest, approved []string) Result {
	if len(approved) > netpolicy.MaxRestrictedTargets {
		return Result{RequestID: rand.Text(), Error: SafeError(netpolicy.ErrInvalidURL)}
	}
	return s.update(ctx, request, append([]string{}, approved...))
}

func (s *Service) update(ctx context.Context, request UpdateRequest, approved []string) Result {
	if s.repository == nil {
		return Result{RequestID: rand.Text(), Error: SafeError(database.ErrInvalidInput)}
	}
	old, err := s.repository.GetSubscription(ctx, request.ID)
	if err != nil {
		return Result{RequestID: rand.Text(), Error: DataError(err)}
	}
	if old.Revision != request.Revision {
		return Result{RequestID: rand.Text(), Error: SafeError(database.ErrConflict)}
	}
	readerOpenMode := request.ReaderOpenMode
	if readerOpenMode == "" {
		readerOpenMode = old.ReaderOpenMode
	}
	autoTranslateMode := request.AutoTranslateMode
	if autoTranslateMode == "" {
		autoTranslateMode = old.AutoTranslateMode
	}
	autoReadMode := request.AutoReadMode
	if autoReadMode == "" {
		autoReadMode = old.AutoReadMode
	}
	autoReadDays := request.AutoReadDays
	if autoReadDays == nil && request.AutoReadMode == "" {
		autoReadDays = old.AutoReadDays
	}
	autoReadBasis := request.AutoReadBasis
	if autoReadBasis == "" {
		autoReadBasis = old.AutoReadBasis
	}
	autoReadSkipFav := request.AutoReadSkipFavorites
	if autoReadSkipFav == nil {
		v := old.AutoReadSkipFavorites
		autoReadSkipFav = &v
	}
	input := database.SubscriptionInput{URL: old.URL, Title: request.Title, SiteURL: old.SiteURL, Description: old.Description, ReaderOpenMode: readerOpenMode, AutoTranslateMode: autoTranslateMode, AutoReadMode: autoReadMode, AutoReadDays: autoReadDays, AutoReadBasis: autoReadBasis, AutoReadSkipFavorites: autoReadSkipFav, CategoryIDs: request.CategoryIDs, ApplyExisting: request.ApplyExisting}
	if request.URL != "" {
		input.URL, err = netpolicy.NormalizeURLSyntax(request.URL)
		if err != nil {
			return Result{RequestID: rand.Text(), Error: SafeError(err)}
		}
	}
	iconBase := old.URL
	if input.URL != old.URL {
		if s.fetcher == nil {
			return Result{RequestID: rand.Text(), Error: SafeError(database.ErrInvalidInput)}
		}
		document, response, err := FetchDocument(ctx, s.fetcher, input.URL, netpolicy.Request{RestrictedTargets: approved})
		if err != nil {
			result := Result{RequestID: rand.Text(), Error: SafeError(err), ConfirmationTarget: confirmationTarget(err)}
			slog.WarnContext(ctx, "编辑订阅时抓取失败", "component", "feed", "feed_id", request.ID, "code", result.Error.Code)
			return result
		}
		input.RestrictedTargets = approved
		input.SiteURL = document.SiteURL
		input.Description = document.Description
		iconBase = response.URL
	}
	if request.CustomIconURL != "" {
		if request.CustomIconURL != old.CustomIconURL || old.IconData == "" {
			customURL, icon, err := s.customIcon(ctx, request.CustomIconURL)
			if err != nil {
				return Result{RequestID: rand.Text(), Error: SafeError(err)}
			}
			input.CustomIconURL, input.IconData = customURL, &icon
		}
	} else if request.Icon != "" || request.IconColor != "" {
		name := request.Icon
		if name == "" {
			name = "radio-tower"
		}
		if !database.ValidIconName(name) || !database.ValidHexColor(request.IconColor) {
			return Result{RequestID: rand.Text(), Error: SafeError(database.ErrInvalidInput)}
		}
		icon := "icon:" + name
		if request.IconColor != "" {
			icon += "|" + request.IconColor
		}
		input.IconData = &icon
	} else if request.UseDefaultIcon != nil || (input.URL != old.URL && old.CustomIconURL == "") {
		icon := old.IconData
		switch {
		case request.UseDefaultIcon != nil && *request.UseDefaultIcon:
			icon = ""
		case request.UseDefaultIcon == nil:
			// For old callers, changing the address clears an icon from the old site.
			icon = ""
		case icon == "" || strings.HasPrefix(icon, "icon:") || input.URL != old.URL || old.CustomIconURL != "":
			icon = s.favicon(ctx, input.SiteURL, iconBase)
		}
		input.IconData = &icon
	}
	if err = s.repository.UpdateSubscription(ctx, request.ID, request.Revision, input); err != nil {
		result := Result{RequestID: rand.Text(), Error: DataError(err)}
		slog.WarnContext(ctx, "保存订阅编辑失败", "component", "feed", "feed_id", request.ID, "code", result.Error.Code)
		return result
	}
	slog.InfoContext(ctx, "已更新订阅", "component", "feed", "feed_id", request.ID, "source_changed", input.URL != old.URL)
	if s.onChange != nil {
		s.onChange()
	}
	return s.Get(ctx, IDRequest{ID: request.ID})
}
func (s *Service) Remove(ctx context.Context, request RevisionRequest) Result {
	return s.archive(ctx, request, false)
}
func (s *Service) Restore(ctx context.Context, request RevisionRequest) Result {
	return s.archive(ctx, request, true)
}
func (s *Service) archive(ctx context.Context, request RevisionRequest, restore bool) Result {
	if s.repository == nil {
		return Result{RequestID: rand.Text(), Error: SafeError(database.ErrInvalidInput)}
	}
	var err error
	if restore {
		err = s.repository.RestoreSubscription(ctx, request.ID, request.Revision)
	} else {
		err = s.repository.ArchiveFeed(ctx, request.ID, request.Revision)
	}
	if err != nil {
		result := Result{RequestID: rand.Text(), Error: DataError(err)}
		slog.WarnContext(ctx, "更新订阅归档状态失败", "component", "feed", "feed_id", request.ID, "restore", restore, "code", result.Error.Code)
		return result
	}
	slog.InfoContext(ctx, "已更新订阅归档状态", "component", "feed", "feed_id", request.ID, "restore", restore)
	if s.onChange != nil {
		s.onChange()
	}
	return s.Get(ctx, IDRequest{ID: request.ID})
}
func (s *Service) Reorder(ctx context.Context, request ReorderRequest) ReorderResult {
	out := ReorderResult{RequestID: rand.Text()}
	if s.repository == nil || len(request.IDs) == 0 {
		out.Error = SafeError(database.ErrInvalidInput)
		return out
	}
	if err := s.repository.ReorderFeeds(ctx, request.IDs); err != nil {
		out.Error = DataError(err)
		return out
	}
	out.OK = true
	if s.onChange != nil {
		s.onChange()
	}
	return out
}
