package database

import (
	"testing"

	"github.com/pressly/goose/v3"
)

// PrepareLegacyV21 只运行截至 v21 的迁移，避免引入新版表或索引。
func PrepareLegacyV21(t *testing.T, filename string) {
	t.Helper()
	store, err := openWithMigrations(t.Context(), filename, sqlMigrationsBefore(t, "00022"), goose.WithGoMigrations(
		goose.NewGoMigration(21, &goose.GoFunc{RunTx: repairNotificationSchema}, nil),
	))
	if err != nil {
		t.Fatal(err)
	}
	if err := store.Close(); err != nil {
		t.Fatal(err)
	}
}
