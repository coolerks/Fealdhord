// Package database 管理数据库连接、版本化迁移和参数化查询。
package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"net/url"
	"os"
	"path/filepath"
	"sync"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/coolerks/Fealdhord/migrations"
	"github.com/gofrs/flock"
	"github.com/pressly/goose/v3"
	_ "modernc.org/sqlite"
)

type PreferenceRecord struct {
	JSON          string
	SchemaVersion int64
	Revision      int64
}

type Store struct {
	path         string
	searchRanks  searchRankCache
	cursorOnce   sync.Once
	cursorSecret string
	db           *sql.DB
	queries      *sqlc.Queries
	lock         *flock.Flock
	write        sync.Mutex
}

var ErrDatabaseInUse = errors.New("数据库正在被另一个实例使用")

var (
	ErrUpgradeBackup = errors.New("升级前备份失败")
	ErrMigration     = errors.New("迁移数据库失败")
	ErrIntegrity     = errors.New("数据库检查失败")
	ErrNewerSchema   = errors.New("数据库版本过高")
)

// OpenStartup 在创建服务前同步完成一致快照、迁移与校验。耗时随库大小增长，
// 不套用请求超时。SQLite 锁等待仍受 busy_timeout 约束。
func OpenStartup(filename string) (*Store, error) {
	return Open(context.Background(), filename)
}

func Open(ctx context.Context, filename string) (*Store, error) {
	return openWithMigrations(ctx, filename, migrations.Files, goose.WithGoMigrations(
		goose.NewGoMigration(21, &goose.GoFunc{RunTx: repairNotificationSchema}, nil),
		goose.NewGoMigration(22, &goose.GoFunc{RunTx: repairAISchema}, nil),
		goose.NewGoMigration(47, &goose.GoFunc{RunTx: migrateArticleAIProfiles}, nil),
		goose.NewGoMigration(57, &goose.GoFunc{RunTx: backfillArticleSearchExtra}, nil),
	))
}

func openWithMigrations(ctx context.Context, filename string, files fs.FS, options ...goose.ProviderOption) (_ *Store, err error) {
	if err := os.MkdirAll(filepath.Dir(filename), 0o700); err != nil {
		return nil, fmt.Errorf("创建数据目录: %w", err)
	}
	path, err := filepath.Abs(filename)
	if err != nil {
		return nil, fmt.Errorf("定位数据库: %w", err)
	}
	info, statErr := os.Stat(path)
	existed := statErr == nil && info.Size() > 0
	if statErr != nil && !errors.Is(statErr, os.ErrNotExist) {
		return nil, statErr
	}
	lock := flock.New(path + ".lock")
	locked, lockErr := lock.TryLock()
	if lockErr != nil || !locked {
		_ = lock.Close()
		if lockErr != nil {
			return nil, lockErr
		}
		return nil, ErrDatabaseInUse
	}
	defer func() {
		if err != nil {
			err = errors.Join(err, lock.Close())
		}
	}()
	query := url.Values{"_pragma": {"foreign_keys(1)", "busy_timeout(5000)", "journal_mode(WAL)"}}
	dsn := formatSQLiteFileDSN(path, query.Encode())
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("打开数据库: %w", err)
	}
	defer func() {
		if err != nil {
			err = errors.Join(err, db.Close())
		}
	}()
	db.SetMaxOpenConns(1)
	provider, err := goose.NewProvider(goose.DialectSQLite3, db, files, options...)
	if err != nil {
		return nil, fmt.Errorf("初始化迁移: %w", err)
	}
	current, target, err := provider.GetVersions(ctx)
	if err != nil {
		return nil, fmt.Errorf("读取数据库版本: %w", err)
	}
	if current > target {
		return nil, fmt.Errorf("%w: %d > %d", ErrNewerSchema, current, target)
	}
	pending, err := provider.HasPending(ctx)
	if err != nil {
		return nil, err
	}
	if existed && pending {
		started := time.Now()
		slog.InfoContext(ctx, "开始升级前备份", "component", "database", "from", current, "to", target, "size_bytes", info.Size())
		backupDir := filename + ".backups"
		if err := os.MkdirAll(backupDir, 0o700); err != nil {
			return nil, fmt.Errorf("%w: %w", ErrUpgradeBackup, err)
		}
		backup := filepath.Join(backupDir, fmt.Sprintf("before-v%d-%s.db", current, time.Now().UTC().Format("20060102T150405.000000000")))
		if err := snapshot(ctx, db, backup); err != nil {
			return nil, fmt.Errorf("%w: %w", ErrUpgradeBackup, err)
		}
		slog.InfoContext(ctx, "升级前备份完成", "component", "database", "duration_ms", time.Since(started).Milliseconds())
	}
	started := time.Now()
	if _, err := provider.Up(ctx); err != nil {
		return nil, fmt.Errorf("%w: %w", ErrMigration, err)
	}
	if pending {
		slog.InfoContext(ctx, "数据库迁移完成", "component", "database", "to", target, "duration_ms", time.Since(started).Milliseconds())
	}
	if err := checkDatabase(ctx, db); err != nil {
		return nil, fmt.Errorf("%w: %w", ErrIntegrity, err)
	}
	return &Store{path: filename, db: db, queries: sqlc.New(db), lock: lock}, nil
}

func (s *Store) Close() error { return errors.Join(s.db.Close(), s.lock.Close()) }

func (s *Store) LoadPreferences(ctx context.Context) (PreferenceRecord, error) {
	row, err := s.queries.GetPreferences(ctx)
	return PreferenceRecord{JSON: row.ValueJson, SchemaVersion: row.SchemaVersion, Revision: row.Revision}, err
}

func (s *Store) SavePreferences(ctx context.Context, value string, revision, updatedAt int64) (bool, error) {
	rows, err := s.queries.UpdatePreferences(ctx, sqlc.UpdatePreferencesParams{
		ValueJson: value, UpdatedAt: updatedAt, Revision: revision,
	})
	return rows == 1, err
}

// LoadAppSetting 按 key 读取 app_settings 中的 JSON 值；不存在时返回空字符串和 nil。
func (s *Store) LoadAppSetting(ctx context.Context, key string) (string, error) {
	var value string
	err := s.db.QueryRowContext(ctx, `SELECT value_json FROM app_settings WHERE key = ?`, key).Scan(&value)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	return value, err
}

// SaveAppSetting 按 key 原子写入或更新 app_settings 中的 JSON 值。
func (s *Store) SaveAppSetting(ctx context.Context, key, valueJSON string, updatedAt int64) error {
	s.write.Lock()
	defer s.write.Unlock()
	_, err := s.db.ExecContext(ctx, `
		INSERT INTO app_settings (key, value_json, schema_version, revision, updated_at)
		VALUES (?, ?, 1, 1, ?)
		ON CONFLICT(key) DO UPDATE SET
			value_json = excluded.value_json,
			revision = app_settings.revision + 1,
			updated_at = excluded.updated_at
	`, key, valueJSON, updatedAt)
	return err
}

// CurrentSchemaVersion 返回当前打开数据库的 goose schema 版本号。
func (s *Store) CurrentSchemaVersion(ctx context.Context) (int64, error) {
	var version int64
	err := s.db.QueryRowContext(ctx, `SELECT COALESCE(MAX(version_id), 0) FROM goose_db_version WHERE is_applied = 1`).Scan(&version)
	return version, err
}

// TargetSchemaVersion 返回当前应用内置迁移支持的最大数据库版本号。
func TargetSchemaVersion(ctx context.Context) (int64, error) {
	db, err := sql.Open("sqlite", ":memory:")
	if err != nil {
		return 0, err
	}
	defer db.Close()
	provider, err := goose.NewProvider(goose.DialectSQLite3, db, migrations.Files, goose.WithGoMigrations(
		goose.NewGoMigration(21, &goose.GoFunc{RunTx: repairNotificationSchema}, nil),
		goose.NewGoMigration(22, &goose.GoFunc{RunTx: repairAISchema}, nil),
		goose.NewGoMigration(47, &goose.GoFunc{RunTx: migrateArticleAIProfiles}, nil),
		goose.NewGoMigration(57, &goose.GoFunc{RunTx: backfillArticleSearchExtra}, nil),
	))
	if err != nil {
		return 0, err
	}
	_, target, err := provider.GetVersions(ctx)
	return target, err
}
