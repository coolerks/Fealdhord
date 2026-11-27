package chat

import (
	"context"
	"encoding/json"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/agentrun"
	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/appagent"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/fsnotify/fsnotify"
)

func workspaceGroupFixture(t *testing.T) (*Service, Group, Conversation, string) {
	t.Helper()
	base := t.TempDir()
	store, err := database.Open(t.Context(), filepath.Join(base, "app.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { store.Close() })
	svc, err := New(t.Context(), store, nil, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(svc.Close)
	dir := filepath.Join(base, "project")
	if err := os.Mkdir(dir, 0o700); err != nil {
		t.Fatal(err)
	}
	group, err := svc.CreateGroup(t.Context(), "项目", []string{dir})
	if err != nil {
		t.Fatal(err)
	}
	conv, err := svc.CreateInGroup(t.Context(), group.ID, "工作区")
	if err != nil {
		t.Fatal(err)
	}
	return svc, group, conv, group.Folders[0]
}

func workspaceTestFile(t *testing.T, dir, name, content string) string {
	t.Helper()
	path := filepath.Join(dir, name)
	if err := os.WriteFile(path, []byte(content), 0o600); err != nil {
		t.Fatal(err)
	}
	return path
}

func workspaceFileURL(path string, fragment string) string {
	slash := filepath.ToSlash(path)
	link := url.URL{Scheme: "file", Path: slash, Fragment: fragment}
	if strings.HasPrefix(slash, "//") {
		link.Host, link.Path, _ = strings.Cut(strings.TrimPrefix(slash, "//"), "/")
		link.Path = "/" + link.Path
	} else if !strings.HasPrefix(slash, "/") {
		link.Path = "/" + slash
	}
	return link.String()
}

func TestWorkspaceUnicodePathsAndPreview(t *testing.T) {
	svc, _, conv, dir := workspaceGroupFixture(t)
	ctx := t.Context()
	text := strings.Repeat("中", maxPreviewTextBytes/3+2)
	source := workspaceTestFile(t, dir, "草稿%20文件.txt", text)
	workspaceTestFile(t, dir, "草稿 文件.txt", "另一份文件")

	for _, href := range []string{workspaceFileURL(source, "L1-L2"), "草稿%2520文件.txt#L1-L2"} {
		target, err := svc.ResolveWorkspaceLink(ctx, conv.ID, href)
		if err != nil || !target.Exists || target.Path != source || target.StartLine != 1 || target.EndLine != 2 {
			t.Fatalf("incorrect target for %q: %+v, %v", href, target, err)
		}
	}
	preview, err := svc.ReadWorkspaceFile(ctx, conv.ID, source)
	if err != nil || !preview.Truncated || preview.Content != text[:maxPreviewTextBytes/3*3] {
		t.Fatalf("preview returned %d bytes, truncated=%v, err=%v", len(preview.Content), preview.Truncated, err)
	}
}

func TestWorkspaceSaveAsPreservesFileIdentityAndCompletesCopy(t *testing.T) {
	svc, _, conv, dir := workspaceGroupFixture(t)
	ctx := t.Context()
	source := workspaceTestFile(t, dir, "source.txt", "源文件")
	destination := source
	api := NewAPIWithHooks(svc, DesktopHooks{SaveFile: func(context.Context, string, string, string, string) (string, error) {
		return destination, nil
	}})
	if saved, err := api.SaveWorkspaceFileAs(ctx, conv.ID, source); saved || err == nil || err.Error() != "FileChanged" {
		t.Fatalf("same file save returned saved=%v err=%v", saved, err)
	}
	if content, err := os.ReadFile(source); err != nil || string(content) != "源文件" {
		t.Fatalf("original changed: %q, %v", content, err)
	}
	t.Run("same identity through hard link", func(t *testing.T) {
		destination = filepath.Join(dir, "same.txt")
		if err := os.Link(source, destination); err != nil {
			t.Skipf("hard links unavailable: %v", err)
		}
		if saved, err := api.SaveWorkspaceFileAs(ctx, conv.ID, source); saved || err == nil || err.Error() != "FileChanged" {
			t.Fatalf("hard link save returned saved=%v err=%v", saved, err)
		}
	})

	destDir := t.TempDir()
	destination = workspaceTestFile(t, destDir, "export.txt", "旧内容")
	info, err := os.Stat(source)
	if err != nil {
		t.Fatal(err)
	}
	unreadable, err := os.Open(source)
	if err != nil {
		t.Fatal(err)
	}
	unreadable.Close()
	if err := copyWorkspaceFile(ctx, unreadable, info, destination); err == nil {
		t.Fatal("closed source unexpectedly copied")
	}
	if content, err := os.ReadFile(destination); err != nil || string(content) != "旧内容" {
		t.Fatalf("failed copy changed destination: %q, %v", content, err)
	}
	if saved, err := api.SaveWorkspaceFileAs(ctx, conv.ID, source); !saved || err != nil {
		t.Fatalf("normal save returned saved=%v err=%v", saved, err)
	}
	if content, err := os.ReadFile(destination); err != nil || string(content) != "源文件" {
		t.Fatalf("incorrect copy: %q, %v", content, err)
	}
	if entries, err := os.ReadDir(destDir); err != nil || len(entries) != 1 {
		t.Fatalf("unexpected export directory entries: %v, %v", entries, err)
	}
}

func TestWorkspacePathAuthorizationMatchesDesktopAndPreview(t *testing.T) {
	svc, group, conv, dir := workspaceGroupFixture(t)
	ctx := t.Context()
	outsideDir := t.TempDir()
	outside := workspaceTestFile(t, outsideDir, "attachment.txt", "附件")
	opened := make([]string, 0)
	open := func(path string) error { opened = append(opened, path); return nil }
	saveDialog := func(context.Context, string, string, string, string) (string, error) {
		t.Fatal("an unauthorized source must not open a save dialog")
		return "", nil
	}
	api := NewAPIWithHooks(svc, DesktopHooks{OpenPath: open, RevealPath: open, SaveFile: saveDialog})
	link := filepath.Join(dir, "linked.txt")
	if err := os.Symlink(outside, link); err != nil {
		t.Skipf("symbolic links unavailable: %v", err)
	}
	if err := api.OpenWorkspacePath(ctx, conv.ID, link); err == nil {
		t.Fatal("opened outside workspace")
	}
	if err := api.RevealWorkspacePath(ctx, conv.ID, link); err == nil {
		t.Fatal("revealed outside workspace")
	}
	if _, err := api.ReadWorkspaceFile(ctx, conv.ID, link); err == nil {
		t.Fatal("previewed outside workspace")
	}
	if _, err := api.ResolveWorkspaceLink(ctx, conv.ID, workspaceFileURL(link, "")); err == nil {
		t.Fatal("resolved outside workspace")
	}
	if saved, err := api.SaveWorkspaceFileAs(ctx, conv.ID, link); saved || err == nil {
		t.Fatalf("exported outside workspace: %v, %v", saved, err)
	}
	if len(opened) != 0 {
		t.Fatalf("passed rejected path to desktop hooks: %v", opened)
	}

	inside := workspaceTestFile(t, dir, "inside.txt", "工作区")
	insideLink := filepath.Join(dir, "inside-link.txt")
	if err := os.Symlink(filepath.Base(inside), insideLink); err != nil {
		t.Fatal(err)
	}
	if err := api.OpenWorkspacePath(ctx, conv.ID, insideLink); err != nil || len(opened) != 1 || opened[0] != inside {
		t.Fatalf("inside file should open using its checked path: %v, %v", opened, err)
	}

	_, _, attachments, _, err := prepareAttachments([]SendAttachment{{Kind: "file", Path: outside}}, true)
	if err != nil {
		t.Fatal(err)
	}
	raw, err := json.Marshal(attachments)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := svc.store.ChatQueries().AppendChatMessage(ctx, sqlc.AppendChatMessageParams{
		ID: "attachment-message", ConversationID: conv.ID, Role: "user", Status: "complete", Attachments: string(raw),
	}); err != nil {
		t.Fatal(err)
	}
	if err := api.OpenWorkspacePath(ctx, conv.ID, attachments[0].Path); err != nil {
		t.Fatalf("explicitly attached file unavailable: %v", err)
	}

	if err := os.Rename(dir, dir+"-original"); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(outsideDir, dir); err != nil {
		t.Fatal(err)
	}
	if err := api.OpenGroupFolder(ctx, group.ID, dir); err == nil {
		t.Fatal("opened a replaced group root")
	}
	if _, err := api.ListWorkspaceDir(ctx, conv.ID, 0, "", 0, 3); err == nil {
		t.Fatal("listed a replaced group root")
	}
}

func TestWorkspaceSaveReauthorizesAfterDialog(t *testing.T) {
	svc, group, conv, dir := workspaceGroupFixture(t)
	ctx := t.Context()
	source := workspaceTestFile(t, dir, "source.txt", "工作区文件")
	destination := workspaceTestFile(t, t.TempDir(), "export.txt", "保留内容")
	newFolder := t.TempDir()
	api := NewAPIWithHooks(svc, DesktopHooks{SaveFile: func(context.Context, string, string, string, string) (string, error) {
		if _, err := svc.SaveGroup(ctx, GroupInput{ID: group.ID, Name: group.Name, Folders: []string{newFolder}}); err != nil {
			t.Fatal(err)
		}
		return destination, nil
	}})
	if saved, err := api.SaveWorkspaceFileAs(ctx, conv.ID, source); saved || err == nil {
		t.Fatalf("saved after access was revoked: %v, %v", saved, err)
	}
	if content, err := os.ReadFile(destination); err != nil || string(content) != "保留内容" {
		t.Fatalf("unauthorized save changed destination: %q, %v", content, err)
	}
}

type workspaceWriteModel struct{}

func (workspaceWriteModel) Stream(_ context.Context, req *ai.ModelRequest) (<-chan ai.ModelEvent, error) {
	ch := make(chan ai.ModelEvent, 4)
	if len(req.Messages) > 0 && req.Messages[len(req.Messages)-1].Role == "tool" {
		ch <- ai.ModelEvent{Type: "text_delta", Text: "完成"}
		ch <- ai.ModelEvent{Type: "message_end", FinishReason: "stop"}
	} else {
		for _, call := range []ai.ToolCall{
			{ID: "write-1", Name: "write", ArgumentsJSON: `{"path":"note.txt","content":"private original"}`},
			{ID: "edit-1", Name: "edit", ArgumentsJSON: `{"path":"note.txt","oldText":"private original","newText":"private edited"}`},
			{ID: "edit-2", Name: "edit", ArgumentsJSON: `{"path":"note.txt","oldText":"missing","newText":"private changed"}`},
		} {
			ch <- ai.ModelEvent{Type: "tool_call_end", ToolCall: &call}
		}
		ch <- ai.ModelEvent{Type: "message_end", FinishReason: "tool_calls"}
	}
	close(ch)
	return ch, nil
}

func (workspaceWriteModel) Generate(context.Context, *ai.ModelRequest) (*ai.ModelResponse, error) {
	panic("unexpected non-streaming request")
}

func TestWorkspaceActualFileToolsRecordOnlySuccessfulPaths(t *testing.T) {
	home := t.TempDir()
	output := filepath.Join(home, "output")
	ctx := agentrun.WithWorkspace(agentrun.WithApprovalMode(t.Context(), agentrun.ApprovalBypass), agentrun.Workspace{HomeDir: home, OutputDir: output})
	platform := appagent.NewPlatform(appagent.NewRegistry(), t.TempDir())
	tools, _, err := platform.RunTools("test", nil, false)
	if err != nil {
		t.Fatal(err)
	}
	started := time.Now()
	var work replyWork
	for event := range agentrun.Stream(ctx, workspaceWriteModel{}, ai.ModelRequest{}, tools) {
		if event.Error != nil {
			t.Fatal(event.Error)
		}
		work.observe(event, time.Now())
	}
	path := filepath.Join(output, "note.txt")
	if content, err := os.ReadFile(path); err != nil || string(content) != "private edited" {
		t.Fatalf("file tools did not finish: %q, %v", content, err)
	}
	snapshot := work.snapshot(started, time.Now(), "complete")
	if snapshot == nil || len(snapshot.Tools) != 3 {
		t.Fatalf("invalid work snapshot: %+v", snapshot)
	}
	for i, step := range snapshot.Tools {
		if step.Arguments == nil || *step.Arguments != "{}" || step.Result != nil {
			t.Fatalf("unexpected private payload for step %d: %+v", i, step)
		}
		if i < 2 && (step.Status != "completed" || step.FilePath != path) {
			t.Fatalf("missing path for completed tool %d: %+v", i, step)
		}
		if i == 2 && (step.Status != "failed" || step.FilePath != "") {
			t.Fatalf("failed edit recorded a path: %+v", step)
		}
	}
	raw, err := json.Marshal(snapshot)
	if err != nil || strings.Contains(string(raw), "private edited") {
		t.Fatalf("invalid persisted snapshot: %s, %v", raw, err)
	}
	var restored ReplyWork
	if err := json.Unmarshal(raw, &restored); err != nil || len(restored.Tools) != 3 || restored.Tools[0].FilePath != path {
		t.Fatalf("missing path from saved reply: %+v, %v", restored, err)
	}
}

func TestWorkspaceWatcherCoalescesStructuralEventsByDirectory(t *testing.T) {
	events := make(chan WorkspaceChangedEvent, 3)
	dir := t.TempDir()
	w := &workspaceWatcher{
		byDir:   map[string]map[watchedTarget]struct{}{dir: {{conversationID: "conv", displayDir: dir}: {}}},
		timers:  make(map[string]*workspaceDebounce),
		publish: func(event WorkspaceChangedEvent) { events <- event },
	}
	t.Cleanup(w.close)
	w.handleEvent(fsnotify.Event{Name: filepath.Join(dir, "sibling.txt"), Op: fsnotify.Create})
	w.handleEvent(fsnotify.Event{Name: filepath.Join(dir, "preview.txt"), Op: fsnotify.Rename})
	w.handleEvent(fsnotify.Event{Name: filepath.Join(dir, "edited.txt"), Op: fsnotify.Write})
	received := make(map[string]string)
	for len(received) < 2 {
		select {
		case event := <-events:
			received[event.Kind] = event.Path
		case <-time.After(2 * time.Second):
			t.Fatalf("missing watcher event: %v", received)
		}
	}
	if received["dir"] != dir || received["file"] != filepath.Join(dir, "edited.txt") {
		t.Fatalf("unexpected paths: %v", received)
	}
}
