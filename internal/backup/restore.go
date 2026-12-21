package backup

import (
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
)

const restoreBackupsDirName = "restore-backups"

type RestoreBackupItem struct {
	ID        string `json:"id"`
	Path      string `json:"path"`
	CreatedAt string `json:"created_at"`
	SizeBytes int64  `json:"size_bytes"`
}

// copyDir 递归复制目录（跳过符号链接）。
func copyDir(src, dst string) error {
	info, err := os.Stat(src)
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	if !info.IsDir() {
		return nil
	}
	if err := os.MkdirAll(dst, 0o700); err != nil {
		return err
	}
	return filepath.WalkDir(src, func(curr string, d fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if d.Type()&os.ModeSymlink != 0 {
			return nil
		}
		rel, err := filepath.Rel(src, curr)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if d.IsDir() {
			return os.MkdirAll(target, 0o700)
		}
		return copyFile(curr, target)
	})
}

func copyFile(src, dst string) error {
	if err := os.MkdirAll(filepath.Dir(dst), 0o700); err != nil {
		return err
	}
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.OpenFile(dst, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	_, copyErr := io.Copy(out, in)
	syncErr := out.Sync()
	closeErr := out.Close()
	return errors.Join(copyErr, syncErr, closeErr)
}

func dirSize(root string) int64 {
	var total int64
	_ = filepath.WalkDir(root, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return nil
		}
		if info, err := d.Info(); err == nil {
			total += info.Size()
		}
		return nil
	})
	return total
}

func (s *Service) hasExistingDataToBackup(ctx context.Context) (bool, error) {
	if s.store == nil {
		return false, errors.New("数据库未就绪")
	}
	found, err := s.store.HasUserData(ctx)
	if err != nil {
		return false, err
	}
	roots := []string{s.themesDir}
	if s.aiPlatformDir != "" {
		for _, name := range []string{"skills", "skill-packages", "builtin-skills-state.json", "tool-permissions.json", "mcp-clients.json"} {
			roots = append(roots, filepath.Join(s.aiPlatformDir, name))
		}
	}
	for _, root := range roots {
		if root == "" {
			continue
		}
		err := filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
			if err != nil {
				if path == root && d == nil && errors.Is(err, os.ErrNotExist) {
					return nil
				}
				return err
			}
			if d.Type().IsRegular() {
				found = true
			}
			return nil
		})
		if err != nil {
			return false, fmt.Errorf("检查留底文件失败: %w", err)
		}
	}
	return found, nil
}

func (s *Service) restoreBackupsRoot() string {
	return filepath.Join(s.dataDir, restoreBackupsDirName)
}

// createPreRestoreBackup 在替换前对当前非空库和关键库外文件留底。
func (s *Service) createPreRestoreBackup(ctx context.Context, includeMedia bool) (string, error) {
	root := s.restoreBackupsRoot()
	if err := os.MkdirAll(root, 0o700); err != nil {
		return "", fmt.Errorf("创建留底目录失败: %w", err)
	}
	id := time.Now().UTC().Format("20060102T150405.000Z")
	dest := filepath.Join(root, id)
	if err := os.MkdirAll(dest, 0o700); err != nil {
		return "", fmt.Errorf("创建留底子目录失败: %w", err)
	}
	if s.store != nil {
		if err := s.store.Backup(ctx, filepath.Join(dest, "fealdhord.db")); err != nil {
			_ = os.RemoveAll(dest)
			return "", fmt.Errorf("留底数据库快照失败: %w", err)
		}
	}
	if err := copyDir(s.themesDir, filepath.Join(dest, "themes")); err != nil {
		_ = os.RemoveAll(dest)
		return "", fmt.Errorf("留底自定义主题失败: %w", err)
	}
	if s.aiPlatformDir != "" {
		if err := copyDir(filepath.Join(s.aiPlatformDir, "skills"), filepath.Join(dest, "ai-platform", "skills")); err != nil {
			_ = os.RemoveAll(dest)
			return "", fmt.Errorf("留底 Skills 失败: %w", err)
		}
		if err := copyDir(filepath.Join(s.aiPlatformDir, "skill-packages"), filepath.Join(dest, "ai-platform", "skill-packages")); err != nil {
			_ = os.RemoveAll(dest)
			return "", fmt.Errorf("留底 Skill 资源包失败: %w", err)
		}
		for _, name := range []string{"builtin-skills-state.json", "tool-permissions.json", "mcp-clients.json"} {
			src := filepath.Join(s.aiPlatformDir, name)
			if _, err := os.Stat(src); err != nil && !errors.Is(err, os.ErrNotExist) {
				_ = os.RemoveAll(dest)
				return "", err
			} else if err == nil {
				if err := copyFile(src, filepath.Join(dest, "ai-platform", name)); err != nil {
					_ = os.RemoveAll(dest)
					return "", fmt.Errorf("留底配置 %s 失败: %w", name, err)
				}
			}
		}
	}
	if includeMedia && s.mediaCacheDir != "" {
		if err := copyDir(s.mediaCacheDir, filepath.Join(dest, "media")); err != nil {
			_ = os.RemoveAll(dest)
			return "", fmt.Errorf("留底媒体缓存失败: %w", err)
		}
	}
	return dest, nil
}

func (s *Service) pruneRestoreBackups(keep int) {
	if keep <= 0 {
		keep = defaultRestoreKeep
	}
	items := s.listRestoreBackupsInternal()
	if len(items) <= keep {
		return
	}
	for _, item := range items[keep:] {
		if err := os.RemoveAll(item.Path); err != nil {
			slog.Warn("清理旧恢复留底失败", "component", "backup", "id", item.ID, "error", err)
		}
	}
}

func (s *Service) listRestoreBackupsInternal() []RestoreBackupItem {
	root := s.restoreBackupsRoot()
	entries, err := os.ReadDir(root)
	if err != nil {
		return []RestoreBackupItem{}
	}
	items := make([]RestoreBackupItem, 0, len(entries))
	for _, entry := range entries {
		if !entry.IsDir() || strings.HasPrefix(entry.Name(), ".") {
			continue
		}
		full := filepath.Join(root, entry.Name())
		created := entry.Name()
		if parsed, err := time.Parse("20060102T150405.000Z", entry.Name()); err == nil {
			created = parsed.UTC().Format(time.RFC3339)
		} else if info, err := entry.Info(); err == nil {
			created = info.ModTime().UTC().Format(time.RFC3339)
		}
		items = append(items, RestoreBackupItem{
			ID:        entry.Name(),
			Path:      full,
			CreatedAt: created,
			SizeBytes: dirSize(full),
		})
	}
	sort.Slice(items, func(i, j int) bool { return items[i].ID > items[j].ID })
	return items
}

// swapDirectorySafe 先把原目录移入回滚槽并立即通过 onMoved 登记回滚，再移入新目录；
// 若第二步移入失败，调用方执行已登记回滚栈即可把原目录完整归位。
func swapDirectorySafe(target, incoming, rollbackSlot string, onMoved func(), injectFail func(step string) error) error {
	if _, err := os.Stat(target); err == nil {
		if err := os.MkdirAll(filepath.Dir(rollbackSlot), 0o700); err != nil {
			return err
		}
		if err := os.Rename(target, rollbackSlot); err != nil {
			if err := copyThenRemoveDirectory(target, rollbackSlot, onMoved, os.RemoveAll); err != nil {
				return err
			}
		} else {
			onMoved()
		}
	} else if !errors.Is(err, os.ErrNotExist) {
		return err
	} else {
		// 原目录不存在，但后续若新目录部分写入也需要清理
		onMoved()
	}
	if injectFail != nil {
		if err := injectFail("dir:" + filepath.Base(target)); err != nil {
			return err
		}
	}
	if incoming != "" {
		if _, err := os.Stat(incoming); err != nil && !errors.Is(err, os.ErrNotExist) {
			return err
		} else if err == nil {
			if err := os.MkdirAll(filepath.Dir(target), 0o700); err != nil {
				return err
			}
			if err := os.Rename(incoming, target); err != nil {
				if err := copyDir(incoming, target); err != nil {
					return err
				}
			}
		}
	}
	return nil
}

// 跨卷时先确认副本完整，再登记回滚，最后才允许递归删除。
func copyThenRemoveDirectory(target, slot string, register func(), remove func(string) error) error {
	if err := copyDir(target, slot); err != nil {
		return err
	}
	register()
	return remove(target)
}

func restoreFromRollbackSlot(target, rollbackSlot string) error {
	if err := os.RemoveAll(target); err != nil {
		return err
	}
	if _, err := os.Stat(rollbackSlot); errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(target), 0o700); err != nil {
		return err
	}
	if err := os.Rename(rollbackSlot, target); err != nil {
		return copyDir(rollbackSlot, target)
	}
	return nil
}

// swapFileSafe 先将原文件移入回滚槽并立即登记回滚，再移入新文件。
func swapFileSafe(target, incoming, rollbackSlot string, onMoved func(), injectFail func(step string) error) error {
	if _, err := os.Stat(target); err == nil {
		if err := os.MkdirAll(filepath.Dir(rollbackSlot), 0o700); err != nil {
			return err
		}
		if err := os.Rename(target, rollbackSlot); err != nil {
			if err := copyFile(target, rollbackSlot); err != nil {
				return err
			}
			if err := os.Remove(target); err != nil {
				return err
			}
		}
		onMoved()
	} else if !errors.Is(err, os.ErrNotExist) {
		return err
	} else {
		onMoved()
	}
	if injectFail != nil {
		if err := injectFail("file:" + filepath.Base(target)); err != nil {
			return err
		}
	}
	if incoming != "" {
		if _, err := os.Stat(incoming); err != nil && !errors.Is(err, os.ErrNotExist) {
			return err
		} else if err == nil {
			if err := os.MkdirAll(filepath.Dir(target), 0o700); err != nil {
				return err
			}
			if err := os.Rename(incoming, target); err != nil {
				return copyFile(incoming, target)
			}
		}
	}
	return nil
}

func restoreFileFromRollbackSlot(target, rollbackSlot string) error {
	if err := os.Remove(target); err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	if _, err := os.Stat(rollbackSlot); errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(target), 0o700); err != nil {
		return err
	}
	if err := os.Rename(rollbackSlot, target); err != nil {
		return copyFile(rollbackSlot, target)
	}
	return nil
}

type swapOutcome struct {
	summary           database.RestoredStateSummary
	servicesStopped   bool
	rolledBackCleanly bool
	rollbackDirKept   string
}

// applyExtractedBackup 执行原子换入 + 打开检查 + 静默保护；任一步失败立即回滚原库和原文件。
// 仅在全部成功或回滚完全无错时清理 rollbackDir；若回滚自身失败则保留 rollbackDir 避免原始文件丢失。
func (s *Service) applyExtractedBackup(ctx context.Context, extractDir string, manifest Manifest) (swapOutcome, error) {
	// 先创建回滚目录，再停服务与关库，避免关库后才因无法创建目录直接返回。
	rollbackDir, err := os.MkdirTemp(s.dataDir, ".restore-rollback-*")
	if err != nil {
		return swapOutcome{}, fmt.Errorf("创建回滚临时目录失败: %w", err)
	}
	keepRollbackDir := false
	defer func() {
		if !keepRollbackDir {
			_ = os.RemoveAll(rollbackDir)
		}
	}()

	if s.beforeSwap != nil {
		s.beforeSwap()
	}
	if s.store != nil {
		if err := s.store.Close(); err != nil {
			return swapOutcome{servicesStopped: true}, fmt.Errorf("关闭当前数据库连接失败: %w", err)
		}
	}

	var rollbacks []func() error
	register := func(fn func() error) {
		rollbacks = append(rollbacks, fn)
	}

	runRollbacks := func(cause error) (swapOutcome, error) {
		var rbErrs []error
		for i := len(rollbacks) - 1; i >= 0; i-- {
			if rbErr := rollbacks[i](); rbErr != nil {
				rbErrs = append(rbErrs, rbErr)
			}
		}
		if len(rbErrs) > 0 {
			keepRollbackDir = true
			joined := errors.Join(rbErrs...)
			slog.ErrorContext(ctx, "恢复失败且回滚不完整，已保留回滚目录", "component", "backup", "rollback_dir", rollbackDir, "cause", cause, "rollback_error", joined)
			return swapOutcome{
				servicesStopped:   true,
				rolledBackCleanly: false,
				rollbackDirKept:   rollbackDir,
			}, fmt.Errorf("恢复失败（%v），且回滚原文件时发生错误（%v）；原始文件已保留在 %s", cause, joined, rollbackDir)
		}
		reopened, openErr := database.Open(context.WithoutCancel(ctx), s.dbPath)
		if openErr != nil {
			keepRollbackDir = true
			return swapOutcome{
				servicesStopped:   true,
				rolledBackCleanly: false,
				rollbackDirKept:   rollbackDir,
			}, fmt.Errorf("恢复失败（%v），回滚后重新打开原库失败（%v）", cause, openErr)
		}
		s.store = reopened
		return swapOutcome{
			servicesStopped:   true,
			rolledBackCleanly: true,
		}, cause
	}

	// 1. 替换主库文件及清理旧 WAL / SHM（旧文件移入回滚槽后立刻登记回滚）
	// 分别登记，未换出的旧 WAL/SHM 不属于回滚清理范围。
	for _, suffix := range []string{"-wal", "-shm", ""} {
		target := s.dbPath + suffix
		slot := filepath.Join(rollbackDir, "fealdhord.db"+suffix)
		incoming := ""
		if suffix == "" {
			incoming = filepath.Join(extractDir, filepath.FromSlash(DBEntryName))
			if _, err := os.Stat(incoming); err != nil {
				return runRollbacks(err)
			}
		}
		if err := swapFileSafe(target, incoming, slot, func() {
			register(func() error { return restoreFileFromRollbackSlot(target, slot) })
		}, s.swapFailHook); err != nil {
			return runRollbacks(fmt.Errorf("替换 %s 失败: %w", filepath.Base(target), err))
		}
	}

	// 2. 替换主题目录
	if s.themesDir != "" {
		rb := filepath.Join(rollbackDir, "themes")
		if err := swapDirectorySafe(s.themesDir, filepath.Join(extractDir, "themes"), rb, func() {
			register(func() error { return restoreFromRollbackSlot(s.themesDir, rb) })
		}, s.swapFailHook); err != nil {
			return runRollbacks(fmt.Errorf("替换自定义主题失败: %w", err))
		}
	}

	// 3. 替换 Skills 与可迁移配置
	if s.aiPlatformDir != "" {
		skillsTarget := filepath.Join(s.aiPlatformDir, "skills")
		skillsRB := filepath.Join(rollbackDir, "skills")
		if err := swapDirectorySafe(skillsTarget, filepath.Join(extractDir, "skills", "metadata"), skillsRB, func() {
			register(func() error { return restoreFromRollbackSlot(skillsTarget, skillsRB) })
		}, s.swapFailHook); err != nil {
			return runRollbacks(fmt.Errorf("替换 Skills 元数据失败: %w", err))
		}

		pkgsTarget := filepath.Join(s.aiPlatformDir, "skill-packages")
		pkgsRB := filepath.Join(rollbackDir, "skill-packages")
		if err := swapDirectorySafe(pkgsTarget, filepath.Join(extractDir, "skills", "packages"), pkgsRB, func() {
			register(func() error { return restoreFromRollbackSlot(pkgsTarget, pkgsRB) })
		}, s.swapFailHook); err != nil {
			return runRollbacks(fmt.Errorf("替换 Skill 资源包失败: %w", err))
		}

		filePairs := [][2]string{
			{filepath.Join(s.aiPlatformDir, "builtin-skills-state.json"), filepath.Join(extractDir, "skills", "builtin-skills-state.json")},
			{filepath.Join(s.aiPlatformDir, "tool-permissions.json"), filepath.Join(extractDir, "configs", "tool-permissions.json")},
			{filepath.Join(s.aiPlatformDir, "mcp-clients.json"), filepath.Join(extractDir, "configs", "mcp-clients.json")},
		}
		for _, pair := range filePairs {
			target, incoming := pair[0], pair[1]
			rb := filepath.Join(rollbackDir, filepath.Base(target))
			t, r := target, rb
			if err := swapFileSafe(target, incoming, rb, func() {
				register(func() error { return restoreFileFromRollbackSlot(t, r) })
			}, s.swapFailHook); err != nil {
				return runRollbacks(fmt.Errorf("替换配置文件 %s 失败: %w", filepath.Base(target), err))
			}
		}
	}

	// 4. 若备份包包含媒体缓存，替换媒体缓存目录
	if manifest.Includes.MediaCache && s.mediaCacheDir != "" {
		rb := filepath.Join(rollbackDir, "media")
		if err := swapDirectorySafe(s.mediaCacheDir, filepath.Join(extractDir, "media"), rb, func() {
			register(func() error { return restoreFromRollbackSlot(s.mediaCacheDir, rb) })
		}, s.swapFailHook); err != nil {
			return runRollbacks(fmt.Errorf("替换媒体缓存失败: %w", err))
		}
	}

	// 5. 测试钩子：允许单测模拟换入后校验失败以验证完整回退
	if s.verifyHook != nil {
		if err := s.verifyHook(); err != nil {
			return runRollbacks(fmt.Errorf("恢复后校验失败: %w", err))
		}
	}

	// 6. 重新打开数据库（执行旧版自动升迁、PRAGMA quick_check 与外键检查）并应用只读/暂停保护
	reopened, err := database.Open(ctx, s.dbPath)
	if err != nil {
		return runRollbacks(fmt.Errorf("新数据库校验失败: %w", err))
	}
	summary, err := reopened.MarkRestoredState(ctx)
	if err != nil {
		if closeErr := reopened.Close(); closeErr != nil {
			keepRollbackDir = true
			return swapOutcome{servicesStopped: true, rollbackDirKept: rollbackDir}, fmt.Errorf("无法关闭换入库，已停止回退: %w", closeErr)
		}
		return runRollbacks(fmt.Errorf("设置恢复后安全状态失败: %w", err))
	}
	s.store = reopened
	return swapOutcome{summary: summary, servicesStopped: true}, nil
}
