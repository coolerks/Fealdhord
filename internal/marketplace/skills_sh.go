package marketplace

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"net/url"
	"path"
	"sort"
	"strings"
	"sync"
	"sync/atomic"
	"time"
	"unicode/utf8"
)

const (
	defaultSkillsSHBaseURL = "https://skills.sh"
	maxSkillDownloadBytes  = 32 << 20 // 32 MiB
	maxWellKnownIndexBytes = 4 << 20  // 4 MiB
	maxWellKnownFiles      = 2048
	wellKnownDownloadConc  = 6
	skillListCacheTTL      = 10 * time.Minute
)

type skillsSHClient struct {
	baseURL string
	http    *http.Client

	mu             sync.RWMutex
	listCache      map[int]skillListCacheEntry
	wellKnownCache map[string]wellKnownIndexCacheEntry
}

type skillListCacheEntry struct {
	result    SkillListResult
	fetchedAt time.Time
}

type wellKnownSkillsIndex struct {
	Skills []wellKnownSkillEntry `json:"skills"`
}

type wellKnownSkillEntry struct {
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Files       []string `json:"files"`
}

type wellKnownIndexCacheEntry struct {
	index     wellKnownSkillsIndex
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
		baseURL:        strings.TrimRight(baseURL, "/"),
		http:           client,
		listCache:      make(map[int]skillListCacheEntry),
		wellKnownCache: make(map[string]wellKnownIndexCacheEntry),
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
		installable := isInstallableSkillSource(source)
		if installable {
			repoURL = SkillRepoURL(source)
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
		installable := isInstallableSkillSource(source)
		if installable {
			repoURL = SkillRepoURL(source)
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
	trimmed := strings.TrimSpace(source)
	if strings.ContainsAny(trimmed, " \t\r\n?#") || strings.Count(trimmed, "/") != 1 {
		return "", "", errors.New("InvalidSkillSource")
	}
	parts := strings.Split(trimmed, "/")
	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		return "", "", errors.New("InvalidSkillSource")
	}
	return parts[0], parts[1], nil
}

// isWellKnownDomainSource 判断 source 是否为合法的公网域名（支持 /.well-known/skills 协议）。
func isWellKnownDomainSource(source string) bool {
	s := strings.ToLower(strings.TrimSpace(source))
	if len(s) < 4 || len(s) > 253 {
		return false
	}
	if strings.ContainsAny(s, "/\\ \t\r\n?#:@") {
		return false
	}
	if !strings.Contains(s, ".") {
		return false
	}
	if net.ParseIP(s) != nil {
		return false
	}
	if s == "localhost" ||
		strings.HasSuffix(s, ".localhost") ||
		strings.HasSuffix(s, ".local") ||
		strings.HasSuffix(s, ".internal") ||
		strings.HasSuffix(s, ".home.arpa") ||
		strings.HasSuffix(s, ".lan") {
		return false
	}
	labels := strings.Split(s, ".")
	if len(labels) < 2 {
		return false
	}
	for _, label := range labels {
		if len(label) == 0 || len(label) > 63 {
			return false
		}
		if label[0] == '-' || label[len(label)-1] == '-' {
			return false
		}
		for i := 0; i < len(label); i++ {
			ch := label[i]
			if !((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch == '-') {
				return false
			}
		}
	}
	// TLD 不能全为数字（避免八进制/数字主机伪装）。
	tld := labels[len(labels)-1]
	allDigits := true
	for i := 0; i < len(tld); i++ {
		if tld[i] < '0' || tld[i] > '9' {
			allDigits = false
			break
		}
	}
	return !allDigits
}

func isInstallableSkillSource(source string) bool {
	if _, _, err := splitOwnerRepo(source); err == nil {
		return true
	}
	return isWellKnownDomainSource(source)
}

// SkillRepoURL 返回技能来源对应的外部项目或官网链接。
func SkillRepoURL(source string) string {
	if owner, repo, err := splitOwnerRepo(source); err == nil {
		return "https://github.com/" + owner + "/" + repo
	}
	if isWellKnownDomainSource(source) {
		return "https://" + strings.ToLower(strings.TrimSpace(source))
	}
	return ""
}

func cleanWellKnownRelPath(raw string) (string, bool) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" || strings.ContainsAny(trimmed, "\\\x00\r\n?#") || strings.HasPrefix(trimmed, "/") {
		return "", false
	}
	cleaned := path.Clean(trimmed)
	if cleaned == "." || cleaned == "" || strings.HasPrefix(cleaned, "/") || cleaned == ".." || strings.HasPrefix(cleaned, "../") {
		return "", false
	}
	return cleaned, true
}

func escapeRelPathSegments(relPath string) string {
	parts := strings.Split(relPath, "/")
	for i, part := range parts {
		parts[i] = url.PathEscape(part)
	}
	return strings.Join(parts, "/")
}

func hashSkillFiles(files []SkillDownloadFile) string {
	sorted := make([]SkillDownloadFile, len(files))
	copy(sorted, files)
	sort.Slice(sorted, func(i, j int) bool { return sorted[i].Path < sorted[j].Path })
	h := sha256.New()
	for _, f := range sorted {
		_, _ = h.Write([]byte(f.Path))
		_, _ = h.Write([]byte{0})
		_, _ = h.Write([]byte(f.Contents))
		_, _ = h.Write([]byte{0})
	}
	return "sha256:" + hex.EncodeToString(h.Sum(nil))
}

func (c *skillsSHClient) fetchWellKnownIndex(ctx context.Context, domain string) (wellKnownSkillsIndex, error) {
	c.mu.RLock()
	cached, ok := c.wellKnownCache[domain]
	c.mu.RUnlock()
	if ok && time.Since(cached.fetchedAt) < skillListCacheTTL {
		return cached.index, nil
	}

	endpoint := fmt.Sprintf("https://%s/.well-known/skills/index.json", domain)
	var idx wellKnownSkillsIndex
	if err := fetchJSON(ctx, c.http, endpoint, maxWellKnownIndexBytes, &idx); err != nil {
		if ok {
			return cached.index, nil
		}
		return wellKnownSkillsIndex{}, err
	}
	c.mu.Lock()
	c.wellKnownCache[domain] = wellKnownIndexCacheEntry{index: idx, fetchedAt: time.Now()}
	c.mu.Unlock()
	return idx, nil
}

func (c *skillsSHClient) downloadWellKnown(ctx context.Context, domain, skillID string) (SkillDownloadPackage, error) {
	domain = strings.ToLower(strings.TrimSpace(domain))
	skillID = strings.TrimSpace(skillID)
	if !isWellKnownDomainSource(domain) || skillID == "" || strings.ContainsAny(skillID, "/\\ \t\r\n?#") {
		return SkillDownloadPackage{}, ErrMarketInvalidData
	}

	started := time.Now()
	idx, err := c.fetchWellKnownIndex(ctx, domain)
	if err != nil {
		slog.Warn("拉取 .well-known/skills 索引失败", "component", "marketplace", "provider", ProviderSkillsSH, "source", domain, "skill", skillID, "duration_ms", time.Since(started).Milliseconds(), "error", err)
		return SkillDownloadPackage{}, err
	}

	var matched *wellKnownSkillEntry
	for i := range idx.Skills {
		if strings.TrimSpace(idx.Skills[i].Name) == skillID {
			matched = &idx.Skills[i]
			break
		}
	}
	if matched == nil {
		return SkillDownloadPackage{}, ErrMarketNotFound
	}

	rawFiles := matched.Files
	if len(rawFiles) == 0 {
		rawFiles = []string{"SKILL.md"}
	}
	seen := make(map[string]struct{}, len(rawFiles))
	relPaths := make([]string, 0, len(rawFiles))
	for _, raw := range rawFiles {
		cleaned, ok := cleanWellKnownRelPath(raw)
		if !ok {
			return SkillDownloadPackage{}, ErrMarketInvalidData
		}
		if _, dup := seen[cleaned]; dup {
			continue
		}
		seen[cleaned] = struct{}{}
		relPaths = append(relPaths, cleaned)
		if len(relPaths) > maxWellKnownFiles {
			return SkillDownloadPackage{}, ErrMarketInvalidData
		}
	}
	if len(relPaths) == 0 {
		return SkillDownloadPackage{}, ErrMarketInvalidData
	}

	files := make([]SkillDownloadFile, len(relPaths))
	dlCtx, cancel := context.WithCancel(ctx)
	defer cancel()

	var (
		totalBytes atomic.Int64
		firstErr   error
		errOnce    sync.Once
		wg         sync.WaitGroup
		sem        = make(chan struct{}, wellKnownDownloadConc)
	)
	setErr := func(e error) {
		errOnce.Do(func() {
			firstErr = e
			cancel()
		})
	}

	for i, relPath := range relPaths {
		wg.Add(1)
		go func(idx int, rel string) {
			defer wg.Done()
			select {
			case sem <- struct{}{}:
				defer func() { <-sem }()
			case <-dlCtx.Done():
				return
			}
			fileURL := fmt.Sprintf("https://%s/.well-known/skills/%s/%s",
				domain,
				url.PathEscape(skillID),
				escapeRelPathSegments(rel),
			)
			data, fetchErr := fetchBytes(dlCtx, c.http, fileURL, maxSkillDownloadBytes, "*/*")
			if fetchErr != nil {
				setErr(fetchErr)
				return
			}
			if totalBytes.Add(int64(len(data))) > maxSkillDownloadBytes {
				setErr(ErrMarketInvalidData)
				return
			}
			files[idx] = SkillDownloadFile{
				Path:     rel,
				Contents: string(data),
			}
		}(i, relPath)
	}
	wg.Wait()

	if firstErr != nil {
		slog.Warn("下载 .well-known/skills 文件失败", "component", "marketplace", "provider", ProviderSkillsSH, "source", domain, "skill", skillID, "duration_ms", time.Since(started).Milliseconds(), "error", firstErr)
		return SkillDownloadPackage{}, firstErr
	}

	slog.Info("下载 .well-known/skills 技能完成", "component", "marketplace", "provider", ProviderSkillsSH, "source", domain, "skill", skillID, "files", len(files), "bytes", totalBytes.Load(), "duration_ms", time.Since(started).Milliseconds())
	return SkillDownloadPackage{
		ID:     domain + "/" + skillID,
		Source: domain,
		Skill:  skillID,
		Hash:   hashSkillFiles(files),
		Files:  files,
	}, nil
}

func (c *skillsSHClient) Download(ctx context.Context, source, skillID string) (SkillDownloadPackage, error) {
	skillID = strings.TrimSpace(skillID)
	if skillID == "" {
		return SkillDownloadPackage{}, ErrMarketInvalidData
	}
	owner, repo, err := splitOwnerRepo(source)
	if err != nil {
		if isWellKnownDomainSource(source) {
			return c.downloadWellKnown(ctx, source, skillID)
		}
		return SkillDownloadPackage{}, ErrMarketInvalidData
	}
	started := time.Now()
	endpoint := fmt.Sprintf("%s/api/download/%s/%s/%s",
		c.baseURL,
		url.PathEscape(owner),
		url.PathEscape(repo),
		url.PathEscape(skillID),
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
		ID:     owner + "/" + repo + "/" + skillID,
		Source: owner + "/" + repo,
		Skill:  skillID,
		Hash:   strings.TrimSpace(raw.Hash),
		Files:  raw.Files,
	}, nil
}

func (c *skillsSHClient) Audit(ctx context.Context, source, skillID string) (SkillAuditReport, error) {
	skillID = strings.TrimSpace(skillID)
	if skillID == "" {
		return SkillAuditReport{}, ErrMarketInvalidData
	}
	var endpoint string
	if owner, repo, err := splitOwnerRepo(source); err == nil {
		endpoint = fmt.Sprintf("%s/api/v1/skills/audit/%s/%s/%s",
			c.baseURL,
			url.PathEscape(owner),
			url.PathEscape(repo),
			url.PathEscape(skillID),
		)
	} else if isWellKnownDomainSource(source) {
		endpoint = fmt.Sprintf("%s/api/v1/skills/audit/%s/%s",
			c.baseURL,
			url.PathEscape(strings.ToLower(strings.TrimSpace(source))),
			url.PathEscape(skillID),
		)
	} else {
		return SkillAuditReport{}, ErrMarketInvalidData
	}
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
