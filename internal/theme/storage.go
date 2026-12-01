package theme

import (
	"crypto/rand"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"os"
	"path"
	"path/filepath"
	"strings"

	"github.com/coolerks/Fealdhord/internal/localfs"
)

func (s *Service) openBase() (*os.Root, error) {
	if s.dir == "" {
		return nil, os.ErrNotExist
	}
	info, err := os.Lstat(s.dir)
	if err != nil {
		return nil, err
	}
	if !info.IsDir() {
		return nil, errors.New("主题根目录无效。")
	}
	root, err := localfs.OpenDirectory(s.dir)
	if err != nil {
		return nil, err
	}
	return checkOpenedDirectory(root, info)
}

func checkOpenedDirectory(root *os.Root, expected fs.FileInfo) (*os.Root, error) {
	actual, err := root.Stat(".")
	if err != nil || !os.SameFile(expected, actual) {
		root.Close()
		return nil, errors.New("主题目录已变更。")
	}
	return root, nil
}

func openChildDirectory(root *os.Root, name string, create bool) (*os.Root, error) {
	info, err := root.Lstat(name)
	if create && errors.Is(err, os.ErrNotExist) {
		if err := root.Mkdir(name, 0o755); err != nil && !errors.Is(err, os.ErrExist) {
			return nil, err
		}
		info, err = root.Lstat(name)
	}
	if err != nil {
		return nil, err
	}
	if !info.IsDir() {
		return nil, errors.New("主题目录必须是实际目录。")
	}
	child, err := root.OpenRoot(name)
	if err != nil {
		return nil, err
	}
	return checkOpenedDirectory(child, info)
}

func openThemeParent(root *os.Root, rel string, create bool) (*os.Root, string, error) {
	dir, leaf := path.Split(rel)
	current, err := root.OpenRoot(".")
	if err != nil {
		return nil, "", err
	}
	if dir == "" {
		return current, leaf, nil
	}
	for part := range strings.SplitSeq(strings.TrimSuffix(dir, "/"), "/") {
		child, err := openChildDirectory(current, part, create)
		current.Close()
		if err != nil {
			return nil, "", err
		}
		current = child
	}
	return current, leaf, nil
}

func openThemeFile(root *os.Root, rel string) (*os.File, error) {
	parent, leaf, err := openThemeParent(root, rel, false)
	if err != nil {
		return nil, err
	}
	defer parent.Close()
	info, err := parent.Lstat(leaf)
	if err != nil {
		return nil, err
	}
	if !info.Mode().IsRegular() {
		return nil, errors.New("主题资源必须是普通文件。")
	}
	file, err := localfs.OpenRegularFile(parent, leaf)
	if err != nil {
		return nil, err
	}
	actual, err := file.Stat()
	if err != nil || !os.SameFile(info, actual) {
		file.Close()
		return nil, errors.New("主题文件已变更。")
	}
	return file, nil
}

func readThemeFile(root *os.Root, rel string, maxBytes int64) ([]byte, error) {
	file, err := openThemeFile(root, rel)
	if err != nil {
		return nil, err
	}
	defer file.Close()
	return readThemeBytes(file, maxBytes)
}

func readThemeBytes(file *os.File, maxBytes int64) ([]byte, error) {
	data, err := io.ReadAll(io.LimitReader(file, maxBytes+1))
	if err != nil {
		return nil, err
	}
	if int64(len(data)) > maxBytes {
		return nil, fmt.Errorf("文件超出大小限制（最大 %d KiB）。", maxBytes>>10)
	}
	return data, nil
}

// The staging directory is private to one publication. Final paths are still
// opened relative to dir handles, including when a user edits the theme folder.
func writeThemeFile(root *os.Root, rel string, data []byte) error {
	parent, leaf, err := openThemeParent(root, rel, true)
	if err != nil {
		return err
	}
	defer parent.Close()
	info, err := parent.Lstat(leaf)
	if err == nil && !info.Mode().IsRegular() {
		return errors.New("主题资源必须是普通文件。")
	}
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	temp := ".file-" + rand.Text()
	file, err := parent.OpenFile(temp, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o644)
	if err != nil {
		return err
	}
	defer parent.Remove(temp)
	_, err = file.Write(data)
	if err := errors.Join(err, file.Close()); err != nil {
		return err
	}
	return parent.Rename(temp, leaf)
}

func temporaryThemeDir(root *os.Root, prefix string) (string, error) {
	name := prefix + rand.Text()
	return name, root.Mkdir(name, 0o700)
}

func copyThemeFiles(from, to *os.Root) error {
	files := 0
	left := int64(MaxPackageBytes)
	return fs.WalkDir(from.FS(), ".", func(rel string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() {
			return err
		}
		files++
		if files > MaxPackageFiles || strings.Count(rel, "/") > MaxPackageDepth {
			return errors.New("主题文件数量或目录层级超出限制。")
		}
		if cleaned, err := CleanRelativePath(rel); err != nil || cleaned != rel {
			return errors.New("主题包含无法安全保存的文件名。")
		}
		data, err := readThemeFile(from, rel, left)
		if err != nil {
			return err
		}
		left -= int64(len(data))
		return writeThemeFile(to, rel, data)
	})
}

// publishThemeDir keeps the original directory recoverable until the validated
// staging directory takes its place. Callers serialize publications and reads.
func publishThemeDir(root *os.Root, staged, id string, overwrite bool) error {
	info, err := root.Lstat(id)
	if errors.Is(err, os.ErrNotExist) {
		return root.Rename(staged, id)
	}
	if err != nil {
		return err
	}
	if !overwrite || !info.IsDir() {
		return errors.New("主题目录已存在或无效。")
	}
	backup, err := temporaryThemeDir(root, ".backup-")
	if err != nil {
		return err
	}
	saved := filepath.Join(backup, id)
	if err := root.Rename(id, saved); err != nil {
		_ = root.Remove(backup)
		return err
	}
	if err := root.Rename(staged, id); err != nil {
		if restoreErr := root.Rename(saved, id); restoreErr != nil {
			slog.Error("恢复旧主题失败，已保留备份", "component", "theme", "theme_id", id, "backup", backup, "error", restoreErr)
			return errors.Join(err, restoreErr)
		}
		_ = root.Remove(backup)
		return err
	}
	if err := root.RemoveAll(backup); err != nil {
		slog.Warn("清理主题替换备份失败", "component", "theme", "theme_id", id, "backup", backup, "error", err)
	}
	return nil
}

func (s *Service) recoverThemeBackups() {
	root, err := s.openBase()
	if err != nil {
		slog.Warn("无法打开主题根目录", "component", "theme", "error", err)
		return
	}
	defer root.Close()
	entries, err := fs.ReadDir(root.FS(), ".")
	if err != nil {
		slog.Warn("无法检查主题备份", "component", "theme", "error", err)
		return
	}
	for _, entry := range entries {
		if !entry.IsDir() || !strings.HasPrefix(entry.Name(), ".backup-") {
			continue
		}
		backup, err := openChildDirectory(root, entry.Name(), false)
		if err != nil {
			continue
		}
		themes, err := fs.ReadDir(backup.FS(), ".")
		backup.Close()
		if err != nil || len(themes) != 1 || !themes[0].IsDir() {
			continue
		}
		id := themes[0].Name()
		if !ValidThemeID(id) || IsBuiltin(id) {
			continue
		}
		if _, err := root.Lstat(id); !errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err := root.Rename(filepath.Join(entry.Name(), id), id); err != nil {
			slog.Error("启动时恢复主题备份失败", "component", "theme", "theme_id", id, "error", err)
			continue
		}
		_ = root.Remove(entry.Name())
		slog.Info("已恢复主题备份", "component", "theme", "theme_id", id)
	}
}
