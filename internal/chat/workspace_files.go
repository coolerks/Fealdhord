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
	roots         []string
	readOnlyPaths []string
}

func (s *Service) resolveConversationWorkspace(ctx context.Context, conversationID string, includeReadOnly bool) (resolvedWorkspace, error) {
	if strings.TrimSpace(conversationID) == "" {
		return resolvedWorkspace{}, modelError("ValidationError")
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
		isGroup:   len(ws.Roots) > 0,
		outputDir: ws.OutputDir,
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
						res.readOnlyPaths = append(res.readOnlyPaths, clean)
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
		stat, err := os.Stat(rootPath)
		exists := err == nil && stat.IsDir()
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
	rootDir := ws.roots[rootIndex]
	stat, err := os.Stat(rootDir)
	if errors.Is(err, os.ErrNotExist) {
		return WorkspaceDirPage{RootIndex: rootIndex, RelPath: rel, Exists: false, Entries: []WorkspaceEntry{}}, nil
	}
	if err != nil || !stat.IsDir() {
		return WorkspaceDirPage{}, modelError("DirectoryUnavailable")
	}
	root, err := os.OpenRoot(rootDir)
	if err != nil {
		return WorkspaceDirPage{}, modelError("DirectoryUnavailable")
	}
	defer root.Close()

	target := "."
	if rel != "" {
		target = filepath.FromSlash(rel)
	}
	dirFile, err := root.Open(target)
	if errors.Is(err, os.ErrNotExist) {
		return WorkspaceDirPage{RootIndex: rootIndex, RelPath: rel, Exists: false, Entries: []WorkspaceEntry{}}, nil
	}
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
			Path:    filepath.Join(rootDir, filepath.FromSlash(itemRel)),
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

func withinBaseDir(base, candidate string) (string, bool) {
	if base == "" || candidate == "" {
		return "", false
	}
	rel, err := filepath.Rel(base, candidate)
	if err != nil {
		return "", false
	}
	if rel == "." {
		return "", true
	}
	if !filepath.IsLocal(rel) {
		return "", false
	}
	return filepath.ToSlash(rel), true
}

func resolveWithinAuthorized(ws resolvedWorkspace, rawPath string) (rootDir, relPath, absPath string, ok bool) {
	if rawPath == "" || strings.ContainsRune(rawPath, 0) {
		return "", "", "", false
	}
	clean := filepath.Clean(rawPath)
	if !filepath.IsAbs(clean) {
		if !filepath.IsLocal(clean) {
			return "", "", "", false
		}
		// 相对路径优先匹配已存在文件的根目录，其次匹配首个根目录。
		for _, r := range ws.roots {
			candidate := filepath.Join(r, clean)
			if _, err := os.Stat(candidate); err == nil {
				if rel, inside := withinBaseDir(r, candidate); inside {
					return r, rel, candidate, true
				}
			}
		}
		if len(ws.roots) > 0 {
			candidate := filepath.Join(ws.roots[0], clean)
			if rel, inside := withinBaseDir(ws.roots[0], candidate); inside {
				return ws.roots[0], rel, candidate, true
			}
		}
		return "", "", "", false
	}
	// 绝对路径先直接比对根目录；必要时解析符号链接再比对。
	candidates := []string{clean}
	if eval, err := filepath.EvalSymlinks(clean); err == nil && eval != clean {
		candidates = append(candidates, eval)
	}
	for _, cand := range candidates {
		for _, r := range ws.roots {
			if rel, inside := withinBaseDir(r, cand); inside {
				return r, rel, cand, true
			}
			if evalRoot, err := filepath.EvalSymlinks(r); err == nil && evalRoot != r {
				if rel, inside := withinBaseDir(evalRoot, cand); inside {
					return evalRoot, rel, cand, true
				}
			}
		}
		for _, ro := range ws.readOnlyPaths {
			info, err := os.Stat(ro)
			if err != nil {
				continue
			}
			if info.IsDir() {
				if rel, inside := withinBaseDir(ro, cand); inside {
					return ro, rel, cand, true
				}
			} else if cand == filepath.Clean(ro) {
				return filepath.Dir(cand), filepath.Base(cand), cand, true
			}
		}
	}
	return "", "", "", false
}

func (s *Service) AuthorizeWorkspacePath(ctx context.Context, conversationID, targetPath string) (string, bool, error) {
	ws, err := s.resolveConversationWorkspace(ctx, conversationID, true)
	if err != nil {
		return "", false, err
	}
	_, _, absPath, ok := resolveWithinAuthorized(ws, targetPath)
	if !ok {
		return "", false, modelError("PathNotAllowed")
	}
	info, err := os.Stat(absPath)
	if err != nil {
		return absPath, false, modelError("FileUnavailable")
	}
	return absPath, info.IsDir(), nil
}

func (s *Service) AuthorizeGroupFolder(ctx context.Context, groupID, folderPath string) (string, error) {
	group, err := s.GroupDetails(ctx, groupID)
	if err != nil {
		return "", err
	}
	clean := filepath.Clean(folderPath)
	for _, f := range group.Folders {
		if filepath.Clean(f) == clean {
			info, err := os.Stat(clean)
			if err != nil || !info.IsDir() {
				return "", modelError("DirectoryUnavailable")
			}
			return clean, nil
		}
	}
	return "", modelError("PathNotAllowed")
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
		if parsed.Host != "" && parsed.Host != "localhost" {
			pathPart = "//" + parsed.Host + pathPart
		}
		// 兼容 Windows file:///C:/... 形式
		if len(pathPart) >= 3 && pathPart[0] == '/' && pathPart[2] == ':' {
			pathPart = pathPart[1:]
		}
		if decoded, err := url.PathUnescape(pathPart); err == nil {
			pathPart = decoded
		}
		fragment = parsed.Fragment
	} else {
		pathPart, fragment, _ = strings.Cut(href, "#")
		if decoded, err := url.PathUnescape(pathPart); err == nil {
			pathPart = decoded
		}
	}
	startLine, endLine := parseLineAnchor(fragment)
	_, relPath, absPath, ok := resolveWithinAuthorized(ws, pathPart)
	if !ok {
		return WorkspaceLinkTarget{}, modelError("PathNotAllowed")
	}
	info, err := os.Stat(absPath)
	exists := err == nil
	isDir := exists && info.IsDir()
	return WorkspaceLinkTarget{
		Path:      absPath,
		RelPath:   relPath,
		Exists:    exists,
		IsDir:     isDir,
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
	ws, err := s.resolveConversationWorkspace(ctx, conversationID, true)
	if err != nil {
		return WorkspaceFilePreview{}, err
	}
	rootDir, relPath, absPath, ok := resolveWithinAuthorized(ws, targetPath)
	if !ok {
		return WorkspaceFilePreview{}, modelError("PathNotAllowed")
	}
	if relPath == "" {
		return WorkspaceFilePreview{}, modelError("FileUnavailable")
	}
	root, err := os.OpenRoot(rootDir)
	if err != nil {
		return WorkspaceFilePreview{}, modelError("DirectoryUnavailable")
	}
	defer root.Close()

	nativeRel := filepath.FromSlash(relPath)
	info, err := root.Stat(nativeRel)
	if err != nil || !info.Mode().IsRegular() {
		return WorkspaceFilePreview{}, modelError("FileUnavailable")
	}
	name := filepath.Base(absPath)
	kind, lang, mimeType := detectPreviewKind(name)

	preview := WorkspaceFilePreview{
		Name:     name,
		Path:     absPath,
		RelPath:  relPath,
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
		file, err := root.Open(nativeRel)
		if err != nil {
			return WorkspaceFilePreview{}, modelError("FileUnavailable")
		}
		defer file.Close()
		data, err := io.ReadAll(io.LimitReader(file, maxPreviewImageBytes+1))
		if err != nil || int64(len(data)) > maxPreviewImageBytes {
			preview.Kind = "binary"
			return preview, nil
		}
		preview.DataURL = "data:" + mimeType + ";base64," + base64.StdEncoding.EncodeToString(data)
		return preview, nil
	}

	file, err := root.Open(nativeRel)
	if err != nil {
		return WorkspaceFilePreview{}, modelError("FileUnavailable")
	}
	defer file.Close()

	data, err := io.ReadAll(io.LimitReader(file, maxPreviewTextBytes+1))
	if err != nil {
		return WorkspaceFilePreview{}, modelError("FileUnavailable")
	}
	truncated := len(data) > maxPreviewTextBytes
	if truncated {
		data = data[:maxPreviewTextBytes]
		// 避免截断在多字节 UTF-8 字符中间
		for len(data) > 0 && !utf8.Valid(data[max(0, len(data)-4):]) {
			data = data[:len(data)-1]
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

func copyFileToPath(srcPath, dstPath string) error {
	src, err := os.Open(srcPath)
	if err != nil {
		return modelError("FileUnavailable")
	}
	defer src.Close()
	if err := os.MkdirAll(filepath.Dir(dstPath), 0o755); err != nil {
		return modelError("StorageError")
	}
	dst, err := os.Create(dstPath)
	if err != nil {
		return modelError("StorageError")
	}
	if _, err := io.Copy(dst, src); err != nil {
		dst.Close()
		return modelError("StorageError")
	}
	if err := dst.Close(); err != nil {
		return modelError("StorageError")
	}
	return nil
}
