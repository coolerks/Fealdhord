package marketplace

// Provider 常量，作为跨层稳定 ID。
const (
	ProviderSkillsSH    = "skills.sh"
	ProviderMCPFeatured = "featured" // ravitemer/mcp-registry
	ProviderMCPOfficial = "official" // Official MCP Registry (registry.modelcontextprotocol.io)
)

// SkillMarketItem 表示技能市场列表或搜索结果项。
type SkillMarketItem struct {
	ID             string  `json:"id"`
	Provider       string  `json:"provider"`
	Source         string  `json:"source"`
	SkillID        string  `json:"skillId"`
	Name           string  `json:"name"`
	Installs       int64   `json:"installs"`
	WeeklyInstalls []int64 `json:"weeklyInstalls,omitempty"`
	IsOfficial     bool    `json:"isOfficial,omitempty"`
	RepoURL        string  `json:"repoUrl,omitempty"`
	MarketURL      string  `json:"marketUrl,omitempty"`
	Installable    bool    `json:"installable"`
	Installed      bool    `json:"installed,omitempty"`
	InstalledAs    string  `json:"installedAs,omitempty"`
	HasUpdate      bool    `json:"hasUpdate,omitempty"`
}

// SkillListResult 表示技能市场排行榜分页响应。
type SkillListResult struct {
	Provider  string            `json:"provider"`
	SourceURL string            `json:"sourceUrl"`
	Items     []SkillMarketItem `json:"items"`
	Total     int               `json:"total"`
	HasMore   bool              `json:"hasMore"`
	Page      int               `json:"page"`
}

// SkillSearchResult 表示技能市场搜索响应。
type SkillSearchResult struct {
	Provider  string            `json:"provider"`
	Query     string            `json:"query"`
	SourceURL string            `json:"sourceUrl"`
	Items     []SkillMarketItem `json:"items"`
	Count     int               `json:"count"`
}

// SkillAuditEntry 表示单个第三方审计机构的评估记录。
type SkillAuditEntry struct {
	Provider   string   `json:"provider"`
	Slug       string   `json:"slug,omitempty"`
	Status     string   `json:"status"`
	Summary    string   `json:"summary,omitempty"`
	RiskLevel  string   `json:"riskLevel,omitempty"`
	Categories []string `json:"categories,omitempty"`
	AuditedAt  string   `json:"auditedAt,omitempty"`
}

// SkillAuditReport 表示一个 Skill 的完整审计报告。
type SkillAuditReport struct {
	ID     string            `json:"id"`
	Source string            `json:"source"`
	Slug   string            `json:"slug"`
	Audits []SkillAuditEntry `json:"audits"`
}

// SkillDownloadFile 表示远端 Skill 包中的单个文件。
type SkillDownloadFile struct {
	Path     string `json:"path"`
	Contents string `json:"contents"`
}

// SkillDownloadPackage 表示从 skills.sh 下载的完整 Skill 包。
type SkillDownloadPackage struct {
	ID     string              `json:"id"`
	Source string              `json:"source"`
	Skill  string              `json:"skill"`
	Hash   string              `json:"hash"`
	Files  []SkillDownloadFile `json:"files"`
}

// MCPMarketCategory 表示 MCP 市场分类。
type MCPMarketCategory struct {
	ID          string `json:"id"`
	Label       string `json:"label"`
	Description string `json:"description,omitempty"`
	Count       int    `json:"count"`
}

// MCPMarketParameter 表示安装模板中需用户填写的参数。
type MCPMarketParameter struct {
	Key         string `json:"key"`
	Name        string `json:"name"`
	Description string `json:"description,omitempty"`
	Placeholder string `json:"placeholder,omitempty"`
	Default     string `json:"default,omitempty"`
	Required    bool   `json:"required,omitempty"`
	Secret      bool   `json:"secret,omitempty"`
	Target      string `json:"target,omitempty"` // "env" | "header" | "arg" | "url" | "template"
}

// MCPInstallOption 表示一种可选的 MCP 安装方式。
type MCPInstallOption struct {
	ID                string               `json:"id"`
	Name              string               `json:"name"`
	Description       string               `json:"description,omitempty"`
	Transport         string               `json:"transport"` // "streamable-http" | "stdio" | "sse" | "unknown"
	Auth              string               `json:"auth,omitempty"`
	Recommended       bool                 `json:"recommended,omitempty"`
	Supported         bool                 `json:"supported"`
	UnsupportedReason string               `json:"unsupportedReason,omitempty"` // "unsupported_transport" | "unsupported_oauth" | "unsupported_package" | "invalid_template"
	Runtime           string               `json:"runtime,omitempty"`           // "npx" | "uvx" | "docker" | ...
	RuntimeAvailable  *bool                `json:"runtimeAvailable,omitempty"`
	Prerequisites     []string             `json:"prerequisites,omitempty"`
	Command           string               `json:"command,omitempty"`
	Args              []string             `json:"args,omitempty"`
	Endpoint          string               `json:"endpoint,omitempty"`
	EnvTemplate       map[string]string    `json:"envTemplate,omitempty"`
	HeadersTemplate   map[string]string    `json:"headersTemplate,omitempty"`
	Parameters        []MCPMarketParameter `json:"parameters,omitempty"`
	RawConfig         string               `json:"rawConfig,omitempty"`
}

// MCPMarketItem 表示 MCP 市场中的单个服务器条目。
type MCPMarketItem struct {
	ID                   string             `json:"id"`
	CanonicalID          string             `json:"canonicalId"`
	Provider             string             `json:"provider"`
	OfficialRegistryName string             `json:"officialRegistryName,omitempty"`
	Name                 string             `json:"name"`
	Description          string             `json:"description"`
	Author               string             `json:"author,omitempty"`
	Version              string             `json:"version,omitempty"`
	Category             string             `json:"category,omitempty"`
	Tags                 []string           `json:"tags,omitempty"`
	Capabilities         []string           `json:"capabilities,omitempty"`
	Icon                 string             `json:"icon,omitempty"`
	RepoURL              string             `json:"repoUrl,omitempty"`
	Homepage             string             `json:"homepage,omitempty"`
	License              string             `json:"license,omitempty"`
	Status               string             `json:"status,omitempty"`
	Official             bool               `json:"official,omitempty"`
	Verified             bool               `json:"verified,omitempty"`
	Featured             bool               `json:"featured,omitempty"`
	Sponsored            bool               `json:"sponsored,omitempty"`
	RepoArchived         bool               `json:"repoArchived,omitempty"`
	Stars                int64              `json:"stars,omitempty"`
	NPMDownloads         int64              `json:"npmDownloads,omitempty"`
	UpdatedAt            string             `json:"updatedAt,omitempty"`
	Transports           []string           `json:"transports,omitempty"`
	Installations        []MCPInstallOption `json:"installations,omitempty"`
	Installed            bool               `json:"installed,omitempty"`
	InstalledCount       int                `json:"installedCount,omitempty"`
	InstalledIDs         []string           `json:"installedIds,omitempty"`
}

// MCPMarketQuery 表示 MCP 市场列表/搜索请求。
type MCPMarketQuery struct {
	Provider     string `json:"provider"`               // "featured" | "official"
	Search       string `json:"search,omitempty"`
	Category     string `json:"category,omitempty"`     // featured only
	Transport    string `json:"transport,omitempty"`    // "" | "streamable-http" | "stdio"
	Sort         string `json:"sort,omitempty"`         // "recommended" | "stars" | "downloads" | "updated"
	Cursor       string `json:"cursor,omitempty"`       // official only
	Limit        int    `json:"limit,omitempty"`
	ForceRefresh bool   `json:"forceRefresh,omitempty"`
}

// MCPMarketListResult 表示 MCP 市场列表响应。
type MCPMarketListResult struct {
	Provider   string              `json:"provider"`
	SourceURL  string              `json:"sourceUrl"`
	Items      []MCPMarketItem     `json:"items"`
	Categories []MCPMarketCategory `json:"categories,omitempty"`
	Total      int                 `json:"total"`
	NextCursor string              `json:"nextCursor,omitempty"`
	CachedAt   string              `json:"cachedAt,omitempty"`
	Stale      bool                `json:"stale,omitempty"`
}
