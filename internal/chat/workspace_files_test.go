package chat

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/settings"
)

func TestWorkspaceListPreviewAndLinkResolution(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	store, err := database.Open(ctx, filepath.Join(dir, "app.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()

	svc, err := New(ctx, store, nil, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer svc.Close()

	workDir := filepath.Join(dir, "project")
	if err := os.MkdirAll(filepath.Join(workDir, "src"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(workDir, "README.md"), []byte("# Hello\nworld\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(workDir, "src", "main.go"), []byte("package main\nfunc main() {}\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(workDir, "bin.dat"), []byte{0x00, 0x01, 0x02, 0xff}, 0o644); err != nil {
		t.Fatal(err)
	}

	group, err := svc.CreateGroup(ctx, "研发组", []string{workDir})
	if err != nil {
		t.Fatal(err)
	}
	conv, err := svc.CreateInGroup(ctx, group.ID, "测试对话")
	if err != nil {
		t.Fatal(err)
	}

	info, err := svc.WorkspaceInfo(ctx, conv.ID)
	if err != nil {
		t.Fatal(err)
	}
	if !info.IsGroup || len(info.Roots) != 1 || !info.Roots[0].Exists {
		t.Fatalf("unexpected workspace info: %+v", info)
	}

	page, err := svc.ListWorkspaceDir(ctx, conv.ID, 0, "", 0, 50)
	if err != nil {
		t.Fatal(err)
	}
	if len(page.Entries) != 3 || !page.Entries[0].IsDir || page.Entries[0].Name != "src" {
		t.Fatalf("expected dirs first, got %+v", page.Entries)
	}

	// 读取 Markdown 预览
	mdPreview, err := svc.ReadWorkspaceFile(ctx, conv.ID, filepath.Join(workDir, "README.md"))
	if err != nil {
		t.Fatal(err)
	}
	if mdPreview.Kind != "markdown" || !strings.Contains(mdPreview.Content, "# Hello") {
		t.Fatalf("unexpected markdown preview: %+v", mdPreview)
	}

	// 读取二进制文件
	binPreview, err := svc.ReadWorkspaceFile(ctx, conv.ID, filepath.Join(workDir, "bin.dat"))
	if err != nil {
		t.Fatal(err)
	}
	if binPreview.Kind != "binary" {
		t.Fatalf("expected binary kind, got %+v", binPreview)
	}

	// 越权路径必须拒绝
	outside := filepath.Join(dir, "secret.txt")
	_ = os.WriteFile(outside, []byte("nope"), 0o644)
	if _, err := svc.ReadWorkspaceFile(ctx, conv.ID, outside); err == nil {
		t.Fatal("expected PathNotAllowed for outside file")
	}

	// 解析带行号的 file:// 链接
	target, err := svc.ResolveWorkspaceLink(ctx, conv.ID, workspaceFileURL(filepath.Join(workDir, "src", "main.go"), "L1-L2"))
	if err != nil {
		t.Fatal(err)
	}
	if !target.Exists || target.StartLine != 1 || target.EndLine != 2 {
		t.Fatalf("unexpected resolved link: %+v", target)
	}
}

func TestCustomDefaultWorkspaceRootAndWatcher(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	store, err := database.Open(ctx, filepath.Join(dir, "app.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()

	customRoot := filepath.Join(dir, "custom-chat-files")
	if err := os.MkdirAll(customRoot, 0o755); err != nil {
		t.Fatal(err)
	}
	prefs := settings.Defaults()
	prefs.ChatDefaultWorkspaceDir = customRoot
	raw, _ := json.Marshal(prefs)
	rec, err := store.LoadPreferences(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if ok, err := store.SavePreferences(ctx, string(raw), rec.Revision, time.Now().UnixMilli()); err != nil || !ok {
		t.Fatalf("save prefs failed: ok=%v err=%v", ok, err)
	}

	events := make(chan WorkspaceChangedEvent, 4)
	svc, err := New(ctx, store, nil, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer svc.Close()
	svc.SetWorkspaceChangePublisher(func(ev WorkspaceChangedEvent) {
		select {
		case events <- ev:
		default:
		}
	})

	conv, err := svc.Create(ctx, Scope{Kind: "global"}, "自定义目录会话")
	if err != nil {
		t.Fatal(err)
	}
	info, err := svc.WorkspaceInfo(ctx, conv.ID)
	if err != nil {
		t.Fatal(err)
	}
	if len(info.Roots) != 1 || !strings.HasPrefix(info.Roots[0].Path, customRoot) {
		t.Fatalf("expected workspace under customRoot %s, got %+v", customRoot, info)
	}

	// 创建会话目录并监听变更
	if err := os.MkdirAll(info.Roots[0].Path, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := svc.WatchWorkspaceDir(ctx, conv.ID, 0, ""); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(info.Roots[0].Path, "hello.txt"), []byte("hi"), 0o644); err != nil {
		t.Fatal(err)
	}

	select {
	case ev := <-events:
		if ev.ConversationID != conv.ID {
			t.Fatalf("unexpected event: %+v", ev)
		}
	case <-time.After(2 * time.Second):
		t.Fatal("timed out waiting for workspace change event")
	}
}

func TestWorkspaceUnavailableOnReadOnlyQueryError(t *testing.T) {
	ctx := context.Background()
	store, err := database.Open(ctx, filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	svc := &Service{store: store}
	if err := store.Close(); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.WorkspaceInfo(ctx, "history"); err == nil {
		t.Fatal("只读状态不可用时不应打开工作区")
	}
}
