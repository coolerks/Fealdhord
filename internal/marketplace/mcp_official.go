package marketplace

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"regexp"
	"slices"
	"strings"
	"time"
	"unicode/utf8"
)

var officialVarPattern = regexp.MustCompile(`\$\{([A-Za-z0-9_.-]+)\}|\{([A-Za-z0-9_.-]+)\}`)

const defaultOfficialMCPBaseURL = "https://registry.modelcontextprotocol.io"

type officialMCPClient struct {
	baseURL string
	http    *http.Client
}

func newOfficialMCPClient(baseURL string, client *http.Client) *officialMCPClient {
	if strings.TrimSpace(baseURL) == "" {
		baseURL = defaultOfficialMCPBaseURL
	}
	if client == nil {
		client = newHTTPClient(defaultHTTPTimeout)
	}
	return &officialMCPClient{
		baseURL: strings.TrimRight(baseURL, "/"),
		http:    client,
	}
}

type rawOfficialListResp struct {
	Servers  []rawOfficialEntry `json:"servers"`
	Metadata struct {
		NextCursor string `json:"nextCursor"`
		Count      int    `json:"count"`
	} `json:"metadata"`
}

type rawOfficialEntry struct {
	Server rawOfficialServer          `json:"server"`
	Meta   map[string]json.RawMessage `json:"_meta"`
}

type rawOfficialServer struct {
	Name        string `json:"name"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Version     string `json:"version"`
	WebsiteURL  string `json:"websiteUrl"`
	Repository  *struct {
		URL       string `json:"url"`
		Source    string `json:"source"`
		Subfolder string `json:"subfolder"`
	} `json:"repository"`
	Icons []struct {
		Src      string   `json:"src"`
		MimeType string   `json:"mimeType"`
		Sizes    []string `json:"sizes"`
	} `json:"icons"`
	Packages []rawOfficialPackage `json:"packages"`
	Remotes  []rawOfficialRemote  `json:"remotes"`
}

type rawOfficialPackage struct {
	RegistryType string `json:"registryType"`
	Identifier   string `json:"identifier"`
	Version      string `json:"version"`
	RuntimeHint  string `json:"runtimeHint"`
	Transport    *struct {
		Type string `json:"type"`
	} `json:"transport"`
	RuntimeArguments []rawOfficialArg   `json:"runtimeArguments"`
	PackageArguments []rawOfficialArg   `json:"packageArguments"`
	EnvVars          []rawOfficialInput `json:"environmentVariables"`
}

type rawOfficialArg struct {
	Type        string `json:"type"` // "positional" | "named"
	Name        string `json:"name"`
	Value       string `json:"value"`
	Description string `json:"description"`
	Default     string `json:"default"`
	IsRequired  bool   `json:"isRequired"`
	IsSecret    bool   `json:"isSecret"`
}

type rawOfficialRemote struct {
	Type    string             `json:"type"`
	URL     string             `json:"url"`
	Headers []rawOfficialInput `json:"headers"`
}

type rawOfficialInput struct {
	Name        string                      `json:"name"`
	Description string                      `json:"description"`
	Value       string                      `json:"value"`
	Default     string                      `json:"default"`
	Placeholder string                      `json:"placeholder"`
	IsRequired  bool                        `json:"isRequired"`
	IsSecret    bool                        `json:"isSecret"`
	Variables   map[string]rawOfficialInput `json:"variables"`
}

func (c *officialMCPClient) List(ctx context.Context, query MCPMarketQuery) (MCPMarketListResult, error) {
	limit := query.Limit
	if limit <= 0 {
		limit = 30
	}
	if limit > 100 {
		limit = 100
	}

	params := url.Values{}
	params.Set("version", "latest")
	params.Set("limit", fmt.Sprintf("%d", limit))
	if cursor := strings.TrimSpace(query.Cursor); cursor != "" {
		params.Set("cursor", cursor)
	}

	search := strings.TrimSpace(query.Search)
	localFilter := ""
	if utf8.RuneCountInString(search) >= 3 {
		params.Set("search", search)
	} else if search != "" {
		// 官方接口要求 search 至少 3 个字符，短词改为本地过滤当页结果，避免 422 报错
		localFilter = strings.ToLower(search)
	}

	started := time.Now()
	endpoint := c.baseURL + "/v0.1/servers?" + params.Encode()
	var raw rawOfficialListResp
	if err := fetchJSON(ctx, c.http, endpoint, 8<<20, &raw); err != nil {
		slog.Warn("查询 Official MCP Registry 失败", "component", "marketplace", "provider", ProviderMCPOfficial, "duration_ms", time.Since(started).Milliseconds(), "error", err)
		return MCPMarketListResult{}, err
	}

	transportFilter := strings.TrimSpace(query.Transport)
	items := make([]MCPMarketItem, 0, len(raw.Servers))
	for _, entry := range raw.Servers {
		item := convertOfficialEntry(entry)
		if item.ID == "" {
			continue
		}
		if transportFilter != "" && transportFilter != "all" && !slices.Contains(item.Transports, transportFilter) {
			continue
		}
		if localFilter != "" && !matchesMCPItem(item, localFilter) {
			continue
		}
		items = append(items, item)
	}

	slog.Info("查询 Official MCP Registry 完成", "component", "marketplace", "provider", ProviderMCPOfficial, "count", len(items), "duration_ms", time.Since(started).Milliseconds())
	return MCPMarketListResult{
		Provider:   ProviderMCPOfficial,
		SourceURL:  c.baseURL,
		Items:      items,
		Total:      len(items),
		NextCursor: raw.Metadata.NextCursor,
	}, nil
}

func (c *officialMCPClient) Get(ctx context.Context, serverName string) (MCPMarketItem, error) {
	name := strings.TrimSpace(serverName)
	if name == "" {
		return MCPMarketItem{}, ErrMarketNotFound
	}
	endpoint := fmt.Sprintf("%s/v0.1/servers/%s/versions/latest", c.baseURL, url.PathEscape(name))
	var entry rawOfficialEntry
	if err := fetchJSON(ctx, c.http, endpoint, 2<<20, &entry); err != nil {
		return MCPMarketItem{}, err
	}
	item := convertOfficialEntry(entry)
	if item.ID == "" {
		return MCPMarketItem{}, ErrMarketNotFound
	}
	return item, nil
}

func convertOfficialEntry(entry rawOfficialEntry) MCPMarketItem {
	s := entry.Server
	name := strings.TrimSpace(s.Name)
	if name == "" {
		return MCPMarketItem{}
	}
	title := strings.TrimSpace(s.Title)
	if title == "" {
		if _, after, ok := strings.Cut(name, "/"); ok && after != "" {
			title = after
		} else {
			title = name
		}
	}
	author := ""
	if ns, _, ok := strings.Cut(name, "/"); ok {
		author = ns
	}

	var repoURL string
	if s.Repository != nil {
		repoURL = strings.TrimSpace(s.Repository.URL)
	}
	var icon string
	if len(s.Icons) > 0 {
		icon = strings.TrimSpace(s.Icons[0].Src)
	}

	var status, updatedAt string
	if metaRaw, ok := entry.Meta["io.modelcontextprotocol.registry/official"]; ok {
		var meta struct {
			Status      string `json:"status"`
			UpdatedAt   string `json:"updatedAt"`
			PublishedAt string `json:"publishedAt"`
		}
		if json.Unmarshal(metaRaw, &meta) == nil {
			status = meta.Status
			updatedAt = meta.UpdatedAt
			if updatedAt == "" {
				updatedAt = meta.PublishedAt
			}
		}
	}

	installations := make([]MCPInstallOption, 0, len(s.Remotes)+len(s.Packages))
	transports := make([]string, 0, 3)

	// 1. 远程连接选项（Streamable HTTP / SSE）
	for i, rem := range s.Remotes {
		opt := convertOfficialRemote(i, rem)
		installations = append(installations, opt)
		if opt.Transport != "" && opt.Transport != "unknown" && !slices.Contains(transports, opt.Transport) {
			transports = append(transports, opt.Transport)
		}
	}

	// 2. 本地包运行选项（npm / pypi / oci / mcpb ...）
	for i, pkg := range s.Packages {
		opt := convertOfficialPackage(len(s.Remotes)+i, pkg)
		installations = append(installations, opt)
		if opt.Transport != "" && opt.Transport != "unknown" && !slices.Contains(transports, opt.Transport) {
			transports = append(transports, opt.Transport)
		}
	}

	sortInstallOptions(installations)

	return MCPMarketItem{
		ID:                   name,
		CanonicalID:          name,
		Provider:             ProviderMCPOfficial,
		OfficialRegistryName: name,
		Name:                 title,
		Description:          strings.TrimSpace(s.Description),
		Author:               author,
		Version:              strings.TrimSpace(s.Version),
		Icon:                 icon,
		RepoURL:              repoURL,
		Homepage:             strings.TrimSpace(s.WebsiteURL),
		Status:               status,
		UpdatedAt:            updatedAt,
		Transports:           transports,
		Installations:        installations,
	}
}

func convertOfficialRemote(index int, rem rawOfficialRemote) MCPInstallOption {
	kind := strings.ToLower(strings.TrimSpace(rem.Type))
	endpoint := strings.TrimSpace(rem.URL)
	opt := MCPInstallOption{
		ID:       fmt.Sprintf("remote-%d", index),
		Name:     "Remote (" + rem.Type + ")",
		Endpoint: endpoint,
	}
	switch kind {
	case "streamable-http", "http":
		opt.Transport = "streamable-http"
		opt.Name = "Remote (Streamable HTTP)"
		opt.Supported = endpoint != ""
		if !opt.Supported {
			opt.UnsupportedReason = "invalid_template"
		}
	case "sse":
		opt.Transport = "sse"
		opt.Name = "Remote (SSE)"
		opt.Supported = false
		opt.UnsupportedReason = "unsupported_transport"
	default:
		opt.Transport = "unknown"
		opt.Supported = false
		opt.UnsupportedReason = "unsupported_transport"
	}

	if len(rem.Headers) > 0 {
		opt.HeadersTemplate = make(map[string]string, len(rem.Headers))
		seenKeys := make(map[string]bool)
		for _, h := range rem.Headers {
			hName := strings.TrimSpace(h.Name)
			if hName == "" {
				continue
			}
			valTemplate := strings.TrimSpace(h.Value)
			if valTemplate == "" {
				key := headerParamKey(hName)
				valTemplate = "${" + key + "}"
				opt.HeadersTemplate[hName] = valTemplate
				if !seenKeys[key] {
					seenKeys[key] = true
					opt.Parameters = append(opt.Parameters, MCPMarketParameter{
						Key:         key,
						Name:        hName,
						Description: strings.TrimSpace(h.Description),
						Placeholder: strings.TrimSpace(h.Placeholder),
						Default:     h.Default,
						Required:    h.IsRequired,
						Secret:      h.IsSecret || looksLikeSecretKey(hName),
						Target:      "header",
					})
				}
				continue
			}

			opt.HeadersTemplate[hName] = valTemplate
			matches := officialVarPattern.FindAllStringSubmatch(valTemplate, -1)
			if len(matches) == 0 {
				// 固定值请求头无需用户输入参数
				continue
			}
			for _, m := range matches {
				varKey := m[1]
				if varKey == "" {
					varKey = m[2]
				}
				if varKey == "" || seenKeys[varKey] {
					continue
				}
				seenKeys[varKey] = true
				varDef := h.Variables[varKey]
				opt.Parameters = append(opt.Parameters, MCPMarketParameter{
					Key:         varKey,
					Name:        firstNonEmpty(strings.TrimSpace(varDef.Name), hName),
					Description: firstNonEmpty(strings.TrimSpace(varDef.Description), strings.TrimSpace(h.Description)),
					Placeholder: firstNonEmpty(strings.TrimSpace(varDef.Placeholder), strings.TrimSpace(h.Placeholder), varKey),
					Default:     firstNonEmpty(varDef.Default, h.Default),
					Required:    varDef.IsRequired || h.IsRequired,
					Secret:      varDef.IsSecret || h.IsSecret || looksLikeSecretKey(varKey) || looksLikeSecretKey(hName),
					Target:      "header",
				})
			}
		}
	}
	if opt.Supported && hasSecretOutsideSecureStore(opt) {
		opt.Supported = false
		opt.UnsupportedReason = "unsupported_secret_location"
	}
	return opt
}

func convertOfficialPackage(index int, pkg rawOfficialPackage) MCPInstallOption {
	regType := strings.ToLower(strings.TrimSpace(pkg.RegistryType))
	ident := strings.TrimSpace(pkg.Identifier)
	transportType := "stdio"
	if pkg.Transport != nil && strings.TrimSpace(pkg.Transport.Type) != "" {
		transportType = strings.ToLower(strings.TrimSpace(pkg.Transport.Type))
	}

	opt := MCPInstallOption{
		ID:        fmt.Sprintf("pkg-%d", index),
		Name:      strings.ToUpper(regType),
		Transport: transportType,
	}

	if transportType != "stdio" {
		opt.Supported = false
		opt.UnsupportedReason = "unsupported_transport"
		return opt
	}

	switch regType {
	case "npm":
		opt.Name = "NPX (" + ident + ")"
		opt.Command = "npx"
		opt.Runtime = "npx"
		opt.Prerequisites = []string{"Node.js / npx"}
		pkgSpec := ident
		// 作用域包以 @ 开头（如 @scope/pkg），仅在非首字符包含 @ 时才视为已固定版本
		if pkg.Version != "" && strings.LastIndex(ident, "@") <= 0 {
			pkgSpec = ident + "@" + pkg.Version
		}
		opt.Args = []string{"-y", pkgSpec}
		opt.Supported = ident != ""
	case "pypi":
		opt.Name = "UVX (" + ident + ")"
		opt.Command = "uvx"
		opt.Runtime = "uvx"
		opt.Prerequisites = []string{"uv / uvx"}
		pkgSpec := ident
		if pkg.Version != "" && !strings.Contains(ident, "==") {
			pkgSpec = ident + "==" + pkg.Version
		}
		opt.Args = []string{pkgSpec}
		opt.Supported = ident != ""
	case "oci":
		opt.Name = "Docker (" + ident + ")"
		opt.Command = "docker"
		opt.Runtime = "docker"
		opt.Prerequisites = []string{"Docker"}
		opt.Args = []string{"run", "-i", "--rm"}
		for _, env := range pkg.EnvVars {
			if n := strings.TrimSpace(env.Name); n != "" {
				opt.Args = append(opt.Args, "-e", n)
			}
		}
		opt.Args = append(opt.Args, ident)
		opt.Supported = ident != ""
	default:
		// mcpb / nuget 等暂不支持自动安装
		opt.Name = fmt.Sprintf("Package (%s)", regType)
		opt.Supported = false
		opt.UnsupportedReason = "unsupported_package"
		return opt
	}

	if len(pkg.EnvVars) > 0 {
		opt.EnvTemplate = make(map[string]string, len(pkg.EnvVars))
		for _, env := range pkg.EnvVars {
			key := strings.TrimSpace(env.Name)
			if key == "" {
				continue
			}
			opt.EnvTemplate[key] = "${" + key + "}"
			opt.Parameters = append(opt.Parameters, MCPMarketParameter{
				Key:         key,
				Name:        key,
				Description: strings.TrimSpace(env.Description),
				Placeholder: strings.TrimSpace(env.Placeholder),
				Default:     env.Default,
				Required:    env.IsRequired,
				Secret:      env.IsSecret || looksLikeSecretKey(key),
				Target:      "env",
			})
		}
	}

	for _, arg := range pkg.PackageArguments {
		if arg.Value != "" {
			if arg.Type == "named" && arg.Name != "" {
				opt.Args = append(opt.Args, arg.Name, arg.Value)
			} else {
				opt.Args = append(opt.Args, arg.Value)
			}
			continue
		}
		if arg.Name != "" {
			key := headerParamKey(arg.Name)
			if arg.Type == "named" {
				opt.Args = append(opt.Args, arg.Name, "${"+key+"}")
			} else {
				opt.Args = append(opt.Args, "${"+key+"}")
			}
			opt.Parameters = append(opt.Parameters, MCPMarketParameter{
				Key:         key,
				Name:        arg.Name,
				Description: strings.TrimSpace(arg.Description),
				Default:     arg.Default,
				Required:    arg.IsRequired,
				Secret:      arg.IsSecret || looksLikeSecretKey(arg.Name),
				Target:      "arg",
			})
		}
	}

	if opt.Supported && hasSecretOutsideSecureStore(opt) {
		opt.Supported = false
		opt.UnsupportedReason = "unsupported_secret_location"
	}
	return opt
}

func headerParamKey(name string) string {
	cleaned := strings.Map(func(r rune) rune {
		switch {
		case r >= 'a' && r <= 'z':
			return r - 'a' + 'A'
		case r >= 'A' && r <= 'Z', r >= '0' && r <= '9':
			return r
		default:
			return '_'
		}
	}, strings.TrimSpace(name))
	cleaned = strings.Trim(cleaned, "_")
	if cleaned == "" {
		return "PARAM"
	}
	return cleaned
}

func firstNonEmpty(values ...string) string {
	for _, v := range values {
		if v != "" {
			return v
		}
	}
	return ""
}
