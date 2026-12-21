package chat

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/coolerks/Fealdhord/internal/settings"
)

const (
	defaultDirPageLimit  = 500
	maxDirPageLimit      = 1000
	maxPreviewTextBytes  = 2 << 20  // 2 MiB
	maxPreviewImageBytes = 10 << 20 // 10 MiB
)

type WorkspaceRootInfo struct {
	Index       int    `json:"index"`
	Name        string `json:"name"`
	Path        string `json:"path"`
	Exists      bool   `json:"exists"`
	Unavailable bool   `json:"unavailable,omitempty"`
}

type WorkspaceInfo struct {
	ConversationID   string              `json:"conversationId"`
	IsGroup          bool                `json:"isGroup"`
	DefaultOutputDir string              `json:"defaultOutputDir,omitempty"`
	Roots            []WorkspaceRootInfo `json:"roots"`
}

type WorkspaceEntry struct {
	Name    string `json:"name"`
	RelPath string `json:"relPath"`
	Path    string `json:"path"`
	IsDir   bool   `json:"isDir"`
	Size    int64  `json:"size"`
	ModTime int64  `json:"modTime"`
}

type WorkspaceDirPage struct {
	RootIndex int              `json:"rootIndex"`
	RelPath   string           `json:"relPath"`
	Exists    bool             `json:"exists"`
	Entries   []WorkspaceEntry `json:"entries"`
	Total     int              `json:"total"`
	HasMore   bool             `json:"hasMore"`
}

type WorkspaceFilePreview struct {
	Name      string `json:"name"`
	Path      string `json:"path"`
	RelPath   string `json:"relPath"`
	Kind      string `json:"kind"` // markdown | code | text | image | binary
	Size      int64  `json:"size"`
	ModTime   int64  `json:"modTime"`
	Content   string `json:"content,omitempty"`
	Truncated bool   `json:"truncated,omitempty"`
	MimeType  string `json:"mimeType,omitempty"`
	DataURL   string `json:"dataUrl,omitempty"`
	Language  string `json:"language,omitempty"`
}

type WorkspaceLinkTarget struct {
	Path      string `json:"path"`
	RelPath   string `json:"relPath"`
	Exists    bool   `json:"exists"`
	IsDir     bool   `json:"isDir"`
	StartLine int    `json:"startLine,omitempty"`
	EndLine   int    `json:"endLine,omitempty"`
}

// defaultWorkspaceRoot 返回用户在设置中自定义的默认输出根目录（未配置时为空，表示沿用 ~/.Fealdhord/会话文件）。
func (s *Service) defaultWorkspaceRoot(ctx context.Context) string {
	if s.store == nil {
		return ""
	}
	record, err := s.store.LoadPreferences(ctx)
	if err != nil || record.JSON == "" {
		return ""
	}
	var prefs settings.Preferences
	if err := json.Unmarshal([]byte(record.JSON), &prefs); err != nil {
		return ""
	}
	dir := strings.TrimSpace(prefs.ChatDefaultWorkspaceDir)
	if dir == "" || !filepath.IsAbs(dir) || !utf8.ValidString(dir) || strings.ContainsRune(dir, 0) {
		return ""
	}
	return filepath.Clean(dir)
}

// DefaultWorkspaceDir 返回当前生效的默认会话输出根目录路径（未自定义时为 ~/.Fealdhord/会话文件）。
func (s *Service) DefaultWorkspaceDir(ctx context.Context) (string, error) {
	if custom := s.defaultWorkspaceRoot(ctx); custom != "" {
		return custom, nil
	}
	home, err := os.UserHomeDir()
	if err != nil || !filepath.IsAbs(home) {
		return "", modelError("DirectoryUnavailable")
	}
	return filepath.Join(home, ".Fealdhord", "会话文件"), nil
}

type resolvedWorkspace struct {
	isGroup       bool
	outputDir     string
	outputAnchor  string
	roots         []string
	readOnlyPaths []MessageAttachment
}

func (s *Service) resolveConversationWorkspace(ctx context.Context, conversationID string, includeReadOnly bool) (resolvedWorkspace, error) {
	if strings.TrimSpace(conversationID) == "" {
		return resolvedWorkspace{}, modelError("ValidationError")
	}
	if reason, err := s.store.ArticleConversationReadOnly(ctx, conversationID); err != nil {
		return resolvedWorkspace{}, modelError("StorageError")
	} else if reason == "backup_restored" {
		return resolvedWorkspace{}, modelError("ChatConversationReadOnly")
	}
	q := s.store.ChatQueries()
	row, err := q.GetConversation(ctx, conversationID)
	if errors.Is(err, sql.ErrNoRows) || (err == nil && row.ArchivedAt.Valid) {
		return resolvedWorkspace{}, modelError("ChatConversationUnavailable")
	}
	if err != nil {
		return resolvedWorkspace{}, modelError("StorageError")
	}
	ws, _, err := s.conversationWorkspace(ctx, row)
	if err != nil {
		return resolvedWorkspace{}, err
	}
	res := resolvedWorkspace{
		isGroup:      len(ws.Roots) > 0,
		outputDir:    ws.OutputDir,
		outputAnchor: ws.HomeDir,
	}
	if len(ws.Roots) > 0 {
		res.roots = append(res.roots, ws.Roots...)
	} else if ws.OutputDir != "" {
		res.roots = []string{ws.OutputDir}
	}
	if includeReadOnly {
		msgs, err := q.ListConversationMessages(ctx, conversationID)
		if err == nil {
			seen := make(map[string]struct{})
			for _, m := range msgs {
				if m.Attachments == "" {
					continue
				}
				var atts []MessageAttachment
				if json.Unmarshal([]byte(m.Attachments), &atts) != nil {
					continue
				}
				for _, att := range atts {
					if att.Path == "" || !filepath.IsAbs(att.Path) {
						continue
					}
					clean := filepath.Clean(att.Path)
					if _, ok := seen[clean]; !ok {
						seen[clean] = struct{}{}
						att.Path = clean
						res.readOnlyPaths = append(res.readOnlyPaths, att)
					}
				}
			}
		}
	}
	return res, nil
}

func (s *Service) WorkspaceInfo(ctx context.Context, conversationID string) (WorkspaceInfo, error) {
	ws, err := s.resolveConversationWorkspace(ctx, conversationID, false)
	if err != nil {
		return WorkspaceInfo{}, err
	}
	info := WorkspaceInfo{
		ConversationID:   conversationID,
		IsGroup:          ws.isGroup,
		DefaultOutputDir: ws.outputDir,
		Roots:            make([]WorkspaceRootInfo, 0, len(ws.roots)),
	}
	for i, rootPath := range ws.roots {
		root, err := ws.atRoot(i, ".").openRoot()
		exists := err == nil
		if exists {
			root.Close()
		}
		unavailable := ws.isGroup && !exists
		name := filepath.Base(rootPath)
		if !ws.isGroup {
			name = "会话文件"
		}
		info.Roots = append(info.Roots, WorkspaceRootInfo{
			Index:       i,
			Name:        name,
			Path:        rootPath,
			Exists:      exists,
			Unavailable: unavailable,
		})
	}
	return info, nil
}

func cleanRelPath(rel string) (string, error) {
	rel = strings.TrimSpace(rel)
	if rel == "" || rel == "." || rel == "/" {
		return "", nil
	}
	if strings.ContainsRune(rel, 0) {
		return "", modelError("PathNotAllowed")
	}
	slash := filepath.ToSlash(rel)
	slash = strings.TrimPrefix(slash, "/")
	cleaned := filepath.Clean(filepath.FromSlash(slash))
	if cleaned == "." {
		return "", nil
	}
	if !filepath.IsLocal(cleaned) {
		return "", modelError("PathNotAllowed")
	}
	return filepath.ToSlash(cleaned), nil
}

func (s *Service) ListWorkspaceDir(ctx context.Context, conversationID string, rootIndex int, relPath string, offset, limit int) (WorkspaceDirPage, error) {
	ws, err := s.resolveConversationWorkspace(ctx, conversationID, false)
	if err != nil {
		return WorkspaceDirPage{}, err
	}
	if rootIndex < 0 || rootIndex >= len(ws.roots) {
		return WorkspaceDirPage{}, modelError("ValidationError")
	}
	rel, err := cleanRelPath(relPath)
	if err != nil {
		return WorkspaceDirPage{}, err
	}
	if offset < 0 {
		offset = 0
	}
	if limit <= 0 {
		limit = defaultDirPageLimit
	}
	if limit > maxDirPageLimit {
		limit = maxDirPageLimit
	}
	target := ws.atRoot(rootIndex, ".")
	root, err := target.openRoot()
	if errors.Is(err, os.ErrNotExist) {
		return WorkspaceDirPage{RootIndex: rootIndex, RelPath: rel, Exists: false, Entries: []WorkspaceEntry{}}, nil
	}
	if err != nil {
		return WorkspaceDirPage{}, modelError("DirectoryUnavailable")
	}
	defer root.Close()

	dir := root
	if rel != "" {
		dir, err = root.OpenRoot(filepath.FromSlash(rel))
		if errors.Is(err, os.ErrNotExist) {
			return WorkspaceDirPage{RootIndex: rootIndex, RelPath: rel, Exists: false, Entries: []WorkspaceEntry{}}, nil
		}
		if err != nil {
			return WorkspaceDirPage{}, modelError("DirectoryUnavailable")
		}
		defer dir.Close()
	}
	dirFile, err := dir.Open(".")
	if err != nil {
		return WorkspaceDirPage{}, modelError("DirectoryUnavailable")
	}
	defer dirFile.Close()

	rawEntries, err := dirFile.ReadDir(-1)
	if err != nil {
		return WorkspaceDirPage{}, modelError("DirectoryUnavailable")
	}

	entries := make([]WorkspaceEntry, 0, len(rawEntries))
	for _, item := range rawEntries {
		name := item.Name()
		if name == "" || name == "." || name == ".." {
			continue
		}
		itemRel := name
		if rel != "" {
			itemRel = rel + "/" + name
		}
		isDir := item.IsDir()
		var size int64
		var modTime int64
		if info, statErr := item.Info(); statErr == nil {
			modTime = info.ModTime().UnixMilli()
			if !isDir {
				size = info.Size()
			}
		}
		entries = append(entries, WorkspaceEntry{
			Name:    name,
			RelPath: itemRel,
			Path:    filepath.Join(target.root, filepath.FromSlash(itemRel)),
			IsDir:   isDir,
			Size:    size,
			ModTime: modTime,
		})
	}

	sort.Slice(entries, func(i, j int) bool {
		if entries[i].IsDir != entries[j].IsDir {
			return entries[i].IsDir
		}
		li := strings.ToLower(entries[i].Name)
		lj := strings.ToLower(entries[j].Name)
		if li != lj {
			return li < lj
		}
		return entries[i].Name < entries[j].Name
	})

	total := len(entries)
	if offset > total {
		offset = total
	}
	end := min(offset+limit, total)
	return WorkspaceDirPage{
		RootIndex: rootIndex,
		RelPath:   rel,
		Exists:    true,
		Entries:   entries[offset:end],
		Total:     total,
		HasMore:   end < total,
	}, nil
}

var lineAnchorPattern = regexp.MustCompile(`^L(\d+)(?:-L?(\d+))?$`)

func parseLineAnchor(fragment string) (int, int) {
	m := lineAnchorPattern.FindStringSubmatch(strings.TrimSpace(fragment))
	if m == nil {
		return 0, 0
	}
	start, err := strconv.Atoi(m[1])
	if err != nil || start < 1 {
		return 0, 0
	}
	if m[2] == "" {
		return start, start
	}
	end, err := strconv.Atoi(m[2])
	if err != nil || end < start {
		return start, start
	}
	return start, end
}

func (s *Service) ResolveWorkspaceLink(ctx context.Context, conversationID, rawHref string) (WorkspaceLinkTarget, error) {
	ws, err := s.resolveConversationWorkspace(ctx, conversationID, true)
	if err != nil {
		return WorkspaceLinkTarget{}, err
	}
	href := strings.TrimSpace(rawHref)
	if href == "" {
		return WorkspaceLinkTarget{}, modelError("ValidationError")
	}
	var pathPart, fragment string
	if strings.HasPrefix(strings.ToLower(href), "file://") {
		parsed, err := url.Parse(href)
		if err != nil {
			return WorkspaceLinkTarget{}, modelError("PathNotAllowed")
		}
		pathPart = parsed.Path
		if parsed.Host != "" && !strings.EqualFold(parsed.Host, "localhost") {
			pathPart = "//" + parsed.Host + pathPart
			if filepath.VolumeName(pathPart) == "" {
				return WorkspaceLinkTarget{}, modelError("PathNotAllowed")
			}
		}
		// 兼容 Windows file:///C:/... 形式
		if strings.HasPrefix(pathPart, "/") && filepath.VolumeName(pathPart[1:]) != "" {
			pathPart = pathPart[1:]
		}
		if !filepath.IsAbs(pathPart) {
			return WorkspaceLinkTarget{}, modelError("PathNotAllowed")
		}
		fragment = parsed.Fragment
	} else {
		pathPart, fragment, _ = strings.Cut(href, "#")
		if decoded, err := url.PathUnescape(pathPart); err == nil {
			pathPart = decoded
		}
	}
	startLine, endLine := parseLineAnchor(fragment)
	target, err := ws.target(pathPart)
	if err != nil {
		return WorkspaceLinkTarget{}, err
	}
	_, info, err := target.nativePath()
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return WorkspaceLinkTarget{}, modelError("PathNotAllowed")
	}
	exists := err == nil
	relPath := filepath.ToSlash(target.relative)
	if relPath == "." {
		relPath = ""
	}

	return WorkspaceLinkTarget{
		Path:      target.absolute(),
		RelPath:   relPath,
		Exists:    exists,
		IsDir:     exists && info.IsDir(),
		StartLine: startLine,
		EndLine:   endLine,
	}, nil
}

func detectPreviewKind(name string) (kind string, lang string, mimeType string) {
	ext := strings.ToLower(filepath.Ext(name))
	switch ext {
	case ".md", ".markdown", ".mdx":
		return "markdown", "markdown", "text/markdown"
	case ".png":
		return "image", "", "image/png"
	case ".jpg", ".jpeg":
		return "image", "", "image/jpeg"
	case ".gif":
		return "image", "", "image/gif"
	case ".webp":
		return "image", "", "image/webp"
	case ".svg":
		return "image", "", "image/svg+xml"
	case ".bmp":
		return "image", "", "image/bmp"
	case ".ico":
		return "image", "", "image/x-icon"
	case ".avif":
		return "image", "", "image/avif"
	}
	if mapped, ok := extToHighlightLang[ext]; ok {
		return "code", mapped, "text/plain"
	}
	lowerBase := strings.ToLower(filepath.Base(name))
	switch lowerBase {
	case "dockerfile":
		return "code", "dockerfile", "text/plain"
	case "makefile", "gnumakefile":
		return "code", "makefile", "text/plain"
	case ".gitignore", ".env", ".editorconfig":
		return "text", "", "text/plain"
	}
	if ext == ".txt" || ext == ".log" || ext == ".csv" || ext == ".tsv" {
		return "text", "", "text/plain"
	}
	return "", "", mime.TypeByExtension(ext)
}

var extToHighlightLang = map[string]string{
	".go":         "go",
	".ts":         "typescript",
	".tsx":        "typescript",
	".js":         "javascript",
	".jsx":        "javascript",
	".mjs":        "javascript",
	".cjs":        "javascript",
	".py":         "python",
	".rs":         "rust",
	".java":       "java",
	".kt":         "kotlin",
	".swift":      "swift",
	".c":          "c",
	".h":          "c",
	".cpp":        "cpp",
	".cc":         "cpp",
	".hpp":        "cpp",
	".cs":         "csharp",
	".rb":         "ruby",
	".php":        "php",
	".sh":         "bash",
	".bash":       "bash",
	".zsh":        "bash",
	".ps1":        "powershell",
	".sql":        "sql",
	".json":       "json",
	".jsonc":      "json",
	".yaml":       "yaml",
	".yml":        "yaml",
	".toml":       "ini",
	".ini":        "ini",
	".xml":        "xml",
	".html":       "xml",
	".htm":        "xml",
	".css":        "css",
	".scss":       "scss",
	".less":       "less",
	".vue":        "xml",
	".svelte":     "xml",
	".lua":        "lua",
	".r":          "r",
	".dart":       "dart",
	".scala":      "scala",
	".diff":       "diff",
	".patch":      "diff",
	".graphql":    "graphql",
	".gql":        "graphql",
	".dockerfile": "dockerfile",
}

func looksLikeText(data []byte) bool {
	if len(data) == 0 {
		return true
	}
	if bytes.IndexByte(data, 0) >= 0 {
		return false
	}
	return utf8.Valid(data)
}

func (s *Service) ReadWorkspaceFile(ctx context.Context, conversationID, targetPath string) (WorkspaceFilePreview, error) {
	target, err := s.workspaceTarget(ctx, conversationID, targetPath)
	if err != nil {
		return WorkspaceFilePreview{}, err
	}
	file, info, err := target.openFile()
	if err != nil {
		return WorkspaceFilePreview{}, modelError("FileUnavailable")
	}
	defer file.Close()
	absPath := target.absolute()
	name := filepath.Base(absPath)
	kind, lang, mimeType := detectPreviewKind(name)

	preview := WorkspaceFilePreview{
		Name:     name,
		Path:     absPath,
		RelPath:  filepath.ToSlash(target.relative),
		Kind:     kind,
		Size:     info.Size(),
		ModTime:  info.ModTime().UnixMilli(),
		MimeType: mimeType,
		Language: lang,
	}

	if kind == "image" {
		if info.Size() > maxPreviewImageBytes {
			preview.Kind = "binary"
			return preview, nil
		}

		data, err := io.ReadAll(io.LimitReader(file, maxPreviewImageBytes+1))
		if err != nil || int64(len(data)) > maxPreviewImageBytes {
			preview.Kind = "binary"
			return preview, nil
		}
		preview.DataURL = "data:" + mimeType + ";base64," + base64.StdEncoding.EncodeToString(data)
		return preview, nil
	}

	data, err := io.ReadAll(io.LimitReader(file, maxPreviewTextBytes+1))
	if err != nil {
		return WorkspaceFilePreview{}, modelError("FileUnavailable")
	}
	truncated := len(data) > maxPreviewTextBytes
	if truncated {
		data = data[:maxPreviewTextBytes]
		// Locate the last rune's beginning within the four-byte UTF-8 window.
		start := len(data) - 1
		for start > len(data)-utf8.UTFMax && !utf8.RuneStart(data[start]) {
			start--
		}
		if !utf8.FullRune(data[start:]) {
			data = data[:start]
		}
	}
	if !looksLikeText(data) {
		preview.Kind = "binary"
		return preview, nil
	}
	if preview.Kind == "" {
		preview.Kind = "text"
	}
	preview.Content = string(data)
	preview.Truncated = truncated
	return preview, nil
}
