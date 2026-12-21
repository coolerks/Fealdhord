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
	if err := s.store.Backup(ctx, filepath.Join(dest, "fealdhord.db")); err != nil {
		_ = os.RemoveAll(dest)
		return "", fmt.Errorf("留底数据库快照失败: %w", err)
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
			if _, err := os.Stat(src); err == nil {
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

// swapDirectorySafe 将当前目录移入回滚槽，再移入新目录；如新目录不存在则清空目标目录。
func swapDirectorySafe(target, incoming, rollbackSlot string) error {
	if _, err := os.Stat(target); err == nil {
		if err := os.MkdirAll(filepath.Dir(rollbackSlot), 0o700); err != nil {
			return err
		}
		if err := os.Rename(target, rollbackSlot); err != nil {
			// 跨卷 fallback
			if err := copyDir(target, rollbackSlot); err != nil {
				return err
			}
			if err := os.RemoveAll(target); err != nil {
				return err
			}
		}
	}
	if incoming != "" {
		if _, err := os.Stat(incoming); err == nil {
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

func restoreFromRollbackSlot(target, rollbackSlot string) error {
	_ = os.RemoveAll(target)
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

func swapFileSafe(target, incoming, rollbackSlot string) error {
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
	}
	if incoming != "" {
		if _, err := os.Stat(incoming); err == nil {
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
	_ = os.Remove(target)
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

// applyExtractedBackup 执行原子换入 + 打开检查 + 静默保护；任一步失败立即回滚原库和原文件。
func (s *Service) applyExtractedBackup(ctx context.Context, extractDir string, manifest Manifest) (database.RestoredStateSummary, error) {
	if s.beforeSwap != nil {
		s.beforeSwap()
	}
	if s.store != nil {
		if err := s.store.Close(); err != nil {
			return database.RestoredStateSummary{}, fmt.Errorf("关闭当前数据库连接失败: %w", err)
		}
	}

	rollbackDir, err := os.MkdirTemp(s.dataDir, ".restore-rollback-*")
	if err != nil {
		return database.RestoredStateSummary{}, fmt.Errorf("创建回滚临时目录失败: %w", err)
	}
	defer func() { _ = os.RemoveAll(rollbackDir) }()

	// 记录需要回滚的操作栈（逆序执行）
	var rollbacks []func()
	runRollbacks := func() {
		for i := len(rollbacks) - 1; i >= 0; i-- {
			rollbacks[i]()
		}
		// 重新打开原库，确保应用不处于悬空无库状态
		if reopened, openErr := database.Open(ctx, s.dbPath); openErr == nil {
			s.store = reopened
		}
	}

	// 1. 替换主库文件及清理旧 WAL / SHM
	dbRollback := filepath.Join(rollbackDir, "fealdhord.db")
	walRollback := filepath.Join(rollbackDir, "fealdhord.db-wal")
	shmRollback := filepath.Join(rollbackDir, "fealdhord.db-shm")
	if err := swapFileSafe(s.dbPath, filepath.Join(extractDir, filepath.FromSlash(DBEntryName)), dbRollback); err != nil {
		runRollbacks()
		return database.RestoredStateSummary{}, fmt.Errorf("替换数据库文件失败: %w", err)
	}
	rollbacks = append(rollbacks, func() {
		_ = os.Remove(s.dbPath + "-wal")
		_ = os.Remove(s.dbPath + "-shm")
		_ = restoreFileFromRollbackSlot(s.dbPath, dbRollback)
		_ = restoreFileFromRollbackSlot(s.dbPath+"-wal", walRollback)
		_ = restoreFileFromRollbackSlot(s.dbPath+"-shm", shmRollback)
	})
	_ = swapFileSafe(s.dbPath+"-wal", "", walRollback)
	_ = swapFileSafe(s.dbPath+"-shm", "", shmRollback)

	// 2. 替换主题目录
	if s.themesDir != "" {
		rb := filepath.Join(rollbackDir, "themes")
		if err := swapDirectorySafe(s.themesDir, filepath.Join(extractDir, "themes"), rb); err != nil {
			runRollbacks()
			return database.RestoredStateSummary{}, fmt.Errorf("替换自定义主题失败: %w", err)
		}
		rollbacks = append(rollbacks, func() { _ = restoreFromRollbackSlot(s.themesDir, rb) })
	}

	// 3. 替换 Skills 与可迁移配置
	if s.aiPlatformDir != "" {
		skillsTarget := filepath.Join(s.aiPlatformDir, "skills")
		skillsRB := filepath.Join(rollbackDir, "skills")
		if err := swapDirectorySafe(skillsTarget, filepath.Join(extractDir, "skills", "metadata"), skillsRB); err != nil {
			runRollbacks()
			return database.RestoredStateSummary{}, fmt.Errorf("替换 Skills 元数据失败: %w", err)
		}
		rollbacks = append(rollbacks, func() { _ = restoreFromRollbackSlot(skillsTarget, skillsRB) })

		pkgsTarget := filepath.Join(s.aiPlatformDir, "skill-packages")
		pkgsRB := filepath.Join(rollbackDir, "skill-packages")
		if err := swapDirectorySafe(pkgsTarget, filepath.Join(extractDir, "skills", "packages"), pkgsRB); err != nil {
			runRollbacks()
			return database.RestoredStateSummary{}, fmt.Errorf("替换 Skill 资源包失败: %w", err)
		}
		rollbacks = append(rollbacks, func() { _ = restoreFromRollbackSlot(pkgsTarget, pkgsRB) })

		filePairs := [][2]string{
			{filepath.Join(s.aiPlatformDir, "builtin-skills-state.json"), filepath.Join(extractDir, "skills", "builtin-skills-state.json")},
			{filepath.Join(s.aiPlatformDir, "tool-permissions.json"), filepath.Join(extractDir, "configs", "tool-permissions.json")},
			{filepath.Join(s.aiPlatformDir, "mcp-clients.json"), filepath.Join(extractDir, "configs", "mcp-clients.json")},
		}
		for _, pair := range filePairs {
			target, incoming := pair[0], pair[1]
			rb := filepath.Join(rollbackDir, filepath.Base(target))
			if err := swapFileSafe(target, incoming, rb); err != nil {
				runRollbacks()
				return database.RestoredStateSummary{}, fmt.Errorf("替换配置文件 %s 失败: %w", filepath.Base(target), err)
			}
			t, r := target, rb
			rollbacks = append(rollbacks, func() { _ = restoreFileFromRollbackSlot(t, r) })
		}
	}

	// 4. 若备份包包含媒体缓存，替换媒体缓存目录
	if manifest.Includes.MediaCache && s.mediaCacheDir != "" {
		rb := filepath.Join(rollbackDir, "media")
		if err := swapDirectorySafe(s.mediaCacheDir, filepath.Join(extractDir, "media"), rb); err != nil {
			runRollbacks()
			return database.RestoredStateSummary{}, fmt.Errorf("替换媒体缓存失败: %w", err)
		}
		rollbacks = append(rollbacks, func() { _ = restoreFromRollbackSlot(s.mediaCacheDir, rb) })
	}

	// 5. 测试钩子：允许单测模拟换入后打开失败以验证完整回退
	if s.verifyHook != nil {
		if err := s.verifyHook(); err != nil {
			runRollbacks()
			return database.RestoredStateSummary{}, fmt.Errorf("恢复后校验失败，已回退原数据: %w", err)
		}
	}

	// 6. 重新打开数据库（执行旧版自动升迁、PRAGMA quick_check 与外键检查）并应用只读/暂停保护
	reopened, err := database.Open(ctx, s.dbPath)
	if err != nil {
		runRollbacks()
		return database.RestoredStateSummary{}, fmt.Errorf("新数据库校验失败，已回退原数据: %w", err)
	}
	summary, err := reopened.MarkRestoredState(ctx)
	if err != nil {
		_ = reopened.Close()
		runRollbacks()
		return database.RestoredStateSummary{}, fmt.Errorf("设置恢复后安全状态失败，已回退原数据: %w", err)
	}
	s.store = reopened
	return summary, nil
}
