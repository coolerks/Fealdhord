package database

import (
	"context"
	"crypto/rand"
	"database/sql"
	"errors"
	"time"
)

const (
	SystemKindReadLater = "read_later"
	readLaterTitle      = "稍后读"
	readLaterURL        = "https://read-later.fealdhord.local/"
)

// EnsureReadLaterFeed 确保系统订阅「稍后读」存在并返回其 ID。
func (s *Store) EnsureReadLaterFeed(ctx context.Context) (string, error) {
	var existingID string
	err := s.db.QueryRowContext(ctx, `SELECT id FROM feeds WHERE system_kind=? LIMIT 1`, SystemKindReadLater).Scan(&existingID)
	if err == nil && existingID != "" {
		return existingID, nil
	}
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return "", err
	}

	s.write.Lock()
	defer s.write.Unlock()

	err = s.db.QueryRowContext(ctx, `SELECT id FROM feeds WHERE system_kind=? LIMIT 1`, SystemKindReadLater).Scan(&existingID)
	if err == nil && existingID != "" {
		return existingID, nil
	}
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return "", err
	}

	id := rand.Text()
	now := time.Now().UTC().UnixMilli()
	_, err = s.db.ExecContext(ctx, `
		INSERT INTO feeds(id, title, url, normalized_url, system_kind, icon_url, created_at, updated_at)
		VALUES(?, ?, ?, ?, ?, 'icon:bookmark|#d97706', ?, ?)
	`, id, readLaterTitle, readLaterURL, readLaterURL, SystemKindReadLater, now, now)
	if err != nil {
		return "", err
	}
	return id, nil
}
