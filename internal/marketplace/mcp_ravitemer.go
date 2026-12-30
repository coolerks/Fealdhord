package marketplace

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	defaultRavitemerBaseURL = "https://ravitemer.github.io/mcp-registry"
	ravitemerCacheTTL       = 6 * time.Hour
	ravitemerCacheFile      = "ravitemer-registry.json"
)

type ravitemerClient struct {
	baseURL  string
	cacheDir string
	http     *http.Client

	mu       sync.RWMutex
	cached   *ravitemerSnapshot
	cachedAt time.Time
}

type ravitemerSnapshot struct {
	Categories []MCPMarketCategory `json:"categories"`
	Items      []MCPMarketItem     `json:"items"`
	ByID       map[string]int      `json:"-"`
	FetchedAt  time.Time           `json:"fetchedAt"`
}

func newRavitemerClient(baseURL, cacheDir string, client *http.Client) *ravitemerClient {
	if strings.TrimSpace(baseURL) == "" {
		baseURL = defaultRavitemerBaseURL
	}
	if client == nil {
		client = newHTTPClient(defaultHTTPTimeout)
	}
	return &ravitemerClient{
		baseURL:  strings.TrimRight(baseURL, "/"),
		cacheDir: cacheDir,
		http:     client,
	}
}

type rawRavitemerRegistry struct {
	Categories []MCPMarketCategory  `json:"categories"`
	Servers    []rawRavitemerServer `json:"servers"`
}

type rawRavitemerServer struct {
	ID                   string                     `json:"id"`
	Name                 string                     `json:"name"`
	Description          string                     `json:"description"`
	Author               string                     `json:"author"`
	URL                  string                     `json:"url"`
	Homepage             string                     `json:"homepage"`
	Icon                 string                     `json:"icon"`
	Version              string                     `json:"version"`
	OfficialRegistryName string                     `json:"officialRegistryName"`
	Category             string                     `json:"category"`
	Tags                 []string                   `json:"tags"`
	Capabilities         []string                   `json:"capabilities"`
	License              string                     `json:"license"`
	Status               string                     `json:"status"`
	Official             bool                       `json:"official"`
	Featured             bool                       `json:"featured"`
	Verified             bool                       `json:"verified"`
	Sponsored            bool                       `json:"sponsored"`
	RepoArchived         bool                       `json:"repoArchived"`
	Stars                int64                      `json:"stars"`
	NPMDownloads         int64                      `json:"npmDownloads"`
	LastCommit           int64                      `json:"lastCommit"`
	UpdatedAt            json.RawMessage            `json:"updatedAt"`
	Installations        []rawRavitemerInstallation `json:"installations"`
}

type rawRavitemerInstallation struct {
	Name          string                 `json:"name"`
	Description   string                 `json:"description"`
	Config        json.RawMessage        `json:"config"`
	Prerequisites []string               `json:"prerequisites"`
	Transports    []string               `json:"transports"`
	Auth          string                 `json:"auth"`
	Recommended   bool                   `json:"recommended"`
	Parameters    []rawRavitemerParam    `json:"parameters"`
}

type rawRavitemerParam struct {
	Name        string `json:"name"`
	Key         string `json:"key"`
	Description string `json:"description"`
	Placeholder string `json:"placeholder"`
	Default     string `json:"default"`
	Required    bool   `json:"required"`
	Secret      bool   `json:"secret"`
}

func (c *ravitemerClient) load(ctx context.Context, forceRefresh bool) (*ravitemerSnapshot, bool, error) {
	c.mu.RLock()
	snap := c.cached
	fresh := snap != nil && time.Since(c.cachedAt) < ravitemerCacheTTL
	c.mu.RUnlock()

	if !forceRefresh && fresh {
		return snap, false, nil
	}

	// 首次内存为空时尝试读取磁盘缓存
	if !forceRefresh && snap == nil {
		if diskSnap := c.readDiskCache(); diskSnap != nil {
			c.mu.Lock()
			c.cached = diskSnap
			c.cachedAt = diskSnap.FetchedAt
			c.mu.Unlock()
			if time.Since(diskSnap.FetchedAt) < ravitemerCacheTTL {
				return diskSnap, false, nil
			}
			snap = diskSnap
		}
	}

	started := time.Now()
	var raw rawRavitemerRegistry
	err := fetchJSON(ctx, c.http, c.baseURL+"/registry.json", 12<<20, &raw)
	if err != nil {
		slog.Warn("拉取精选 MCP 目录失败", "component", "marketplace", "provider", ProviderMCPFeatured, "duration_ms", time.Since(started).Milliseconds(), "error", err)
		if snap != nil {
			return snap, true, nil
		}
		if diskSnap := c.readDiskCache(); diskSnap != nil {
			return diskSnap, true, nil
		}
		return nil, false, err
	}

	next := c.buildSnapshot(raw)
	c.mu.Lock()
	c.cached = next
	c.cachedAt = next.FetchedAt
	c.mu.Unlock()
	c.writeDiskCache(next)

	slog.Info("拉取精选 MCP 目录完成", "component", "marketplace", "provider", ProviderMCPFeatured, "servers", len(next.Items), "categories", len(next.Categories), "duration_ms", time.Since(started).Milliseconds())
	return next, false, nil
}

func (c *ravitemerClient) buildSnapshot(raw rawRavitemerRegistry) *ravitemerSnapshot {
	now := time.Now().UTC()
	items := make([]MCPMarketItem, 0, len(raw.Servers))
	byID := make(map[string]int, len(raw.Servers))
	for _, s := range raw.Servers {
		item := convertRavitemerServer(s)
		if item.ID == "" {
			continue
		}
		byID[item.ID] = len(items)
		items = append(items, item)
	}
	return &ravitemerSnapshot{
		Categories: raw.Categories,
		Items:      items,
		ByID:       byID,
		FetchedAt:  now,
	}
}

func convertRavitemerServer(s rawRavitemerServer) MCPMarketItem {
	id := strings.TrimSpace(s.ID)
	canonical := strings.TrimSpace(s.OfficialRegistryName)
	if canonical == "" {
		canonical = ProviderMCPFeatured + ":" + id
	}
	repoURL, homepage := strings.TrimSpace(s.URL), strings.TrimSpace(s.Homepage)
	if homepage == "" && repoURL != "" && !strings.Contains(strings.ToLower(repoURL), "github.com") {
		homepage = repoURL
		repoURL = ""
	}
	installations := make([]MCPInstallOption, 0, len(s.Installations))
	transportSet := make([]string, 0, 3)
	for i, inst := range s.Installations {
		opt := parseRavitemerInstallation(i, inst)
		installations = append(installations, opt)
		if opt.Transport != "" && opt.Transport != "unknown" && !slices.Contains(transportSet, opt.Transport) {
			transportSet = append(transportSet, opt.Transport)
		}
	}
	// 优先把推荐且受支持的选项排在前面
	sortInstallOptions(installations)

	return MCPMarketItem{
		ID:                   id,
		CanonicalID:          canonical,
		Provider:             ProviderMCPFeatured,
		OfficialRegistryName: strings.TrimSpace(s.OfficialRegistryName),
		Name:                 strings.TrimSpace(s.Name),
		Description:          strings.TrimSpace(s.Description),
		Author:               strings.TrimSpace(s.Author),
		Version:              strings.TrimSpace(s.Version),
		Category:             strings.TrimSpace(s.Category),
		Tags:                 s.Tags,
		Capabilities:         s.Capabilities,
		Icon:                 strings.TrimSpace(s.Icon),
		RepoURL:              repoURL,
		Homepage:             homepage,
		License:              strings.TrimSpace(s.License),
		Status:               strings.TrimSpace(s.Status),
		Official:             s.Official,
		Verified:             s.Verified,
		Featured:             s.Featured,
		Sponsored:            s.Sponsored,
		RepoArchived:         s.RepoArchived,
		Stars:                s.Stars,
		NPMDownloads:         s.NPMDownloads,
		UpdatedAt:            parseFlexibleTimestamp(s.UpdatedAt, s.LastCommit),
		Transports:           transportSet,
		Installations:        installations,
	}
}

func parseFlexibleTimestamp(raw json.RawMessage, fallbackUnix int64) string {
	trimmed := strings.TrimSpace(string(raw))
	if trimmed != "" && trimmed != "null" {
		var str string
		if json.Unmarshal(raw, &str) == nil && str != "" {
			return str
		}
		var num int64
		if json.Unmarshal(raw, &num) == nil && num > 0 {
			return time.Unix(num, 0).UTC().Format(time.RFC3339)
		}
	}
	if fallbackUnix > 0 {
		return time.Unix(fallbackUnix, 0).UTC().Format(time.RFC3339)
	}
	return ""
}

func parseRavitemerInstallation(index int, inst rawRavitemerInstallation) MCPInstallOption {
	opt := MCPInstallOption{
		ID:            fmt.Sprintf("opt-%d", index),
		Name:          strings.TrimSpace(inst.Name),
		Description:   strings.TrimSpace(inst.Description),
		Auth:          strings.ToLower(strings.TrimSpace(inst.Auth)),
		Recommended:   inst.Recommended,
		Prerequisites: inst.Prerequisites,
	}
	if opt.Name == "" {
		opt.Name = fmt.Sprintf("Method %d", index+1)
	}

	// config 既可能是 JSON 字符串，也可能是直接的 JSON 对象
	var cfgBytes []byte
	var cfgStr string
	if json.Unmarshal(inst.Config, &cfgStr) == nil {
		opt.RawConfig = cfgStr
		cfgBytes = []byte(cfgStr)
	} else if len(inst.Config) > 0 {
		opt.RawConfig = string(inst.Config)
		cfgBytes = inst.Config
	}

	var parsed struct {
		Type    string            `json:"type"`
		Command string            `json:"command"`
		Args    []string          `json:"args"`
		URL     string            `json:"url"`
		Env     map[string]string `json:"env"`
		Headers map[string]string `json:"headers"`
	}
	if len(cfgBytes) == 0 || json.Unmarshal(cfgBytes, &parsed) != nil {
		opt.Transport = "unknown"
		opt.Supported = false
		opt.UnsupportedReason = "invalid_template"
		return opt
	}

	opt.Command = strings.TrimSpace(parsed.Command)
	opt.Args = parsed.Args
	opt.Endpoint = strings.TrimSpace(parsed.URL)
	if len(parsed.Env) > 0 {
		opt.EnvTemplate = parsed.Env
	}
	if len(parsed.Headers) > 0 {
		opt.HeadersTemplate = parsed.Headers
	}

	// 推断传输协议
	cfgType := strings.ToLower(strings.TrimSpace(parsed.Type))
	switch {
	case opt.Command != "":
		opt.Transport = "stdio"
		opt.Runtime = filepath.Base(opt.Command)
	case cfgType == "sse":
		opt.Transport = "sse"
	case cfgType == "streamable-http" || cfgType == "http" || opt.Endpoint != "":
		if slices.Contains(inst.Transports, "sse") && !slices.Contains(inst.Transports, "streamable-http") {
			opt.Transport = "sse"
		} else {
			opt.Transport = "streamable-http"
		}
	default:
		opt.Transport = "unknown"
	}

	// 映射参数并推断目标位置（env / header / arg / url）
	for _, p := range inst.Parameters {
		key := strings.TrimSpace(p.Key)
		if key == "" {
			continue
		}
		target := inferParamTarget(key, opt.EnvTemplate, opt.HeadersTemplate, opt.Args, opt.Endpoint)
		opt.Parameters = append(opt.Parameters, MCPMarketParameter{
			Key:         key,
			Name:        strings.TrimSpace(p.Name),
			Description: strings.TrimSpace(p.Description),
			Placeholder: strings.TrimSpace(p.Placeholder),
			Default:     p.Default,
			Required:    p.Required,
			Secret:      p.Secret || looksLikeSecretKey(key),
			Target:      target,
		})
	}

	// 判断兼容性
	switch {
	case opt.Transport == "sse" || opt.Transport == "unknown":
		opt.Supported = false
		opt.UnsupportedReason = "unsupported_transport"
	case opt.Transport != "streamable-http" && (opt.Auth == "oauth" || opt.Auth == "oauth2"):
		opt.Supported = false
		opt.UnsupportedReason = "unsupported_oauth"
	case opt.Transport == "stdio" && opt.Command == "":
		opt.Supported = false
		opt.UnsupportedReason = "invalid_template"
	case opt.Transport == "streamable-http" && opt.Endpoint == "":
		opt.Supported = false
		opt.UnsupportedReason = "invalid_template"
	case hasSecretOutsideSecureStore(opt):
		opt.Supported = false
		opt.UnsupportedReason = "unsupported_secret_location"
	default:
		opt.Supported = true
	}

	return opt
}

func hasSecretOutsideSecureStore(opt MCPInstallOption) bool {
	for _, p := range opt.Parameters {
		if !p.Secret {
			continue
		}
		if p.Target == "url" || p.Target == "arg" {
			return true
		}
		tok1, tok2 := "${"+p.Key+"}", "{"+p.Key+"}"
		if strings.Contains(opt.Endpoint, tok1) || strings.Contains(opt.Endpoint, tok2) ||
			strings.Contains(opt.Command, tok1) || strings.Contains(opt.Command, tok2) {
			return true
		}
		for _, arg := range opt.Args {
			if strings.Contains(arg, tok1) || strings.Contains(arg, tok2) {
				return true
			}
		}
	}
	return false
}

func inferParamTarget(key string, env, headers map[string]string, args []string, endpoint string) string {
	token := "${" + key + "}"
	for k, v := range env {
		if k == key || strings.Contains(v, token) {
			return "env"
		}
	}
	for k, v := range headers {
		if strings.EqualFold(k, key) || strings.Contains(v, token) {
			return "header"
		}
	}
	if strings.Contains(endpoint, token) {
		return "url"
	}
	for _, arg := range args {
		if strings.Contains(arg, token) {
			return "arg"
		}
	}
	return "template"
}

func looksLikeSecretKey(key string) bool {
	upper := strings.ToUpper(key)
	for _, hint := range []string{"TOKEN", "SECRET", "PASSWORD", "PASSWD", "API_KEY", "APIKEY", "PRIVATE_KEY", "ACCESS_KEY", "AUTH"} {
		if strings.Contains(upper, hint) {
			return true
		}
	}
	return false
}

func sortInstallOptions(opts []MCPInstallOption) {
	sort.SliceStable(opts, func(i, j int) bool {
		if opts[i].Supported != opts[j].Supported {
			return opts[i].Supported
		}
		// 同为受支持时，优先远程 Streamable HTTP 或目录推荐
		if opts[i].Recommended != opts[j].Recommended {
			return opts[i].Recommended
		}
		if opts[i].Transport != opts[j].Transport {
			return opts[i].Transport == "streamable-http"
		}
		return false
	})
}

func (c *ravitemerClient) List(ctx context.Context, query MCPMarketQuery) (MCPMarketListResult, error) {
	snap, stale, err := c.load(ctx, query.ForceRefresh)
	if err != nil {
		return MCPMarketListResult{}, err
	}

	search := strings.ToLower(strings.TrimSpace(query.Search))
	category := strings.TrimSpace(query.Category)
	transport := strings.TrimSpace(query.Transport)

	filtered := make([]MCPMarketItem, 0, len(snap.Items))
	for _, item := range snap.Items {
		if category != "" && category != "all" && item.Category != category {
			continue
		}
		if transport != "" && transport != "all" && !slices.Contains(item.Transports, transport) {
			continue
		}
		if search != "" && !matchesMCPItem(item, search) {
			continue
		}
		filtered = append(filtered, item)
	}

	switch query.Sort {
	case "stars":
		sort.SliceStable(filtered, func(i, j int) bool { return filtered[i].Stars > filtered[j].Stars })
	case "downloads":
		sort.SliceStable(filtered, func(i, j int) bool { return filtered[i].NPMDownloads > filtered[j].NPMDownloads })
	case "updated":
		sort.SliceStable(filtered, func(i, j int) bool { return filtered[i].UpdatedAt > filtered[j].UpdatedAt })
	default: // recommended
		sort.SliceStable(filtered, func(i, j int) bool {
			si, sj := featuredScore(filtered[i]), featuredScore(filtered[j])
			if si != sj {
				return si > sj
			}
			return filtered[i].Stars > filtered[j].Stars
		})
	}

	total := len(filtered)
	offset := 0
	if query.Cursor != "" {
		if n, err := strconv.Atoi(query.Cursor); err == nil && n > 0 {
			offset = n
		}
	}
	limit := query.Limit
	if limit <= 0 {
		limit = 30
	}
	if limit > 100 {
		limit = 100
	}
	if offset > total {
		offset = total
	}
	end := min(offset+limit, total)
	page := filtered[offset:end]
	nextCursor := ""
	if end < total {
		nextCursor = strconv.Itoa(end)
	}

	return MCPMarketListResult{
		Provider:   ProviderMCPFeatured,
		SourceURL:  "https://github.com/ravitemer/mcp-registry",
		Items:      page,
		Categories: snap.Categories,
		Total:      total,
		NextCursor: nextCursor,
		CachedAt:   snap.FetchedAt.Format(time.RFC3339),
		Stale:      stale,
	}, nil
}

func (c *ravitemerClient) Get(ctx context.Context, id string) (MCPMarketItem, error) {
	snap, _, err := c.load(ctx, false)
	if err != nil {
		return MCPMarketItem{}, err
	}
	if idx, ok := snap.ByID[strings.TrimSpace(id)]; ok {
		return snap.Items[idx], nil
	}
	return MCPMarketItem{}, ErrMarketNotFound
}

func featuredScore(item MCPMarketItem) int {
	score := 0
	if item.Featured {
		score += 40
	}
	if item.Official {
		score += 20
	}
	if item.Verified {
		score += 15
	}
	if item.RepoArchived {
		score -= 50
	}
	for _, opt := range item.Installations {
		if opt.Supported {
			score += 10
			break
		}
	}
	return score
}

func matchesMCPItem(item MCPMarketItem, q string) bool {
	if strings.Contains(strings.ToLower(item.Name), q) ||
		strings.Contains(strings.ToLower(item.ID), q) ||
		strings.Contains(strings.ToLower(item.Description), q) ||
		strings.Contains(strings.ToLower(item.Author), q) ||
		strings.Contains(strings.ToLower(item.OfficialRegistryName), q) {
		return true
	}
	for _, tag := range item.Tags {
		if strings.Contains(strings.ToLower(tag), q) {
			return true
		}
	}
	return false
}

func (c *ravitemerClient) cachePath() string {
	if c.cacheDir == "" {
		return ""
	}
	return filepath.Join(c.cacheDir, ravitemerCacheFile)
}

func (c *ravitemerClient) readDiskCache() *ravitemerSnapshot {
	p := c.cachePath()
	if p == "" {
		return nil
	}
	data, err := os.ReadFile(p)
	if err != nil {
		return nil
	}
	var snap ravitemerSnapshot
	if json.Unmarshal(data, &snap) != nil || len(snap.Items) == 0 {
		return nil
	}
	snap.ByID = make(map[string]int, len(snap.Items))
	for i, item := range snap.Items {
		snap.ByID[item.ID] = i
	}
	return &snap
}

func (c *ravitemerClient) writeDiskCache(snap *ravitemerSnapshot) {
	p := c.cachePath()
	if p == "" || snap == nil {
		return
	}
	if err := os.MkdirAll(filepath.Dir(p), 0o700); err != nil {
		return
	}
	data, err := json.Marshal(snap)
	if err != nil {
		return
	}
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, data, 0o600); err != nil {
		return
	}
	if err := os.Rename(tmp, p); err != nil {
		_ = os.Remove(tmp)
	}
}
