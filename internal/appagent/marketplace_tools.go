package appagent

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"strings"

	"github.com/coolerks/Fealdhord/internal/agentrun"
	"github.com/coolerks/Fealdhord/internal/marketplace"
)

func registerMarketplaceTools(r *Registry, p *Platform) {
	if r == nil || p == nil {
		return
	}

	type searchInput struct {
		Kind      string `json:"kind" jsonschema:"required,enum=mcp,enum=skill,description=市场类型：mcp（MCP 市场）或 skill（skills.sh 技能市场）"`
		Query     string `json:"query,omitempty" jsonschema:"description=搜索关键词（skill 至少 2 个字符；official MCP 建议至少 3 个字符）"`
		Provider  string `json:"provider,omitempty" jsonschema:"enum=featured,enum=official,description=仅 kind=mcp 有效：featured（精选分类目录，默认）或 official（Official MCP Registry）"`
		Category  string `json:"category,omitempty" jsonschema:"description=仅 kind=mcp 且 provider=featured 有效，按分类 ID 筛选"`
		Transport string `json:"transport,omitempty" jsonschema:"enum=streamable-http,enum=stdio,description=仅 kind=mcp 有效，按传输协议筛选"`
		Limit     int    `json:"limit,omitempty" jsonschema:"description=返回结果数（默认 10，最大 30）"`
	}
	Register(r, "marketplace.search", "只读搜索 MCP 市场（精选/官方目录）或 skills.sh 技能市场。展示结果时优先使用 OpenUI MCPMarketList/MCPMarketCard 或 SkillMarketList/SkillMarketCard。", false, func(ctx context.Context, in searchInput) any {
		limit := in.Limit
		if limit <= 0 {
			limit = 10
		}
		if limit > 30 {
			limit = 30
		}
		switch strings.ToLower(strings.TrimSpace(in.Kind)) {
		case "skill":
			res, err := p.SearchSkillMarket(ctx, in.Query, limit)
			if err != nil {
				return map[string]any{"error": err.Error()}
			}
			return res
		case "mcp":
			provider := strings.TrimSpace(in.Provider)
			if provider == "" {
				provider = marketplace.ProviderMCPFeatured
			}
			res, err := p.ListMCPMarket(ctx, marketplace.MCPMarketQuery{
				Provider:  provider,
				Search:    in.Query,
				Category:  in.Category,
				Transport: in.Transport,
				Limit:     limit,
			})
			if err != nil {
				return map[string]any{"error": err.Error()}
			}
			return res
		default:
			return map[string]any{"error": "ValidationError"}
		}
	})

	type installInput struct {
		Kind           string            `json:"kind" jsonschema:"required,enum=mcp,enum=skill,description=安装类型：mcp 或 skill"`
		Source         string            `json:"source,omitempty" jsonschema:"description=kind=skill 必填：来源仓库（owner/repo，如 anthropics/skills）"`
		SkillID        string            `json:"skill_id,omitempty" jsonschema:"description=kind=skill 必填：技能标识（如 pdf）"`
		Provider       string            `json:"provider,omitempty" jsonschema:"enum=featured,enum=official,description=kind=mcp 必填：数据源（featured 或 official）"`
		ServerID       string            `json:"server_id,omitempty" jsonschema:"description=kind=mcp 必填：市场服务器 ID"`
		InstallOption  string            `json:"install_option,omitempty" jsonschema:"description=kind=mcp 可选：安装方式 ID，省略则自动选用首个受支持的推荐方式"`
		Name           string            `json:"name,omitempty" jsonschema:"description=kind=mcp 可选：自定义连接名称"`
		Params         map[string]string `json:"params,omitempty" jsonschema:"description=kind=mcp 可选：安装方式所需的参数键值对（env/header 中的敏感值将存入系统钥匙串）"`
		StartupTimeout int               `json:"startup_timeout,omitempty" jsonschema:"description=kind=mcp 可选：本地 stdio 启动超时秒数（默认 300）"`
	}
	Register(r, "marketplace.install", "从市场安装或更新外部 MCP 服务或 Skill（需用户审批确认；禁止覆盖不同来源同名 Skill，且禁止将密钥明文写入 URL 或命令行参数）。", true, func(ctx context.Context, in installInput) any {
		switch strings.ToLower(strings.TrimSpace(in.Kind)) {
		case "skill":
			if strings.TrimSpace(in.Source) == "" || strings.TrimSpace(in.SkillID) == "" {
				return map[string]any{"error": "ValidationError"}
			}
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

		case "mcp":
			provider := strings.TrimSpace(in.Provider)
			if provider == "" {
				provider = marketplace.ProviderMCPFeatured
			}
			if strings.TrimSpace(in.ServerID) == "" {
				return map[string]any{"error": "ValidationError"}
			}
			item, err := p.GetMCPMarketServer(ctx, provider, in.ServerID)
			if err != nil {
				return map[string]any{"error": err.Error()}
			}
			var chosen *marketplace.MCPInstallOption
			hasSupportedOAuth := false
			for i := range item.Installations {
				opt := &item.Installations[i]
				oauthOpt := opt.Auth == "oauth" || opt.Auth == "oauth2"
				if in.InstallOption != "" {
					if opt.ID == in.InstallOption || strings.EqualFold(opt.Name, in.InstallOption) {
						chosen = opt
						break
					}
				} else if opt.Supported {
					if oauthOpt {
						hasSupportedOAuth = true
						continue
					}
					chosen = opt
					break
				}
			}
			if chosen == nil {
				if hasSupportedOAuth {
					return map[string]any{"error": "MCPOAuthInteractiveRequired"}
				}
				return map[string]any{"error": "MCPInstallMethodUnsupported"}
			}
			if !chosen.Supported {
				return map[string]any{"error": "MCPInstallMethodUnsupported"}
			}
			if chosen.Auth == "oauth" || chosen.Auth == "oauth2" {
				return map[string]any{"error": "MCPOAuthInteractiveRequired"}
			}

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

		default:
			return map[string]any{"error": "ValidationError"}
		}
	})
}

// 旧规则按市场类型生效。仅继承限制，不把旧的免审批授权带给合并后的安装工具。
func legacyMarketPermission(ctx context.Context, name string, args json.RawMessage) string {
	if name != "marketplace.search" && name != "marketplace.install" {
		return ""
	}
	var input struct {
		Kind string `json:"kind"`
	}
	if json.Unmarshal(args, &input) != nil {
		return ""
	}
	kind := strings.ToLower(strings.TrimSpace(input.Kind))
	if kind != "skill" && kind != "mcp" {
		return ""
	}
	if name == "marketplace.search" && kind == "skill" {
		kind = "skills"
	}
	mode := agentrun.ToolPermission(ctx, "builtin:"+name+"_"+kind)
	if mode == agentrun.ApprovalDeny || mode == agentrun.ApprovalAsk {
		return mode
	}
	return ""
}
