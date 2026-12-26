package chat

import (
	"context"
	"os"
	"path/filepath"

	"github.com/coolerks/Fealdhord/internal/aiconfig"
)

type DesktopHooks struct {
	PickFiles          func(context.Context) ([]string, error)
	PickFolders        func(context.Context) ([]string, error)
	PickSingleFolder   func(ctx context.Context, title string) (string, error)
	ReadClipboardFiles func() []string
	SaveFile           func(ctx context.Context, title, filename, displayName, pattern string) (string, error)
	RevealPath         func(path string) error
	OpenPath           func(path string) error
}

type API struct {
	service     *Service
	pickFolders func(context.Context) ([]string, error)
	hooks       DesktopHooks
}

func NewAPI(service *Service, pickFolders ...func(context.Context) ([]string, error)) *API {
	api := &API{service: service}
	if len(pickFolders) != 0 {
		api.pickFolders = pickFolders[0]
		api.hooks.PickFolders = pickFolders[0]
	}
	return api
}

func NewAPIWithHooks(service *Service, hooks DesktopHooks) *API {
	api := &API{service: service, hooks: hooks, pickFolders: hooks.PickFolders}
	return api
}

func (a *API) PickAttachments(ctx context.Context, kind string) ([]AttachmentCandidate, error) {
	var paths []string
	var err error
	switch kind {
	case "files":
		if a.hooks.PickFiles == nil {
			return nil, modelError("Unavailable")
		}
		paths, err = a.hooks.PickFiles(ctx)
	case "folders":
		if a.hooks.PickFolders == nil {
			return nil, modelError("Unavailable")
		}
		paths, err = a.hooks.PickFolders(ctx)
	default:
		return nil, modelError("ValidationError")
	}
	if err != nil {
		return nil, err
	}
	return inspectPaths(paths), nil
}

func (a *API) InspectClipboardFiles() []AttachmentCandidate {
	if a.hooks.ReadClipboardFiles == nil {
		return nil
	}
	return inspectPaths(a.hooks.ReadClipboardFiles())
}

func (a *API) SaveMermaidImage(ctx context.Context, defaultName, format, data string) (bool, error) {
	if a.hooks.SaveFile == nil {
		return false, modelError("Unavailable")
	}
	if format != "svg" && format != "png" {
		return false, modelError("ValidationError")
	}
	title := "保存 Mermaid 图片"
	displayName := "SVG 矢量图"
	pattern := "*.svg"
	if format == "png" {
		displayName = "PNG 图片"
		pattern = "*.png"
	}
	if defaultName == "" {
		defaultName = "diagram." + format
	}
	path, err := a.hooks.SaveFile(ctx, title, defaultName, displayName, pattern)
	if err != nil {
		return false, err
	}
	if path == "" {
		return false, nil
	}
	if err := saveExportFile(path, format, data); err != nil {
		return false, err
	}
	return true, nil
}

func (a *API) Steer(ctx context.Context, input SteerInput) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	return a.service.Steer(ctx, input)
}

func (a *API) PickGroupFolders(ctx context.Context) ([]string, error) {
	if a.pickFolders == nil {
		return nil, modelError("Unavailable")
	}
	return a.pickFolders(ctx)
}

func (a *API) CreateGroup(ctx context.Context, name string, folders []string) (Group, error) {
	if a.service == nil {
		return Group{}, modelError("StorageError")
	}
	return a.service.CreateGroup(ctx, name, folders)
}

func (a *API) Groups(ctx context.Context) ([]Group, error) {
	if a.service == nil {
		return nil, modelError("StorageError")
	}
	return a.service.Groups(ctx)
}

func (a *API) SaveGroup(ctx context.Context, input GroupInput) (Group, error) {
	if a.service == nil {
		return Group{}, modelError("StorageError")
	}
	return a.service.SaveGroup(ctx, input)
}

func (a *API) GroupDetails(ctx context.Context, id string) (Group, error) {
	if a.service == nil {
		return Group{}, modelError("StorageError")
	}
	return a.service.GroupDetails(ctx, id)
}

func (a *API) ArchivedGroups(ctx context.Context) ([]Group, error) {
	if a.service == nil {
		return nil, modelError("StorageError")
	}
	return a.service.ArchivedGroups(ctx)
}

func (a *API) SetGroupArchived(ctx context.Context, id string, archived bool) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	return a.service.SetGroupArchived(ctx, id, archived)
}

func (a *API) DeleteGroup(ctx context.Context, id string, archived bool) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	return a.service.DeleteGroup(ctx, id, archived)
}

func (a *API) GroupConversations(ctx context.Context, id string) ([]Conversation, error) {
	if a.service == nil {
		return nil, modelError("StorageError")
	}
	return a.service.GroupConversations(ctx, id)
}

func (a *API) CreateInGroup(ctx context.Context, id, title string) (Conversation, error) {
	if a.service == nil {
		return Conversation{}, modelError("StorageError")
	}
	return a.service.CreateInGroup(ctx, id, title)
}

func (a *API) List(ctx context.Context, scope Scope) ([]Conversation, error) {
	if a.service == nil {
		return nil, modelError("StorageError")
	}
	return a.service.List(ctx, scope)
}

func (a *API) ListContextConversations(ctx context.Context, kind, id string) ([]Conversation, error) {
	if a.service == nil {
		return nil, modelError("StorageError")
	}
	return a.service.ListContextConversations(ctx, kind, id)
}

func (a *API) CreateWithContext(ctx context.Context, title string, link ContextLink) (Conversation, error) {
	if a.service == nil {
		return Conversation{}, modelError("StorageError")
	}
	return a.service.CreateWithContext(ctx, title, link)
}

func (a *API) ActiveConversationIDs() []string {
	if a.service == nil {
		return nil
	}
	return a.service.ActiveConversationIDs()
}

func (a *API) ListScheduledConversations(ctx context.Context, taskID string) ([]Conversation, error) {
	if a.service == nil {
		return nil, modelError("StorageError")
	}
	return a.service.ListScheduledConversations(ctx, taskID)
}

func (a *API) Create(ctx context.Context, scope Scope, title string) (Conversation, error) {
	if a.service == nil {
		return Conversation{}, modelError("StorageError")
	}
	return a.service.Create(ctx, scope, title)
}

func (a *API) Branch(ctx context.Context, id, messageID string) (Conversation, error) {
	if a.service == nil {
		return Conversation{}, modelError("StorageError")
	}
	return a.service.Branch(ctx, id, messageID)
}

func (a *API) Messages(ctx context.Context, id string) ([]Message, error) {
	if a.service == nil {
		return nil, modelError("StorageError")
	}
	return a.service.Messages(ctx, id)
}

func (a *API) Model(ctx context.Context) (aiconfig.Model, error) {
	if a.service == nil {
		return aiconfig.Model{}, modelError("StorageError")
	}
	return a.service.Model(ctx)
}

func (a *API) Send(ctx context.Context, input SendInput) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	if browserChat {
		if len(input.Attachments) > 0 {
			return modelError("Unavailable")
		}
		input.DisableTools = true
		input.DisableInteractiveTools = true
	}
	return a.service.Send(ctx, input)
}

func (a *API) SetRunApprovalMode(ctx context.Context, conversationID, messageID, mode string) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	return a.service.SetRunApprovalMode(ctx, conversationID, messageID, mode)
}

func (a *API) Cancel(ctx context.Context, id string) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	return a.service.Cancel(ctx, id)
}

func (a *API) Archived(ctx context.Context, offset int64) (ArchivedPage, error) {
	if a.service == nil {
		return ArchivedPage{}, modelError("StorageError")
	}
	return a.service.Archived(ctx, offset)
}

func (a *API) Rename(ctx context.Context, id, title string) (Conversation, error) {
	if a.service == nil {
		return Conversation{}, modelError("StorageError")
	}
	return a.service.Rename(ctx, id, title)
}

func (a *API) SetPinned(ctx context.Context, id string, pinned bool) (Conversation, error) {
	if a.service == nil {
		return Conversation{}, modelError("StorageError")
	}
	return a.service.SetPinned(ctx, id, pinned)
}

func (a *API) SetArchived(ctx context.Context, id string, archived bool) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	return a.service.SetArchived(ctx, id, archived)
}

func (a *API) Delete(ctx context.Context, id string, archived bool) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	return a.service.Delete(ctx, id, archived)
}

func (a *API) WorkspaceInfo(ctx context.Context, conversationID string) (WorkspaceInfo, error) {
	if a.service == nil {
		return WorkspaceInfo{}, modelError("StorageError")
	}
	return a.service.WorkspaceInfo(ctx, conversationID)
}

func (a *API) ListWorkspaceDir(ctx context.Context, conversationID string, rootIndex int, relPath string, offset, limit int) (WorkspaceDirPage, error) {
	if a.service == nil {
		return WorkspaceDirPage{}, modelError("StorageError")
	}
	return a.service.ListWorkspaceDir(ctx, conversationID, rootIndex, relPath, offset, limit)
}

func (a *API) ReadWorkspaceFile(ctx context.Context, conversationID, targetPath string) (WorkspaceFilePreview, error) {
	if a.service == nil {
		return WorkspaceFilePreview{}, modelError("StorageError")
	}
	return a.service.ReadWorkspaceFile(ctx, conversationID, targetPath)
}

func (a *API) ResolveWorkspaceLink(ctx context.Context, conversationID, rawHref string) (WorkspaceLinkTarget, error) {
	if a.service == nil {
		return WorkspaceLinkTarget{}, modelError("StorageError")
	}
	return a.service.ResolveWorkspaceLink(ctx, conversationID, rawHref)
}

func (a *API) RevealWorkspacePath(ctx context.Context, conversationID, targetPath string) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	if a.hooks.RevealPath == nil {
		return modelError("Unavailable")
	}
	absPath, _, err := a.service.AuthorizeWorkspacePath(ctx, conversationID, targetPath)
	if err != nil {
		return err
	}
	return a.hooks.RevealPath(absPath)
}

func (a *API) OpenWorkspacePath(ctx context.Context, conversationID, targetPath string) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	if a.hooks.OpenPath == nil {
		return modelError("Unavailable")
	}
	absPath, _, err := a.service.AuthorizeWorkspacePath(ctx, conversationID, targetPath)
	if err != nil {
		return err
	}
	return a.hooks.OpenPath(absPath)
}

func (a *API) OpenGroupFolder(ctx context.Context, groupID, folderPath string) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	if a.hooks.OpenPath == nil {
		return modelError("Unavailable")
	}
	absPath, err := a.service.AuthorizeGroupFolder(ctx, groupID, folderPath)
	if err != nil {
		return err
	}
	return a.hooks.OpenPath(absPath)
}

func (a *API) SaveWorkspaceFileAs(ctx context.Context, conversationID, targetPath string) (bool, error) {
	if a.service == nil {
		return false, modelError("StorageError")
	}
	if a.hooks.SaveFile == nil {
		return false, modelError("Unavailable")
	}
	absPath, isDir, err := a.service.AuthorizeWorkspacePath(ctx, conversationID, targetPath)
	if err != nil {
		return false, err
	}
	if isDir {
		return false, modelError("FileUnavailable")
	}
	name := filepath.Base(absPath)
	ext := filepath.Ext(name)
	pattern := "*"
	displayName := "所有文件"
	if ext != "" {
		pattern = "*" + ext
		displayName = ext + " 文件"
	}
	dst, err := a.hooks.SaveFile(ctx, "另存为", name, displayName, pattern)
	if err != nil {
		return false, err
	}
	if dst == "" {
		return false, nil
	}
	target, err := a.service.workspaceTarget(ctx, conversationID, targetPath)
	if err != nil {
		return false, err
	}
	source, info, err := target.openFile()
	if err != nil {
		return false, modelError("FileUnavailable")
	}
	defer source.Close()
	if err := copyWorkspaceFile(ctx, source, info, dst); err != nil {
		return false, err
	}
	return true, nil
}

func (a *API) WatchWorkspaceDir(ctx context.Context, conversationID string, rootIndex int, relPath string) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	return a.service.WatchWorkspaceDir(ctx, conversationID, rootIndex, relPath)
}

func (a *API) UnwatchWorkspaceDir(ctx context.Context, conversationID string, rootIndex int, relPath string) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	return a.service.UnwatchWorkspaceDir(ctx, conversationID, rootIndex, relPath)
}

func (a *API) ClearWorkspaceWatches(conversationID string) {
	if a.service == nil {
		return
	}
	a.service.ClearWorkspaceWatches(conversationID)
}

func (a *API) DefaultWorkspaceDir(ctx context.Context) (string, error) {
	if a.service == nil {
		return "", modelError("StorageError")
	}
	return a.service.DefaultWorkspaceDir(ctx)
}

func (a *API) PickDefaultWorkspaceDir(ctx context.Context) (string, error) {
	if a.hooks.PickSingleFolder == nil {
		return "", modelError("Unavailable")
	}
	return a.hooks.PickSingleFolder(ctx, "选择默认会话文件目录")
}

func (a *API) OpenDefaultWorkspaceDir(ctx context.Context) error {
	if a.service == nil {
		return modelError("StorageError")
	}
	if a.hooks.OpenPath == nil {
		return modelError("Unavailable")
	}
	dir, err := a.service.DefaultWorkspaceDir(ctx)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return modelError("DirectoryUnavailable")
	}
	return a.hooks.OpenPath(dir)
}
