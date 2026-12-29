package database

import (
	"context"
	"crypto/rand"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"
)

type HighlightRow struct {
	ID             string
	ArticleID      string
	ArticleTitle   string
	ArticleURL     string
	FeedTitle      string
	ContentVersion string
	TargetSide     string
	TargetLang     string
	BlockID        string
	Exact          string
	Prefix         string
	Suffix         string
	StartOffset    int64
	Color          string
	Note           string
	Orphaned       bool
	CreatedAt      int64
	UpdatedAt      int64
}

type HighlightInput struct {
	ArticleID      string
	ContentVersion string
	TargetSide     string
	TargetLang     string
	BlockID        string
	Exact          string
	Prefix         string
	Suffix         string
	StartOffset    int64
	Color          string
	Note           string
}

func (s *Store) CreateHighlight(ctx context.Context, input HighlightInput) (HighlightRow, error) {
	input.ArticleID = strings.TrimSpace(input.ArticleID)
	input.Exact = strings.TrimSpace(input.Exact)
	if input.ArticleID == "" || input.Exact == "" || len(input.Exact) > 8192 || len(input.Note) > 16384 {
		return HighlightRow{}, ErrInvalidInput
	}
	if input.TargetSide == "" {
		input.TargetSide = "original"
	}
	if input.TargetSide != "original" && input.TargetSide != "translation" {
		return HighlightRow{}, ErrInvalidInput
	}
	if input.Color == "" {
		input.Color = "#fde68a"
	}
	if len(input.Color) > 32 {
		return HighlightRow{}, ErrInvalidInput
	}
	if len(input.Prefix) > 256 {
		input.Prefix = input.Prefix[len(input.Prefix)-256:]
	}
	if len(input.Suffix) > 256 {
		input.Suffix = input.Suffix[:256]
	}
	if input.StartOffset < 0 {
		input.StartOffset = 0
	}

	s.write.Lock()
	defer s.write.Unlock()

	var articleTitle, articleURL, feedTitle string
	var archivedAt sql.NullInt64
	err := s.db.QueryRowContext(ctx, `
		SELECT a.title, a.url, f.title, a.archived_at
		FROM articles a JOIN feeds f ON f.id = a.feed_id
		WHERE a.id = ?
	`, input.ArticleID).Scan(&articleTitle, &articleURL, &feedTitle, &archivedAt)
	if errors.Is(err, sql.ErrNoRows) || archivedAt.Valid {
		return HighlightRow{}, ErrNotFound
	}
	if err != nil {
		return HighlightRow{}, err
	}

	now := time.Now().UTC().UnixMilli()
	id := rand.Text()
	_, err = s.db.ExecContext(ctx, `
		INSERT INTO article_highlights(
			id, article_id, content_version, target_side, target_lang, block_id,
			exact, prefix, suffix, start_offset, color, note, orphaned, created_at, updated_at
		) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,0,?,?)
	`, id, input.ArticleID, input.ContentVersion, input.TargetSide, input.TargetLang, input.BlockID,
		input.Exact, input.Prefix, input.Suffix, input.StartOffset, input.Color, input.Note, now, now)
	if err != nil {
		return HighlightRow{}, err
	}
	return HighlightRow{
		ID:             id,
		ArticleID:      input.ArticleID,
		ArticleTitle:   articleTitle,
		ArticleURL:     articleURL,
		FeedTitle:      feedTitle,
		ContentVersion: input.ContentVersion,
		TargetSide:     input.TargetSide,
		TargetLang:     input.TargetLang,
		BlockID:        input.BlockID,
		Exact:          input.Exact,
		Prefix:         input.Prefix,
		Suffix:         input.Suffix,
		StartOffset:    input.StartOffset,
		Color:          input.Color,
		Note:           input.Note,
		Orphaned:       false,
		CreatedAt:      now,
		UpdatedAt:      now,
	}, nil
}

func (s *Store) UpdateHighlight(ctx context.Context, id, color, note string) (HighlightRow, error) {
	id = strings.TrimSpace(id)
	if id == "" || len(note) > 16384 || len(color) > 32 {
		return HighlightRow{}, ErrInvalidInput
	}
	s.write.Lock()
	defer s.write.Unlock()

	now := time.Now().UTC().UnixMilli()
	var res sql.Result
	var err error
	if color != "" {
		res, err = s.db.ExecContext(ctx, `UPDATE article_highlights SET color=?, note=?, updated_at=? WHERE id=?`, color, note, now, id)
	} else {
		res, err = s.db.ExecContext(ctx, `UPDATE article_highlights SET note=?, updated_at=? WHERE id=?`, note, now, id)
	}
	if err != nil {
		return HighlightRow{}, err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return HighlightRow{}, err
	}
	if affected == 0 {
		return HighlightRow{}, ErrNotFound
	}
	return s.getHighlightLocked(ctx, id)
}

func (s *Store) getHighlightLocked(ctx context.Context, id string) (HighlightRow, error) {
	var row HighlightRow
	var orphaned int64
	err := s.db.QueryRowContext(ctx, `
		SELECT h.id, h.article_id, a.title, a.url, f.title, h.content_version, h.target_side,
			h.target_lang, h.block_id, h.exact, h.prefix, h.suffix, h.start_offset,
			h.color, h.note, h.orphaned, h.created_at, h.updated_at
		FROM article_highlights h
		JOIN articles a ON a.id = h.article_id
		JOIN feeds f ON f.id = a.feed_id
		WHERE h.id = ?
	`, id).Scan(
		&row.ID, &row.ArticleID, &row.ArticleTitle, &row.ArticleURL, &row.FeedTitle,
		&row.ContentVersion, &row.TargetSide, &row.TargetLang, &row.BlockID,
		&row.Exact, &row.Prefix, &row.Suffix, &row.StartOffset,
		&row.Color, &row.Note, &orphaned, &row.CreatedAt, &row.UpdatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return HighlightRow{}, ErrNotFound
	}
	row.Orphaned = orphaned != 0
	return row, err
}

func (s *Store) DeleteHighlight(ctx context.Context, id string) error {
	id = strings.TrimSpace(id)
	if id == "" {
		return ErrInvalidInput
	}
	s.write.Lock()
	defer s.write.Unlock()
	res, err := s.db.ExecContext(ctx, `DELETE FROM article_highlights WHERE id=?`, id)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err == nil && n == 0 {
		return ErrNotFound
	}
	return err
}

func (s *Store) MarkHighlightOrphaned(ctx context.Context, id string, orphaned bool) error {
	id = strings.TrimSpace(id)
	if id == "" {
		return ErrInvalidInput
	}
	s.write.Lock()
	defer s.write.Unlock()
	val := 0
	if orphaned {
		val = 1
	}
	_, err := s.db.ExecContext(ctx, `UPDATE article_highlights SET orphaned=?, updated_at=? WHERE id=?`, val, time.Now().UTC().UnixMilli(), id)
	return err
}

const highlightColumns = `
		SELECT h.id, h.article_id, a.title, a.url, f.title, h.content_version, h.target_side,
			h.target_lang, h.block_id, h.exact, h.prefix, h.suffix, h.start_offset,
			h.color, h.note, h.orphaned, h.created_at, h.updated_at
		FROM article_highlights h `

const highlightProjection = highlightColumns + `JOIN articles a ON a.id = h.article_id
		JOIN feeds f ON f.id = a.feed_id `

func (s *Store) queryHighlights(ctx context.Context, suffix string, args ...any) ([]HighlightRow, error) {
	rows, err := s.db.QueryContext(ctx, highlightProjection+suffix, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanHighlightRows(rows)
}

func (s *Store) ListArticleHighlights(ctx context.Context, articleID string) ([]HighlightRow, error) {
	articleID = strings.TrimSpace(articleID)
	if articleID == "" {
		return nil, ErrInvalidInput
	}
	return s.queryHighlights(ctx, `WHERE h.article_id = ? AND a.archived_at IS NULL
		ORDER BY h.start_offset ASC, h.created_at ASC`, articleID)
}

func (s *Store) ListHighlightsForExport(ctx context.Context) ([]HighlightRow, error) {
	return s.queryHighlights(ctx, `WHERE a.archived_at IS NULL ORDER BY h.updated_at DESC, h.id DESC`)
}

func (s *Store) ListAllHighlights(ctx context.Context, search string, sinceMillis *int64, limit, offset int) ([]HighlightRow, int64, error) {
	if limit <= 0 {
		limit = 100
	}
	if limit > 500 {
		limit = 500
	}
	if offset < 0 {
		offset = 0
	}
	conditions := []string{"a.archived_at IS NULL"}
	args := []any{}
	if search = strings.TrimSpace(search); search != "" {
		like := "%" + search + "%"
		conditions = append(conditions, "(h.exact LIKE ? OR h.note LIKE ? OR a.title LIKE ? OR f.title LIKE ?)")
		args = append(args, like, like, like, like)
	}
	if sinceMillis != nil && *sinceMillis > 0 {
		conditions = append(conditions, "h.created_at >= ?")
		args = append(args, *sinceMillis)
	}
	where := strings.Join(conditions, " AND ")

	var total int64
	if err := s.db.QueryRowContext(ctx, `
		SELECT COUNT(*) FROM article_highlights h
		JOIN articles a ON a.id = h.article_id
		JOIN feeds f ON f.id = a.feed_id
		WHERE `+where, args...).Scan(&total); err != nil {
		return nil, 0, err
	}

	queryArgs := append(append([]any{}, args...), limit, offset)
	items, err := s.queryHighlights(ctx, `WHERE `+where+`
		ORDER BY h.updated_at DESC, h.id DESC
		LIMIT ? OFFSET ?
	`, queryArgs...)
	return items, total, err
}

func scanHighlightRows(rows *sql.Rows) ([]HighlightRow, error) {
	items := []HighlightRow{}
	for rows.Next() {
		var row HighlightRow
		var orphaned int64
		if err := rows.Scan(
			&row.ID, &row.ArticleID, &row.ArticleTitle, &row.ArticleURL, &row.FeedTitle,
			&row.ContentVersion, &row.TargetSide, &row.TargetLang, &row.BlockID,
			&row.Exact, &row.Prefix, &row.Suffix, &row.StartOffset,
			&row.Color, &row.Note, &orphaned, &row.CreatedAt, &row.UpdatedAt,
		); err != nil {
			return nil, err
		}
		row.Orphaned = orphaned != 0
		items = append(items, row)
	}
	return items, rows.Err()
}

// FormatHighlightsMarkdown 将一组高亮格式化为适合 Obsidian/Logseq 的 Markdown。
func FormatHighlightsMarkdown(rows []HighlightRow) string {
	if len(rows) == 0 {
		return ""
	}
	type group struct {
		title string
		url   string
		feed  string
		items []HighlightRow
	}
	order := []string{}
	groups := map[string]*group{}
	for _, r := range rows {
		g, ok := groups[r.ArticleID]
		if !ok {
			g = &group{title: r.ArticleTitle, url: r.ArticleURL, feed: r.FeedTitle}
			groups[r.ArticleID] = g
			order = append(order, r.ArticleID)
		}
		g.items = append(g.items, r)
	}
	var sb strings.Builder
	for idx, artID := range order {
		g := groups[artID]
		if idx > 0 {
			sb.WriteString("\n---\n\n")
		}
		title := g.title
		if title == "" {
			title = "无标题文章"
		}
		if g.url != "" {
			fmt.Fprintf(&sb, "## [%s](%s)\n\n", title, g.url)
		} else {
			fmt.Fprintf(&sb, "## %s\n\n", title)
		}
		if g.feed != "" {
			fmt.Fprintf(&sb, "- 来源：%s\n\n", g.feed)
		}
		for _, item := range g.items {
			lines := strings.Split(strings.TrimSpace(item.Exact), "\n")
			for _, line := range lines {
				fmt.Fprintf(&sb, "> %s\n", line)
			}
			sb.WriteString("\n")
			if strings.TrimSpace(item.Note) != "" {
				fmt.Fprintf(&sb, "%s\n\n", strings.TrimSpace(item.Note))
			}
		}
	}
	return sb.String()
}
