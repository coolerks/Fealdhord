package marketplace

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

const (
	defaultSkillsSHBaseURL = "https://skills.sh"
	maxSkillDownloadBytes  = 32 << 20 // 32 MiB
	skillListCacheTTL      = 10 * time.Minute
)

type skillsSHClient struct {
	baseURL string
	http    *http.Client

	mu        sync.RWMutex
	listCache map[int]skillListCacheEntry
}

type skillListCacheEntry struct {
	result    SkillListResult
	fetchedAt time.Time
}

func newSkillsSHClient(baseURL string, client *http.Client) *skillsSHClient {
	if strings.TrimSpace(baseURL) == "" {
		baseURL = defaultSkillsSHBaseURL
	}
	if client == nil {
		client = newHTTPClient(defaultHTTPTimeout)
	}
	return &skillsSHClient{
		baseURL:   strings.TrimRight(baseURL, "/"),
		http:      client,
		listCache: make(map[int]skillListCacheEntry),
	}
}

type skillsSHSearchResp struct {
	Query  string `json:"query"`
	Count  int    `json:"count"`
	Skills []struct {
		ID       string `json:"id"`
		Source   string `json:"source"`
		SkillID  string `json:"skillId"`
		Name     string `json:"name"`
		Installs int64  `json:"installs"`
	} `json:"skills"`
}

type skillsSHListResp struct {
	Total   int  `json:"total"`
	HasMore bool `json:"hasMore"`
	Page    int  `json:"page"`
	Skills  []struct {
		Source         string  `json:"source"`
		SkillID        string  `json:"skillId"`
		Name           string  `json:"name"`
		Installs       int64   `json:"installs"`
		WeeklyInstalls []int64 `json:"weeklyInstalls"`
		IsOfficial     bool    `json:"isOfficial"`
	} `json:"skills"`
}

func (c *skillsSHClient) ListPopular(ctx context.Context, page int) (SkillListResult, error) {
	if page < 0 {
		page = 0
	}
	c.mu.RLock()
	cached, ok := c.listCache[page]
	c.mu.RUnlock()
	if ok && time.Since(cached.fetchedAt) < skillListCacheTTL {
		return cached.result, nil
	}

	started := time.Now()
	endpoint := fmt.Sprintf("%s/api/skills/all-time/%d", c.baseURL, page)
	var raw skillsSHListResp
	if err := fetchJSON(ctx, c.http, endpoint, 8<<20, &raw); err != nil {
		slog.Warn("拉取 skills.sh 排行榜失败", "component", "marketplace", "provider", ProviderSkillsSH, "page", page, "duration_ms", time.Since(started).Milliseconds(), "error", err)
		if ok {
			return cached.result, nil
		}
		return SkillListResult{}, err
	}

	items := make([]SkillMarketItem, 0, len(raw.Skills))
	for _, s := range raw.Skills {
		source := strings.TrimSpace(s.Source)
		skillID := strings.TrimSpace(s.SkillID)
		name := strings.TrimSpace(s.Name)
		if name == "" {
			name = skillID
		}
		if source == "" || skillID == "" {
			continue
		}
		id := source + "/" + skillID
		var repoURL, marketURL string
		installable := strings.Count(source, "/") == 1 && !strings.ContainsAny(source, " \t\r\n?#")
		if installable {
			repoURL = "https://github.com/" + source
			marketURL = c.baseURL + "/" + id
		}
		items = append(items, SkillMarketItem{
			ID:             id,
			Provider:       ProviderSkillsSH,
			Source:         source,
			SkillID:        skillID,
			Name:           name,
			Installs:       s.Installs,
			WeeklyInstalls: s.WeeklyInstalls,
			IsOfficial:     s.IsOfficial,
			RepoURL:        repoURL,
			MarketURL:      marketURL,
			Installable:    installable,
		})
	}

	res := SkillListResult{
		Provider:  ProviderSkillsSH,
		SourceURL: c.baseURL,
		Items:     items,
		Total:     raw.Total,
		HasMore:   raw.HasMore,
		Page:      page,
	}
	c.mu.Lock()
	c.listCache[page] = skillListCacheEntry{result: res, fetchedAt: time.Now()}
	c.mu.Unlock()
	slog.Info("拉取 skills.sh 排行榜完成", "component", "marketplace", "provider", ProviderSkillsSH, "page", page, "count", len(items), "duration_ms", time.Since(started).Milliseconds())
	return res, nil
}

func (c *skillsSHClient) Search(ctx context.Context, query string, limit int) (SkillSearchResult, error) {
	q := strings.TrimSpace(query)
	if utf8.RuneCountInString(q) < 2 {
		return SkillSearchResult{}, ErrQueryTooShort
	}
	if limit <= 0 {
		limit = 24
	}
	if limit > 100 {
		limit = 100
	}

	started := time.Now()
	endpoint := fmt.Sprintf("%s/api/search?q=%s&limit=%d", c.baseURL, url.QueryEscape(q), limit)
	var raw skillsSHSearchResp
	if err := fetchJSON(ctx, c.http, endpoint, 4<<20, &raw); err != nil {
		slog.Warn("搜索 skills.sh 失败", "component", "marketplace", "provider", ProviderSkillsSH, "duration_ms", time.Since(started).Milliseconds(), "error", err)
		return SkillSearchResult{}, err
	}

	items := make([]SkillMarketItem, 0, len(raw.Skills))
	for _, s := range raw.Skills {
		id := strings.TrimSpace(s.ID)
		source := strings.TrimSpace(s.Source)
		skillID := strings.TrimSpace(s.SkillID)
		name := strings.TrimSpace(s.Name)
		if name == "" {
			name = skillID
		}
		if id == "" && source != "" && skillID != "" {
			id = source + "/" + skillID
		}
		if id == "" || source == "" || skillID == "" {
			continue
		}
		var repoURL, marketURL string
		installable := strings.Count(source, "/") == 1 && !strings.ContainsAny(source, " \t\r\n?#")
		if installable {
			repoURL = "https://github.com/" + source
			marketURL = c.baseURL + "/" + id
		}
		items = append(items, SkillMarketItem{
			ID:          id,
			Provider:    ProviderSkillsSH,
			Source:      source,
			SkillID:     skillID,
			Name:        name,
			Installs:    s.Installs,
			RepoURL:     repoURL,
			MarketURL:   marketURL,
			Installable: installable,
		})
	}
	slog.Info("搜索 skills.sh 完成", "component", "marketplace", "provider", ProviderSkillsSH, "count", len(items), "duration_ms", time.Since(started).Milliseconds())
	return SkillSearchResult{
		Provider:  ProviderSkillsSH,
		Query:     q,
		SourceURL: c.baseURL,
		Items:     items,
		Count:     len(items),
	}, nil
}

func splitOwnerRepo(source string) (string, string, error) {
	parts := strings.Split(strings.Trim(strings.TrimSpace(source), "/"), "/")
	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		return "", "", errors.New("InvalidSkillSource")
	}
	return parts[0], parts[1], nil
}

func (c *skillsSHClient) Download(ctx context.Context, source, skillID string) (SkillDownloadPackage, error) {
	owner, repo, err := splitOwnerRepo(source)
	if err != nil || strings.TrimSpace(skillID) == "" {
		return SkillDownloadPackage{}, ErrMarketInvalidData
	}
	started := time.Now()
	endpoint := fmt.Sprintf("%s/api/download/%s/%s/%s",
		c.baseURL,
		url.PathEscape(owner),
		url.PathEscape(repo),
		url.PathEscape(strings.TrimSpace(skillID)),
	)
	var raw struct {
		Files []SkillDownloadFile `json:"files"`
		Hash  string              `json:"hash"`
	}
	if err := fetchJSON(ctx, c.http, endpoint, maxSkillDownloadBytes, &raw); err != nil {
		slog.Warn("下载 skills.sh 技能失败", "component", "marketplace", "provider", ProviderSkillsSH, "source", source, "skill", skillID, "duration_ms", time.Since(started).Milliseconds(), "error", err)
		return SkillDownloadPackage{}, err
	}
	if len(raw.Files) == 0 {
		return SkillDownloadPackage{}, ErrMarketInvalidData
	}
	slog.Info("下载 skills.sh 技能完成", "component", "marketplace", "provider", ProviderSkillsSH, "source", source, "skill", skillID, "files", len(raw.Files), "duration_ms", time.Since(started).Milliseconds())
	return SkillDownloadPackage{
		ID:     owner + "/" + repo + "/" + strings.TrimSpace(skillID),
		Source: owner + "/" + repo,
		Skill:  strings.TrimSpace(skillID),
		Hash:   strings.TrimSpace(raw.Hash),
		Files:  raw.Files,
	}, nil
}

func (c *skillsSHClient) Audit(ctx context.Context, source, skillID string) (SkillAuditReport, error) {
	owner, repo, err := splitOwnerRepo(source)
	if err != nil || strings.TrimSpace(skillID) == "" {
		return SkillAuditReport{}, ErrMarketInvalidData
	}
	endpoint := fmt.Sprintf("%s/api/v1/skills/audit/%s/%s/%s",
		c.baseURL,
		url.PathEscape(owner),
		url.PathEscape(repo),
		url.PathEscape(strings.TrimSpace(skillID)),
	)
	var raw SkillAuditReport
	if err := fetchJSON(ctx, c.http, endpoint, 1<<20, &raw); err != nil {
		slog.Debug("获取 skills.sh 审计信息失败", "component", "marketplace", "source", source, "skill", skillID, "error", err)
		return SkillAuditReport{}, err
	}
	if raw.Audits == nil {
		raw.Audits = []SkillAuditEntry{}
	}
	return raw, nil
}
