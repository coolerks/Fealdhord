package chat

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"

	"github.com/coolerks/Fealdhord/internal/localfs"
)

type workspacePath struct {
	root      string
	anchor    string
	relative  string
	exactFile bool
}

func (p workspacePath) absolute() string {
	return filepath.Join(p.root, p.relative)
}

func (p workspacePath) openRoot() (*os.Root, error) {
	if p.anchor != "" {
		return localfs.OpenOutputRoot(p.anchor, p.root, false)
	}
	return localfs.OpenCanonicalDirectory(p.root)
}

func (p workspacePath) stat(root *os.Root) (os.FileInfo, error) {
	if p.exactFile {
		info, err := root.Lstat(p.relative)
		if err != nil {
			return nil, err
		}
		if !info.Mode().IsRegular() {
			return nil, modelError("PathNotAllowed")
		}
		return info, nil
	}
	info, err := root.Stat(p.relative)
	if err != nil {
		return nil, err
	}
	if !info.IsDir() && !info.Mode().IsRegular() {
		return nil, modelError("FileUnavailable")
	}
	return info, nil
}

// nativePath verifies the resolved path against the directory handle before
// handing it to an operating system API that takes a pathname.
func (p workspacePath) nativePath() (string, os.FileInfo, error) {
	root, err := p.openRoot()
	if err != nil {
		return "", nil, err
	}
	defer root.Close()
	info, err := p.stat(root)
	if err != nil {
		return "", nil, err
	}
	base, err := filepath.EvalSymlinks(p.root)
	if err != nil {
		return "", nil, err
	}
	real, err := filepath.EvalSymlinks(p.absolute())
	if err != nil {
		return "", nil, err
	}
	relative, ok := relativeWorkspacePath(base, real)
	if !ok || (p.exactFile && relative != p.relative) {
		return "", nil, modelError("PathNotAllowed")
	}
	actual, err := root.Stat(relative)
	if err != nil || !os.SameFile(info, actual) {
		return "", nil, modelError("PathNotAllowed")
	}
	onDisk, err := os.Stat(real)
	if err != nil || !os.SameFile(info, onDisk) {
		return "", nil, modelError("PathNotAllowed")
	}
	return real, info, nil
}

func (p workspacePath) openFile() (*os.File, os.FileInfo, error) {
	root, err := p.openRoot()
	if err != nil {
		return nil, nil, err
	}
	defer root.Close()
	info, err := p.stat(root)
	if err != nil || !info.Mode().IsRegular() {
		return nil, nil, modelError("FileUnavailable")
	}
	file, err := localfs.OpenRegularFile(root, p.relative)
	if err != nil {
		return nil, nil, err
	}
	actual, err := file.Stat()
	if err != nil || !os.SameFile(info, actual) {
		file.Close()
		return nil, nil, modelError("FileUnavailable")
	}
	return file, actual, nil
}

func relativeWorkspacePath(base, candidate string) (string, bool) {
	relative, err := filepath.Rel(base, candidate)
	return relative, err == nil && filepath.IsLocal(relative)
}

func (ws resolvedWorkspace) atRoot(index int, relative string) workspacePath {
	return workspacePath{root: ws.roots[index], anchor: ws.outputAnchor, relative: relative}
}

func (ws resolvedWorkspace) absoluteTarget(path string) (workspacePath, bool) {
	for i, dir := range ws.roots {
		if rel, ok := relativeWorkspacePath(dir, path); ok {
			return ws.atRoot(i, rel), true
		}
	}
	for _, attachment := range ws.readOnlyPaths {
		if attachment.Kind == "folder" {
			if rel, ok := relativeWorkspacePath(attachment.Path, path); ok {
				return workspacePath{root: attachment.Path, relative: rel}, true
			}
		} else if path == attachment.Path {
			return workspacePath{root: filepath.Dir(path), relative: filepath.Base(path), exactFile: true}, true
		}
	}
	return workspacePath{}, false
}

func (ws resolvedWorkspace) target(rawPath string) (workspacePath, error) {
	if rawPath == "" || strings.ContainsRune(rawPath, 0) {
		return workspacePath{}, modelError("PathNotAllowed")
	}
	path := filepath.Clean(rawPath)
	if filepath.IsAbs(path) {
		if target, ok := ws.absoluteTarget(path); ok {
			return target, nil
		}
		// The platform may spell a configured path through a system alias.
		if real, err := filepath.EvalSymlinks(path); err == nil && real != path {
			if target, ok := ws.absoluteTarget(real); ok {
				return target, nil
			}
			if ws.outputDir != "" {
				base, err := filepath.EvalSymlinks(ws.outputDir)
				if rel, ok := relativeWorkspacePath(base, real); err == nil && ok {
					return ws.atRoot(0, rel), nil
				}
			}
		}
	} else if filepath.IsLocal(path) && len(ws.roots) != 0 {
		for i := range ws.roots {
			target := ws.atRoot(i, path)
			root, err := target.openRoot()
			if err != nil {
				continue
			}
			_, err = target.stat(root)
			root.Close()
			if err == nil {
				return target, nil
			}
		}
		return ws.atRoot(0, path), nil
	}
	return workspacePath{}, modelError("PathNotAllowed")
}

func (s *Service) workspaceTarget(ctx context.Context, conversationID, targetPath string) (workspacePath, error) {
	ws, err := s.resolveConversationWorkspace(ctx, conversationID, true)
	if err != nil {
		return workspacePath{}, err
	}
	return ws.target(targetPath)
}

func (s *Service) AuthorizeWorkspacePath(ctx context.Context, conversationID, targetPath string) (string, bool, error) {
	target, err := s.workspaceTarget(ctx, conversationID, targetPath)
	if err != nil {
		return "", false, err
	}
	path, info, err := target.nativePath()
	if errors.Is(err, os.ErrNotExist) {
		return "", false, modelError("FileUnavailable")
	}
	if err != nil {
		return "", false, modelError("PathNotAllowed")
	}
	return path, info.IsDir(), nil
}

func (s *Service) AuthorizeGroupFolder(ctx context.Context, groupID, folderPath string) (string, error) {
	group, err := s.GroupDetails(ctx, groupID)
	if err != nil {
		return "", err
	}
	clean := filepath.Clean(folderPath)
	for _, dir := range group.Folders {
		if dir != clean {
			continue
		}
		path, info, err := (workspacePath{root: dir, relative: "."}).nativePath()
		if err != nil || !info.IsDir() {
			return "", modelError("DirectoryUnavailable")
		}
		return path, nil
	}
	return "", modelError("PathNotAllowed")
}
