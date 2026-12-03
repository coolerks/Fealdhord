package library

import (
	"context"
	"crypto/rand"
	"errors"
	"log/slog"
	"time"

	"github.com/coolerks/Fealdhord/internal/app"
	"github.com/coolerks/Fealdhord/internal/database"
)

type StorageRepository interface {
	ScanStorage(context.Context) (database.StorageStats, error)
	CleanCaches(context.Context, database.CleanCacheOptions) (int64, error)
	CompactDatabase(context.Context) (int64, int64, error)
	PreviewArticleCleanup(context.Context, database.ArticleCleanupFilter) (database.ArticleCleanupPreview, error)
	ExecuteArticleCleanup(context.Context, database.ArticleCleanupFilter, string) (int64, string, error)
}

type mediaHooks struct {
	cacheSize  func(context.Context) (int64, error)
	clearCache func() error
}

//wails:ignore
func (s *Service) SetMediaHooks(cacheSize func(context.Context) (int64, error), clearCache func() error) {
	s.mediaHooks = mediaHooks{cacheSize: cacheSize, clearCache: clearCache}
}

type StorageOverview struct {
	DatabaseBytes         int64                        `json:"database_bytes"`
	FTSBytes              int64                        `json:"fts_bytes"`
	ReaderCacheBytes      int64                        `json:"reader_cache_bytes"`
	ReaderCacheCount      int64                        `json:"reader_cache_count"`
	TranslationCacheBytes int64                        `json:"translation_cache_bytes"`
	TranslationCacheCount int64                        `json:"translation_cache_count"`
	SummaryCacheBytes     int64                        `json:"summary_cache_bytes"`
	SummaryCacheCount     int64                        `json:"summary_cache_count"`
	MediaCacheBytes       int64                        `json:"media_cache_bytes"`
	ArticleCount          int64                        `json:"article_count"`
	ArchivedArticleCount  int64                        `json:"archived_article_count"`
	TimeBuckets           []database.StorageTimeBucket `json:"time_buckets"`
}

type StorageOverviewResult struct {
	OK        bool             `json:"ok"`
	Data      *StorageOverview `json:"data,omitempty"`
	Error     *app.AppError    `json:"error,omitempty"`
	RequestID string           `json:"request_id"`
}

type CleanStorageRequest struct {
	MediaCache       bool `json:"media_cache"`
	ReaderCache      bool `json:"reader_cache"`
	TranslationCache bool `json:"translation_cache"`
	SummaryCache     bool `json:"summary_cache"`
}

type CompactDatabaseData struct {
	BeforeBytes int64 `json:"before_bytes"`
	AfterBytes  int64 `json:"after_bytes"`
}

type CompactDatabaseResult struct {
	OK        bool                 `json:"ok"`
	Data      *CompactDatabaseData `json:"data,omitempty"`
	Error     *app.AppError        `json:"error,omitempty"`
	RequestID string               `json:"request_id"`
}

type ArticleCleanupRequest struct {
	OlderThanDays         int    `json:"older_than_days"`
	Keyword               string `json:"keyword,omitempty"`
	ProtectUnread         bool   `json:"protect_unread"`
	ProtectChatReferenced bool   `json:"protect_chat_referenced"`
	PreviewToken          string `json:"preview_token,omitempty"`
}

type ArticleCleanupPreviewResult struct {
	OK        bool                            `json:"ok"`
	Data      *database.ArticleCleanupPreview `json:"data,omitempty"`
	Error     *app.AppError                   `json:"error,omitempty"`
	RequestID string                          `json:"request_id"`
}

type ArticleCleanupExecuteData struct {
	Deleted      int64  `json:"deleted"`
	SnapshotPath string `json:"snapshot_path,omitempty"`
}

type ArticleCleanupExecuteResult struct {
	OK        bool                       `json:"ok"`
	Data      *ArticleCleanupExecuteData `json:"data,omitempty"`
	Error     *app.AppError              `json:"error,omitempty"`
	RequestID string                     `json:"request_id"`
}

func (s *Service) ScanStorage(ctx context.Context) StorageOverviewResult {
	result := StorageOverviewResult{RequestID: rand.Text()}
	repo, ok := s.repository.(StorageRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	stats, err := repo.ScanStorage(ctx)
	if err != nil {
		result.Error = safeError(err)
		return result
	}
	var mediaBytes int64
	if s.mediaHooks.cacheSize != nil {
		if n, err := s.mediaHooks.cacheSize(ctx); err == nil {
			mediaBytes = n
		}
	}
	result.OK = true
	result.Data = &StorageOverview{
		DatabaseBytes:         stats.DatabaseBytes,
		FTSBytes:              stats.FTSBytes,
		ReaderCacheBytes:      stats.ReaderCacheBytes,
		ReaderCacheCount:      stats.ReaderCacheCount,
		TranslationCacheBytes: stats.TranslationCacheBytes,
		TranslationCacheCount: stats.TranslationCacheCount,
		SummaryCacheBytes:     stats.SummaryCacheBytes,
		SummaryCacheCount:     stats.SummaryCacheCount,
		MediaCacheBytes:       mediaBytes,
		ArticleCount:          stats.ArticleCount,
		ArchivedArticleCount:  stats.ArchivedArticleCount,
		TimeBuckets:           stats.TimeBuckets,
	}
	return result
}

func (s *Service) CleanStorageCaches(ctx context.Context, request CleanStorageRequest) BatchActionResult {
	result := BatchActionResult{RequestID: rand.Text()}
	repo, ok := s.repository.(StorageRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	start := time.Now()
	affected, err := repo.CleanCaches(ctx, database.CleanCacheOptions{
		ReaderCache:      request.ReaderCache,
		TranslationCache: request.TranslationCache,
		SummaryCache:     request.SummaryCache,
	})
	if err != nil {
		slog.ErrorContext(ctx, "清理数据库缓存失败", "component", "library", "error", err)
		result.Error = safeError(err)
		return result
	}
	if request.MediaCache && s.mediaHooks.clearCache != nil {
		if err := s.mediaHooks.clearCache(); err != nil {
			slog.WarnContext(ctx, "清理图片缓存失败", "component", "library", "error", err)
			result.Error = &app.AppError{Code: "MediaError", Message: "清理图片缓存失败，请重试。", Retryable: true}
			return result
		}
	}
	slog.InfoContext(ctx, "存储缓存清理完成", "component", "library", "media", request.MediaCache, "reader", request.ReaderCache, "translation", request.TranslationCache, "summary", request.SummaryCache, "affected", affected, "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &BatchActionData{Affected: affected}
	return result
}

func (s *Service) CompactDatabase(ctx context.Context) CompactDatabaseResult {
	result := CompactDatabaseResult{RequestID: rand.Text()}
	repo, ok := s.repository.(StorageRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	start := time.Now()
	before, after, err := repo.CompactDatabase(ctx)
	if err != nil {
		slog.ErrorContext(ctx, "压缩数据库失败", "component", "library", "error", err)
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "数据库压缩完成", "component", "library", "before_bytes", before, "after_bytes", after, "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &CompactDatabaseData{BeforeBytes: before, AfterBytes: after}
	return result
}

func (s *Service) PreviewArticleCleanup(ctx context.Context, request ArticleCleanupRequest) ArticleCleanupPreviewResult {
	result := ArticleCleanupPreviewResult{RequestID: rand.Text()}
	repo, ok := s.repository.(StorageRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	preview, err := repo.PreviewArticleCleanup(ctx, database.ArticleCleanupFilter{
		OlderThanDays:         request.OlderThanDays,
		Keyword:               request.Keyword,
		ProtectUnread:         request.ProtectUnread,
		ProtectChatReferenced: request.ProtectChatReferenced,
	})
	if err != nil {
		result.Error = safeError(err)
		return result
	}
	result.OK = true
	result.Data = &preview
	return result
}

func (s *Service) ExecuteArticleCleanup(ctx context.Context, request ArticleCleanupRequest) ArticleCleanupExecuteResult {
	result := ArticleCleanupExecuteResult{RequestID: rand.Text()}
	repo, ok := s.repository.(StorageRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	start := time.Now()
	deleted, snap, err := repo.ExecuteArticleCleanup(ctx, database.ArticleCleanupFilter{
		OlderThanDays:         request.OlderThanDays,
		Keyword:               request.Keyword,
		ProtectUnread:         request.ProtectUnread,
		ProtectChatReferenced: request.ProtectChatReferenced,
	}, request.PreviewToken)
	if err != nil {
		if errors.Is(err, database.ErrConflict) {
			slog.WarnContext(ctx, "清理候选已变化", "component", "library", "code", "Conflict")
			result.Error = &app.AppError{Code: "Conflict", Message: "待清理文章已变化，请重新预览。", Retryable: true}
			return result
		}
		slog.ErrorContext(ctx, "批量文章清理失败", "component", "library", "error", err)
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "批量文章清理完成", "component", "library", "deleted", deleted, "snapshot", snap != "", "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &ArticleCleanupExecuteData{Deleted: deleted, SnapshotPath: snap}
	return result
}
