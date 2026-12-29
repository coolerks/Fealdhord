package appagent

import (
	"context"
	"fmt"
	"log/slog"
	"strings"

	"github.com/coolerks/Fealdhord/internal/marketplace"
)

func registerMarketplaceTools(r *Registry, p *Platform) {
	if r == nil || p == nil {
		return
	}

	type searchSkillsInput struct {
		Query string `json:"query" jsonschema:"required,description=搜索关键词（至少 2 个字符，如 pdf、git、writing、react）"`
		Limit int    `json:"limit,omitempty" jsonschema:"description=返回结果数量（默认 10，最大 30）"`
	}
	Register(r, "marketplace.search_skills", "只读搜索外部技能市场（skills.sh），返回技能名称、来源仓库、安装量与本地安装状态。向用户展示结果时优先使用 OpenUI SkillMarketList/SkillMarketCard 组件。", false, func(ctx context.Context, in searchSkillsInput) any {
		limit := in.Limit
		if limit <= 0 {
			limit = 10
		}
		if limit > 30 {
			limit = 30
		}
		res, err := p.SearchSkillMarket(ctx, in.Query, limit)
		if err != nil {
			return map[string]any{"error": err.Error()}
		}
		return res
	})

	type searchMCPInput struct {
		Provider  string `json:"provider,omitempty" jsonschema:"enum=featured,enum=official,description=数据源：featured（精选分类目录，默认）或 official（Official MCP Registry 官方目录）"`
		Search    string `json:"search,omitempty" jsonschema:"description=搜索关键词（官方目录建议至少 3 个字符）"`
		Category  string `json:"category,omitempty" jsonschema:"description=仅 featured 支持，按分类 ID 筛选（如 developer-tools、databases、search-and-web）"`
		Transport string `json:"transport,omitempty" jsonschema:"enum=streamable-http,enum=stdio,description=按传输协议筛选"`
		Limit     int    `json:"limit,omitempty" jsonschema:"description=返回条数（默认 10，最大 30）"`
	}
	Register(r, "marketplace.search_mcp", "只读搜索 MCP 市场（精选分类或官方 MCP Registry），返回服务器元数据、Star/下载量、仓库地址、支持的安装方式及本地安装状态。向用户展示结果时优先使用 OpenUI MCPMarketList/MCPMarketCard 组件。", false, func(ctx context.Context, in searchMCPInput) any {
		limit := in.Limit
		if limit <= 0 {
			limit = 10
		}
		if limit > 30 {
			limit = 30
		}
		provider := strings.TrimSpace(in.Provider)
		if provider == "" {
			provider = marketplace.ProviderMCPFeatured
		}
		res, err := p.ListMCPMarket(ctx, marketplace.MCPMarketQuery{
			Provider:  provider,
			Search:    in.Search,
			Category:  in.Category,
			Transport: in.Transport,
			Limit:     limit,
		})
		if err != nil {
			return map[string]any{"error": err.Error()}
		}
		return res
	})

	type installSkillInput struct {
		Source  string `json:"source" jsonschema:"required,description=来源仓库（owner/repo，如 anthropics/skills）"`
		SkillID string `json:"skill_id" jsonschema:"required,description=技能标识（如 pdf）"`
	}
	Register(r, "marketplace.install_skill", "从 skills.sh 下载、校验并安装或更新一个外部 Skill（需用户审批确认；禁止覆盖不同来源的同名 Skill）。", true, func(ctx context.Context, in installSkillInput) any {
		preview, err := p.PreviewMarketSkill(ctx, in.Source, in.SkillID)
		if err != nil {
			return map[string]any{"error": err.Error()}
		}
		if preview.NameConflict {
			p.cancelSkillImport(preview.Skill.ImportID)
			return map[string]any{"error": "SkillNameConflict", "name": preview.Skill.Name}
		}
		saved, err := p.saveSkillInput(preview.Skill)
		if err != nil {
			p.cancelSkillImport(preview.Skill.ImportID)
			return map[string]any{"error": err.Error()}
		}
		slog.InfoContext(ctx, "AI 工具安装市场 Skill 完成", "component", "appagent", "skill", saved.Name, "source", in.Source)
		return map[string]any{
			"installed": true,
			"isUpdate":  preview.IsUpdate,
			"name":      saved.Name,
			"source":    saved.Source,
			"audits":    preview.Audit.Audits,
		}
	})

	type installMCPInput struct {
		Provider       string            `json:"provider" jsonschema:"required,enum=featured,enum=official,description=数据源（featured 或 official）"`
		ServerID       string            `json:"server_id" jsonschema:"required,description=市场服务器 ID"`
		InstallOption  string            `json:"install_option,omitempty" jsonschema:"description=可选安装方式 ID，省略则自动选用首个受支持的推荐方式"`
		Name           string            `json:"name,omitempty" jsonschema:"description=自定义连接名称，省略则使用默认名称"`
		Params         map[string]string `json:"params,omitempty" jsonschema:"description=安装方式所需的参数键值对（敏感值将存入系统钥匙串）"`
		StartupTimeout int               `json:"startup_timeout,omitempty" jsonschema:"description=本地 stdio 启动超时秒数（默认 300）"`
	}
	Register(r, "marketplace.install_mcp", "从 MCP 市场安装并连接一个外部 MCP 服务（需用户审批确认；支持 Streamable HTTP 与本地 stdio）。", true, func(ctx context.Context, in installMCPInput) any {
		item, err := p.GetMCPMarketServer(ctx, in.Provider, in.ServerID)
		if err != nil {
			return map[string]any{"error": err.Error()}
		}
		var chosen *marketplace.MCPInstallOption
		for i := range item.Installations {
			opt := &item.Installations[i]
			if in.InstallOption != "" {
				if opt.ID == in.InstallOption || strings.EqualFold(opt.Name, in.InstallOption) {
					chosen = opt
					break
				}
			} else if opt.Supported {
				chosen = opt
				break
			}
		}
		if chosen == nil || !chosen.Supported {
			return map[string]any{"error": "MCPInstallMethodUnsupported"}
		}

		// 若未传自定义名称且已安装同名连接，自动追加序号避免冲突
		connName := strings.TrimSpace(in.Name)
		if connName == "" {
			base := sanitizeMCPClientName(item.Name)
			connName = base
			if saved, err := p.savedClients(); err == nil {
				exists := func(candidate string) bool {
					for _, c := range saved {
						if strings.EqualFold(c.Name, candidate) {
							return true
						}
					}
					return false
				}
				for idx := 2; exists(connName); idx++ {
					connName = fmt.Sprintf("%s %d", base, idx)
				}
			}
		}

		cfg, err := BuildMCPClientConfig(item, *chosen, connName, in.Params, in.StartupTimeout)
		if err != nil {
			return map[string]any{"error": err.Error()}
		}
		status, err := p.ConnectMCP(ctx, cfg)
		if err != nil {
			return map[string]any{"error": err.Error()}
		}
		slog.InfoContext(ctx, "AI 工具安装市场 MCP 完成", "component", "appagent", "connection_id", status.ID, "server_id", item.ID, "provider", item.Provider)
		return map[string]any{
			"installed": true,
			"id":        status.ID,
			"name":      status.Name,
			"connected": status.Connected,
			"tools":     status.Tools,
			"resources": status.Resources,
			"prompts":   status.Prompts,
		}
	})
}
