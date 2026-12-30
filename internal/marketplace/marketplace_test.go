package marketplace

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
)

type handlerTransport struct {
	handler http.Handler
}

func (t handlerTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	rec := httptest.NewRecorder()
	t.handler.ServeHTTP(rec, req)
	return rec.Result(), nil
}

func testHTTPClient(fn http.HandlerFunc) *http.Client {
	return &http.Client{Transport: handlerTransport{handler: fn}}
}

func TestSkillsSHSearchDownloadAudit(t *testing.T) {
	client := testHTTPClient(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/api/skills/all-time/0":
			_ = json.NewEncoder(w).Encode(map[string]any{
				"total":   9641,
				"hasMore": true,
				"page":    0,
				"skills": []map[string]any{
					{
						"source":         "vercel-labs/skills",
						"skillId":        "find-skills",
						"name":           "find-skills",
						"installs":       4937398,
						"weeklyInstalls": []int64{110096, 109742, 112607},
						"isOfficial":     true,
					},
				},
			})
		case "/api/search":
			if len(r.URL.Query().Get("q")) < 2 {
				w.WriteHeader(http.StatusBadRequest)
				_, _ = w.Write([]byte(`{"error":"too short"}`))
				return
			}
			_ = json.NewEncoder(w).Encode(map[string]any{
				"query": r.URL.Query().Get("q"),
				"count": 1,
				"skills": []map[string]any{
					{
						"id":       "anthropics/skills/pdf",
						"source":   "anthropics/skills",
						"skillId":  "pdf",
						"name":     "pdf",
						"installs": 259516,
					},
					{
						"id":       "open.feishu.cn/lark-event",
						"source":   "open.feishu.cn",
						"skillId":  "lark-event",
						"name":     "lark-event",
						"installs": 100,
					},
					{
						"id":       "localhost/bad-skill",
						"source":   "localhost",
						"skillId":  "bad-skill",
						"name":     "bad-skill",
						"installs": 1,
					},
				},
			})
		case "/.well-known/skills/index.json":
			if r.URL.Host == "open.feishu.cn" {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"skills": []map[string]any{
						{
							"name":        "lark-event",
							"description": "Feishu event skill",
							"files":       []string{"SKILL.md", "references/event.md"},
						},
						{
							"name":  "bad-traversal",
							"files": []string{"../secret.txt"},
						},
					},
				})
			} else {
				w.WriteHeader(http.StatusNotFound)
			}
		case "/.well-known/skills/lark-event/SKILL.md":
			_, _ = w.Write([]byte("---\nname: lark-event\ndescription: Feishu event\n---\n\nEvent body."))
		case "/.well-known/skills/lark-event/references/event.md":
			_, _ = w.Write([]byte("# Event Reference"))
		case "/api/download/anthropics/skills/pdf":
			_ = json.NewEncoder(w).Encode(map[string]any{
				"hash": "abc123",
				"files": []map[string]any{
					{"path": "SKILL.md", "contents": "---\nname: pdf\ndescription: PDF tools\n---\n\nHandle PDFs."},
					{"path": "references/guide.md", "contents": "# Guide"},
				},
			})
		case "/api/v1/skills/audit/anthropics/skills/pdf":
			_ = json.NewEncoder(w).Encode(map[string]any{
				"id":     "anthropics/skills/pdf",
				"source": "anthropics/skills",
				"slug":   "pdf",
				"audits": []map[string]any{
					{"provider": "Socket", "status": "pass", "summary": "No alerts"},
					{"provider": "Snyk", "status": "fail", "summary": "1 issue", "riskLevel": "MEDIUM"},
				},
			})
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	})

	svc := NewService(Options{SkillsSHBaseURL: "https://skills.test", HTTPClient: client})

	if _, err := svc.SearchSkills(context.Background(), "a", 10); err != ErrQueryTooShort {
		t.Fatalf("expected ErrQueryTooShort, got %v", err)
	}
	res, err := svc.SearchSkills(context.Background(), "pdf", 10)
	if err != nil {
		t.Fatalf("search skills: %v", err)
	}
	if len(res.Items) != 3 || !res.Items[0].Installable || res.Items[0].RepoURL != "https://github.com/anthropics/skills" || res.Items[0].Installs != 259516 {
		t.Fatalf("unexpected search item 0: %+v", res.Items)
	}
	if !res.Items[1].Installable || res.Items[1].RepoURL != "https://open.feishu.cn" || res.Items[1].MarketURL != "https://skills.test/open.feishu.cn/lark-event" {
		t.Fatalf("expected domain source to be installable via well-known: %+v", res.Items[1])
	}
	if res.Items[2].Installable {
		t.Fatalf("expected localhost source to be non-installable: %+v", res.Items[2])
	}

	pkg, err := svc.DownloadSkill(context.Background(), "anthropics/skills", "pdf")
	if err != nil || pkg.Hash != "abc123" || len(pkg.Files) != 2 {
		t.Fatalf("unexpected download: pkg=%+v err=%v", pkg, err)
	}

	wkPkg, err := svc.DownloadSkill(context.Background(), "open.feishu.cn", "lark-event")
	if err != nil || len(wkPkg.Files) != 2 || wkPkg.Source != "open.feishu.cn" || !strings.HasPrefix(wkPkg.Hash, "sha256:") {
		t.Fatalf("unexpected well-known download: pkg=%+v err=%v", wkPkg, err)
	}
	if _, err := svc.DownloadSkill(context.Background(), "open.feishu.cn", "bad-traversal"); err != ErrMarketInvalidData {
		t.Fatalf("expected ErrMarketInvalidData for path traversal, got %v", err)
	}

	audit, err := svc.AuditSkill(context.Background(), "anthropics/skills", "pdf")
	if err != nil || len(audit.Audits) != 2 || audit.Audits[1].RiskLevel != "MEDIUM" {
		t.Fatalf("unexpected audit: %+v err=%v", audit, err)
	}

	list, err := svc.ListSkills(context.Background(), 0)
	if err != nil || !list.HasMore || list.Total != 9641 || len(list.Items) != 1 || !list.Items[0].IsOfficial || len(list.Items[0].WeeklyInstalls) != 3 {
		t.Fatalf("unexpected list skills: %+v err=%v", list, err)
	}
}

func TestRavitemerCacheFilterAndFallback(t *testing.T) {
	var failNext atomic.Bool
	client := testHTTPClient(func(w http.ResponseWriter, r *http.Request) {
		if failNext.Load() {
			w.WriteHeader(http.StatusServiceUnavailable)
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"categories": []map[string]any{
				{"id": "developer-tools", "label": "Developer Tools", "count": 1},
			},
			"servers": []map[string]any{
				{
					"id":                   "context7",
					"name":                 "Context7",
					"description":          "Up-to-date docs",
					"author":               "upstash",
					"url":                  "https://github.com/upstash/context7",
					"homepage":             "https://context7.com",
					"officialRegistryName": "io.github.upstash/context7",
					"category":             "developer-tools",
					"stars":                67000,
					"npmDownloads":         1200000,
					"featured":             true,
					"official":             true,
					"verified":             true,
					"installations": []map[string]any{
						{
							"name":        "NPX",
							"config":      `{"command":"npx","args":["-y","@upstash/context7-mcp"],"env":{"API_KEY":"${API_KEY}"}}`,
							"transports":  []string{"stdio"},
							"auth":        "none",
							"recommended": true,
							"parameters": []map[string]any{
								{"name": "API Key", "key": "API_KEY", "required": true, "secret": true},
							},
						},
						{
							"name":       "Remote",
							"config":     `{"type":"streamable-http","url":"https://mcp.context7.com/mcp"}`,
							"transports": []string{"streamable-http"},
							"auth":       "none",
						},
						{
							"name":       "OAuth Remote",
							"config":     `{"type":"streamable-http","url":"https://oauth.example.com/mcp"}`,
							"transports": []string{"streamable-http"},
							"auth":       "oauth",
						},
						{
							"name":       "OAuth Stdio Invalid",
							"config":     `{"command":"npx","args":["-y","example-oauth-stdio"]}`,
							"transports": []string{"stdio"},
							"auth":       "oauth",
						},
						{
							"name":       "Query Key Remote",
							"config":     `{"type":"streamable-http","url":"https://mcp.example.com/mcp?apikey=${API_KEY}"}`,
							"transports": []string{"streamable-http"},
							"auth":       "none",
							"parameters": []map[string]any{
								{"name": "API Key", "key": "API_KEY", "required": true, "secret": true},
							},
						},
					},
				},
			},
		})
	})

	cacheDir := t.TempDir()
	svc := NewService(Options{CacheDir: cacheDir, RavitemerBaseURL: "https://ravitemer.test", HTTPClient: client})

	res, err := svc.ListMCP(context.Background(), MCPMarketQuery{Provider: ProviderMCPFeatured, Search: "context7"})
	if err != nil {
		t.Fatalf("list featured: %v", err)
	}
	if len(res.Items) != 1 || res.Items[0].CanonicalID != "io.github.upstash/context7" || res.Items[0].Stars != 67000 {
		t.Fatalf("unexpected featured item: %+v", res.Items)
	}
	if len(res.Items[0].Installations) != 5 || !res.Items[0].Installations[0].Supported ||
		!res.Items[0].Installations[2].Supported || res.Items[0].Installations[2].Auth != "oauth" ||
		res.Items[0].Installations[3].UnsupportedReason != "unsupported_secret_location" ||
		res.Items[0].Installations[4].Supported || res.Items[0].Installations[4].UnsupportedReason != "unsupported_oauth" {
		t.Fatalf("unexpected installations: %+v", res.Items[0].Installations)
	}

	// 模拟断网，强制刷新应优雅降级返回旧缓存并标记 stale
	failNext.Store(true)
	res2, err := svc.ListMCP(context.Background(), MCPMarketQuery{Provider: ProviderMCPFeatured, ForceRefresh: true})
	if err != nil || !res2.Stale || len(res2.Items) != 1 {
		t.Fatalf("expected stale cache fallback, got stale=%v len=%d err=%v", res2.Stale, len(res2.Items), err)
	}
}

func TestOfficialMCPConversionAndShortQuery(t *testing.T) {
	client := testHTTPClient(func(w http.ResponseWriter, r *http.Request) {
		if q := r.URL.Query().Get("search"); q != "" && len(q) < 3 {
			w.WriteHeader(http.StatusUnprocessableEntity)
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"servers": []map[string]any{
				{
					"server": map[string]any{
						"name":        "io.github.upstash/context7",
						"title":       "Context7",
						"description": "Docs MCP",
						"version":     "4.9.20",
						"websiteUrl":  "https://context7.com",
						"repository":  map[string]any{"url": "https://github.com/upstash/context7"},
						"icons":       []map[string]any{{"src": "https://example.com/icon.png"}},
						"packages": []map[string]any{
							{
								"registryType": "npm",
								"identifier":   "@upstash/context7-mcp",
								"version":      "4.9.20",
								"transport":    map[string]any{"type": "stdio"},
								"environmentVariables": []map[string]any{
									{"name": "CONTEXT7_API_KEY", "isSecret": true, "description": "API Key"},
								},
							},
							{
								"registryType": "pypi",
								"identifier":   "shipready-mcp",
								"version":      "0.1.0",
								"transport":    map[string]any{"type": "stdio"},
							},
							{
								"registryType": "mcpb",
								"identifier":   "https://example.com/app.mcpb",
								"transport":    map[string]any{"type": "stdio"},
							},
						},
						"remotes": []map[string]any{
							{
								"type": "streamable-http",
								"url":  "https://mcp.context7.com/mcp",
								"headers": []map[string]any{
									{
										"name":  "Authorization",
										"value": "Bearer {agent_key}",
										"variables": map[string]any{
											"agent_key": map[string]any{"isRequired": true, "isSecret": true, "description": "Agent API Key"},
										},
									},
								},
							},
						},
					},
					"_meta": map[string]any{
						"io.modelcontextprotocol.registry/official": map[string]any{
							"status":    "active",
							"updatedAt": "2026-12-25T11:04:35Z",
						},
					},
				},
			},
			"metadata": map[string]any{"nextCursor": "next-1", "count": 1},
		})
	})

	svc := NewService(Options{OfficialMCPBaseURL: "https://official.test", HTTPClient: client})

	// 2 字符搜索不应触发 422，而应本地过滤成功
	res, err := svc.ListMCP(context.Background(), MCPMarketQuery{Provider: ProviderMCPOfficial, Search: "c7"})
	if err != nil {
		t.Fatalf("short query failed: %v", err)
	}
	if len(res.Items) != 0 {
		t.Fatalf("expected local filter 0 matches for c7, got %d", len(res.Items))
	}

	res2, err := svc.ListMCP(context.Background(), MCPMarketQuery{Provider: ProviderMCPOfficial, Search: "context7"})
	if err != nil || len(res2.Items) != 1 || res2.NextCursor != "next-1" {
		t.Fatalf("official search failed: %+v err=%v", res2, err)
	}
	item := res2.Items[0]
	if item.RepoURL != "https://github.com/upstash/context7" || len(item.Installations) != 4 {
		t.Fatalf("unexpected official item: %+v", item)
	}
	// 校验 Header 变量名解析、npm 作用域包版本固定、pypi 版本固定及 mcpb 不支持
	remote := item.Installations[0]
	if !remote.Supported || len(remote.Parameters) != 1 || remote.Parameters[0].Key != "agent_key" || !remote.Parameters[0].Required || !remote.Parameters[0].Secret {
		t.Fatalf("unexpected remote header params: %+v", remote)
	}
	npmOpt := item.Installations[1]
	if len(npmOpt.Args) != 2 || npmOpt.Args[1] != "@upstash/context7-mcp@4.9.20" {
		t.Fatalf("expected pinned scoped npm version, got %+v", npmOpt.Args)
	}
	pypiOpt := item.Installations[2]
	if len(pypiOpt.Args) != 1 || pypiOpt.Args[0] != "shipready-mcp==0.1.0" {
		t.Fatalf("expected pinned pypi version, got %+v", pypiOpt.Args)
	}
	if item.Installations[3].UnsupportedReason != "unsupported_package" {
		t.Fatalf("expected mcpb unsupported_package, got %+v", item.Installations[3])
	}
}
