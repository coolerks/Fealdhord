package appagent

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/marketplace"
)

type marketRoundTripper struct {
	handler http.HandlerFunc
}

func (rt marketRoundTripper) RoundTrip(req *http.Request) (*http.Response, error) {
	rec := httptest.NewRecorder()
	rt.handler(rec, req)
	return rec.Result(), nil
}

func TestMarketplaceSkillPreviewReadInstallAndUpdateCheck(t *testing.T) {
	var currentHash atomic.Value
	currentHash.Store("hash-v1")

	client := &http.Client{Transport: marketRoundTripper{handler: func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/api/search":
			_ = json.NewEncoder(w).Encode(map[string]any{
				"query": "pdf",
				"count": 1,
				"skills": []map[string]any{{
					"id":       "anthropics/skills/pdf",
					"source":   "anthropics/skills",
					"skillId":  "pdf",
					"name":     "pdf",
					"installs": 1000,
				}},
			})
		case "/api/download/anthropics/skills/pdf":
			h := currentHash.Load().(string)
			_ = json.NewEncoder(w).Encode(map[string]any{
				"hash": h,
				"files": []map[string]any{
					{"path": "SKILL.md", "contents": "---\nname: pdf\ndescription: PDF helper (" + h + ")\n---\n\nUse PDF tools."},
					{"path": "references/tips.md", "contents": "# PDF Tips\nKeep it clean."},
				},
			})
		case "/api/v1/skills/audit/anthropics/skills/pdf":
			_ = json.NewEncoder(w).Encode(map[string]any{
				"id":     "anthropics/skills/pdf",
				"source": "anthropics/skills",
				"slug":   "pdf",
				"audits": []map[string]any{
					{"provider": "Socket", "status": "pass", "summary": "No alerts"},
				},
			})
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}}}

	dir := t.TempDir()
	platform := NewPlatform(NewRegistry(), dir)
	defer platform.Shutdown()
	platform.SetMarketplaceService(marketplace.NewService(marketplace.Options{
		CacheDir:        dir,
		SkillsSHBaseURL: "https://skills.test",
		HTTPClient:      client,
	}))

	// 1. 预览并只读读取文件树中的文件
	preview, err := platform.PreviewMarketSkill(t.Context(), "anthropics/skills", "pdf")
	if err != nil {
		t.Fatalf("preview market skill: %v", err)
	}
	if preview.NameConflict || preview.IsUpdate || preview.Skill.ImportID == "" || len(preview.Skill.Resources) != 1 {
		t.Fatalf("unexpected preview: %+v", preview)
	}
	fileView, err := platform.ReadSkillImportFile(preview.Skill.ImportID, "references/tips.md")
	if err != nil || fileView.Binary || fileView.Content != "# PDF Tips\nKeep it clean." {
		t.Fatalf("unexpected file preview: %+v err=%v", fileView, err)
	}

	// 2. 确认落盘
	saved, err := platform.saveSkillInput(preview.Skill)
	if err != nil {
		t.Fatalf("save imported market skill: %v", err)
	}
	if saved.Source == nil || saved.Source.ID != "anthropics/skills/pdf" || saved.Source.Hash != "hash-v1" {
		t.Fatalf("expected persisted source metadata, got %+v", saved.Source)
	}

	// 3. 搜索应标注已安装
	searchRes, err := platform.SearchSkillMarket(t.Context(), "pdf", 10)
	if err != nil || len(searchRes.Items) != 1 || !searchRes.Items[0].Installed {
		t.Fatalf("expected installed badge on search result, got %+v err=%v", searchRes, err)
	}

	// 4. 检查更新：hash 未变化
	updates, err := platform.CheckSkillUpdates(t.Context())
	if err != nil || len(updates) != 1 || updates[0].HasUpdate {
		t.Fatalf("expected no update, got %+v err=%v", updates, err)
	}

	// 5. 模拟远端更新 hash-v2，检查更新应识别并保留用户原启用/图标状态
	if _, err := platform.setSkillEnabled("pdf", false); err != nil {
		t.Fatalf("disable skill: %v", err)
	}
	currentHash.Store("hash-v2")
	updates2, err := platform.CheckSkillUpdates(t.Context())
	if err != nil || len(updates2) != 1 || !updates2[0].HasUpdate || updates2[0].LatestHash != "hash-v2" {
		t.Fatalf("expected update detected, got %+v err=%v", updates2, err)
	}
	preview2, err := platform.PreviewMarketSkill(t.Context(), "anthropics/skills", "pdf")
	if err != nil || !preview2.IsUpdate || preview2.Skill.Enabled {
		t.Fatalf("expected update preview preserving disabled state, got isUpdate=%v enabled=%v err=%v", preview2.IsUpdate, preview2.Skill.Enabled, err)
	}
}

func TestMarketplaceSkillNameConflictBlocked(t *testing.T) {
	dir := t.TempDir()
	platform := NewPlatform(NewRegistry(), dir)
	defer platform.Shutdown()

	// 先创建一个同名的本地自定义 Skill
	if _, err := platform.saveSkill("---\nname: pdf\ndescription: Local custom\n---\n\nLocal body.", true); err != nil {
		t.Fatalf("save local skill: %v", err)
	}

	files := []marketplace.SkillDownloadFile{
		{Path: "SKILL.md", Contents: "---\nname: pdf\ndescription: Remote pdf\n---\n\nRemote body."},
	}
	skill, isUpdate, conflict, err := platform.previewSkillFromFiles(t.Context(), files, &SkillSource{
		Provider: marketplace.ProviderSkillsSH,
		ID:       "other/repo/pdf",
		Repo:     "other/repo",
	})
	if err != nil || isUpdate || !conflict {
		t.Fatalf("expected name conflict, got isUpdate=%v conflict=%v err=%v", isUpdate, conflict, err)
	}
	if _, err := platform.saveSkillInput(skill); err == nil || err.Error() != "SkillNameConflict" {
		t.Fatalf("expected SkillNameConflict on save, got %v", err)
	}
}

func TestBuildMCPClientConfigAndCancelAttempt(t *testing.T) {
	item := marketplace.MCPMarketItem{
		ID:                   "context7",
		CanonicalID:          "io.github.upstash/context7",
		Provider:             marketplace.ProviderMCPFeatured,
		Name:                 "Context7",
		Version:              "4.9.10",
		Homepage:             "https://context7.com",
		RepoURL:              "https://github.com/upstash/context7",
	}
	opt := marketplace.MCPInstallOption{
		ID:          "opt-0",
		Name:        "NPX",
		Transport:   "stdio",
		Supported:   true,
		Command:     "npx",
		Args:        []string{"-y", "@upstash/context7-mcp"},
		EnvTemplate: map[string]string{"CONTEXT7_API_KEY": "${CONTEXT7_API_KEY}"},
		Parameters: []marketplace.MCPMarketParameter{
			{Key: "CONTEXT7_API_KEY", Required: true, Secret: true},
		},
	}

	if _, err := BuildMCPClientConfig(item, opt, "", map[string]string{}, 0); err == nil {
		t.Fatal("expected error when required parameter is missing")
	}

	cfg, err := BuildMCPClientConfig(item, opt, "", map[string]string{"CONTEXT7_API_KEY": "secret-val"}, 0)
	if err != nil {
		t.Fatalf("build config: %v", err)
	}
	if cfg.StartupTimeout != 300 || cfg.Command != "npx" || len(cfg.Environment) != 1 || cfg.Environment[0].Value != "secret-val" {
		t.Fatalf("unexpected built config: %+v", cfg)
	}
	if cfg.Source == nil || cfg.Source.CanonicalID != "io.github.upstash/context7" {
		t.Fatalf("expected source metadata: %+v", cfg.Source)
	}

	// 验证 CancelMCPConnect 可取消已登记的上下文
	platform := NewPlatform(NewRegistry(), t.TempDir())
	defer platform.Shutdown()
	ctx, cancel := context.WithCancel(context.Background())
	platform.mu.Lock()
	platform.attemptCancels["attempt-1"] = cancel
	platform.mu.Unlock()

	if !platform.CancelMCPConnect("attempt-1") {
		t.Fatal("expected CancelMCPConnect to return true")
	}
	select {
	case <-ctx.Done():
	case <-time.After(time.Second):
		t.Fatal("expected context to be cancelled")
	}
}
