package database

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/assessment"
)

// 预览、分页和入队共用候选范围。批次查询按创建时固定的明细显示执行状态。
func assessmentScope(f assessment.Filter, profile string) (string, []any, error) {
	if f.Task != "featured" && f.Task != "classification" || f.Offset < 0 || f.From < 0 || f.Until < 0 || len(f.Search) > 1024 {
		return "", nil, ErrInvalidInput
	}
	query := `WITH scope AS (SELECT a.id,a.title,a.sort_at,r.evaluated_at,r.importance,r.relevance,r.reason,CASE WHEN i.state='queued' OR (i.state='failed' AND coalesce(r.evaluated_at,0)<=i.updated) THEN i.code END AS code,
 CASE WHEN i.state IN ('running','paused','queued') OR ?<>'' THEN i.state
 WHEN i.state='failed' AND coalesce(r.evaluated_at,0)<=i.updated THEN 'failed'
 WHEN r.article_id IS NULL THEN 'missing'
 WHEN r.profile_key<>? OR r.content_hash<>a.content_hash THEN 'stale' ELSE 'done' END AS status
 FROM articles a JOIN feeds f ON f.id=a.feed_id
 LEFT JOIN article_ai_results r ON r.article_id=a.id AND r.task=?
 LEFT JOIN assessment_items i ON i.id=(SELECT j.id FROM assessment_items j WHERE j.article_id=a.id AND j.task=? AND (?='' OR j.batch=?) ORDER BY j.id DESC LIMIT 1)
 WHERE a.archived_at IS NULL AND f.archived_at IS NULL AND (?='' OR i.id IS NOT NULL) AND a.sort_at>=?`
	args := []any{f.Batch, profile, f.Task, f.Task, f.Batch, f.Batch, f.Batch, f.From}
	if len(f.IDs) > 0 {
		if len(f.IDs) > 5000 {
			return "", nil, ErrInvalidInput
		}
		for _, id := range f.IDs {
			if len(id) > 128 || id == "" {
				return "", nil, ErrInvalidInput
			}
		}
		data, err := json.Marshal(f.IDs)
		if err != nil {
			return "", nil, err
		}
		query += " AND a.id IN (SELECT value FROM json_each(?))"
		args = append(args, string(data))
	}
	if f.Until > 0 {
		query += " AND a.sort_at<?"
		args = append(args, f.Until)
	}
	if f.Feed != "" {
		query += " AND a.feed_id=?"
		args = append(args, f.Feed)
	}
	if f.Search != "" {
		query += " AND instr(lower(a.title),lower(?))>0"
		args = append(args, f.Search)
	}
	if f.Favorite {
		query += " AND EXISTS(SELECT 1 FROM favorites fav WHERE fav.article_id=a.id)"
	}
	if f.Reading != "" {
		if f.Reading != "read" && f.Reading != "unread" {
			return "", nil, ErrInvalidInput
		}
		query += " AND EXISTS(SELECT 1 FROM reading_states rs WHERE rs.article_id=a.id AND rs.is_read=1)=?"
		args = append(args, f.Reading == "read")
	}
	if f.Category == "none" {
		query += " AND NOT EXISTS(SELECT 1 FROM effective_article_categories ec WHERE ec.article_id=a.id)"
	} else if f.Category != "" {
		query += " AND EXISTS(SELECT 1 FROM effective_article_categories ec WHERE ec.article_id=a.id AND ec.category_id=?)"
		args = append(args, f.Category)
	}
	return query + ") ", args, nil
}

func (s *Store) AssessmentOverview(ctx context.Context, f assessment.Filter) (assessment.Overview, string, error) {
	out := assessment.Overview{Counts: map[string]int{}, Feeds: map[string]string{}, Items: []assessment.Item{}, Batches: []assessment.Batch{}}
	tx, err := s.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return out, "", err
	}
	defer tx.Rollback()
	p, err := loadArticleAISnapshot(ctx, s.queries.WithTx(tx), "", f.Task, true)
	switch {
	case errors.Is(err, ErrArticleAIModel):
		out.Blocked = "ConfigurationError"
	case errors.Is(err, ErrArticleAICategories):
		out.Blocked = "TooManyCategories"
	case err != nil:
		return out, "", err
	case f.Task == "featured" && p.Settings.Featured == 0 || f.Task == "classification" && p.Settings.Classification == 0:
		out.Blocked = "Disabled"
	case f.Task == "classification" && len(p.Categories) == 0:
		out.Blocked = "NoCategories"
	}
	q, args, err := assessmentScope(f, p.ProfileKey)
	if err != nil {
		return out, "", err
	}
	read := func(query string, params []any, scan func(*sql.Rows) error) error {
		rows, e := tx.QueryContext(ctx, query, params...)
		if e != nil {
			return e
		}
		defer rows.Close()
		for rows.Next() {
			if e = scan(rows); e != nil {
				return e
			}
		}
		return rows.Err()
	}
	err = read(q+"SELECT status,count(*) FROM scope GROUP BY status", args, func(rows *sql.Rows) error {
		var k string
		var n int
		if e := rows.Scan(&k, &n); e != nil {
			return e
		}
		out.Counts[k] = n
		return nil
	})
	if err != nil {
		return out, "", err
	}
	err = read(q+`SELECT id,title,status,coalesce(code,''),coalesce(evaluated_at,0),coalesce(round(60*importance+40*relevance),0),
 coalesce((SELECT group_concat(c.name,'、') FROM article_categories ac JOIN categories c ON c.id=ac.category_id JOIN effective_article_categories ec ON ec.article_id=ac.article_id AND ec.category_id=ac.category_id WHERE ac.article_id=scope.id AND ac.source='ai' AND ac.confidence>=c.ai_threshold AND ac.state='included'),''),
 CASE WHEN ?='classification' THEN coalesce((SELECT group_concat(c.name||' '||CAST(round(ac.confidence*100) AS INTEGER)||'%'||CASE WHEN ac.confidence<c.ai_threshold THEN '（未达阈值）' ELSE '' END||' '||coalesce(ac.reason,''),char(10)) FROM article_categories ac JOIN categories c ON c.id=ac.category_id WHERE ac.article_id=scope.id AND ac.source='ai'),'') ELSE coalesce(reason,'') END FROM scope WHERE (?='' OR status=?) ORDER BY status='running' DESC,evaluated_at DESC,sort_at DESC,id DESC LIMIT 30 OFFSET ?`, append(args, f.Task, f.State, f.State, f.Offset), func(rows *sql.Rows) error {
		var i assessment.Item
		var score float64
		if e := rows.Scan(&i.ID, &i.Title, &i.State, &i.Code, &i.Evaluated, &score, &i.Categories, &i.Reason); e != nil {
			return e
		}
		i.Score = int(score)
		out.Items = append(out.Items, i)
		return nil
	})
	if err != nil {
		return out, "", err
	}
	err = read("SELECT id,title FROM feeds WHERE archived_at IS NULL ORDER BY title", nil, func(rows *sql.Rows) error {
		var id, title string
		if e := rows.Scan(&id, &title); e != nil {
			return e
		}
		out.Feeds[id] = title
		return nil
	})
	if err != nil {
		return out, "", err
	}
	err = read(`SELECT batch,min(created),task,count(*),sum(state='done'),sum(state='failed'),sum(state='queued'),sum(state='paused'),sum(state='running') FROM assessment_items WHERE task=? AND batch<>'' GROUP BY batch ORDER BY max(state IN ('running','queued','paused')) DESC,min(created) DESC LIMIT 50`, []any{f.Task}, func(rows *sql.Rows) error {
		var b assessment.Batch
		if e := rows.Scan(&b.ID, &b.Created, &b.Task, &b.Total, &b.Done, &b.Failed, &b.Pending, &b.Paused, &b.Running); e != nil {
			return e
		}
		out.Batches = append(out.Batches, b)
		return nil
	})
	if err != nil {
		return out, "", err
	}
	err = tx.QueryRowContext(ctx, "SELECT count(*),coalesce(sum(estimated_tokens),0) FROM article_ai_attempts WHERE started_at>?", time.Now().Add(-time.Hour).UnixMilli()).Scan(&out.Requests, &out.Tokens)
	return out, p.ProviderID, err
}

func (s *Store) QueueAssessment(ctx context.Context, f assessment.Filter, expected int) (string, error) {
	if expected <= 0 || f.State != "" && f.State != "missing" && f.State != "stale" && f.State != "failed" && f.State != "done" && f.State != "cancelled" {
		return "", ErrInvalidInput
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()
	p, err := loadArticleAISnapshot(ctx, s.queries.WithTx(tx), "", f.Task, false)
	if err != nil {
		return "", err
	}
	if f.Task == "classification" && len(p.Categories) == 0 {
		return "", ErrInvalidInput
	}
	q, args, err := assessmentScope(f, p.ProfileKey)
	if err != nil {
		return "", err
	}
	id := rand.Text()
	now := time.Now().UnixMilli()
	res, err := tx.ExecContext(ctx, q+`INSERT OR IGNORE INTO assessment_items(batch,article_id,task,profile,state,created,updated)
 SELECT ?,id,?,?,'queued',?,? FROM scope WHERE status NOT IN ('running','queued','paused') AND (?='' OR status=?) ORDER BY sort_at DESC,id`, append(args, id, f.Task, p.ProfileKey, now, now, f.State, f.State)...)
	if err != nil {
		return "", err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return "", err
	}
	if n != int64(expected) {
		return "", ErrConflict
	}
	return id, tx.Commit()
}

func (s *Store) ControlAssessment(ctx context.Context, batch, action string) error {
	if batch == "" {
		return ErrInvalidInput
	}
	var where, to string
	switch action {
	case "pause":
		where = "state='queued'"
		to = "paused"
	case "resume":
		where = "state='paused'"
		to = "queued"
	case "cancel":
		where = "state IN ('queued','paused')"
		to = "cancelled"
	default:
		return ErrInvalidInput
	}
	_, err := s.db.ExecContext(ctx, "UPDATE assessment_items SET state=?,updated=? WHERE batch=? AND "+where, to, time.Now().UnixMilli(), batch)
	return err
}

func (s *Store) AssessmentRules(ctx context.Context) (assessment.Rules, error) {
	out := assessment.Rules{Categories: []assessment.Rule{}}
	var err error
	out.Preference, err = s.queries.ReadingPreference(ctx)
	if err != nil {
		return out, err
	}
	rows, err := s.db.QueryContext(ctx, `SELECT c.id,c.name,c.ai_threshold,coalesce(r.enabled,1),coalesce(r.inclusion,''),coalesce(r.exclusion,''),coalesce(r.strategy,'标准') FROM categories c LEFT JOIN assessment_rules r ON r.category_id=c.id ORDER BY c.name,c.id`)
	if err != nil {
		return out, err
	}
	defer rows.Close()
	for rows.Next() {
		var r assessment.Rule
		if err = rows.Scan(&r.ID, &r.Name, &r.Threshold, &r.Enabled, &r.Inclusion, &r.Exclusion, &r.Strategy); err != nil {
			return out, err
		}
		out.Categories = append(out.Categories, r)
	}
	return out, rows.Err()
}

func (s *Store) SaveAssessmentRule(ctx context.Context, r assessment.Rule) error {
	if len(r.Inclusion) > 4096 || len(r.Exclusion) > 4096 {
		return ErrInvalidInput
	}
	if r.ID == "" {
		_, err := s.db.ExecContext(ctx, "UPDATE assessment_preferences SET prompt=? WHERE id=1", strings.TrimSpace(r.Inclusion))
		return err
	}
	if r.Threshold < 0 || r.Threshold > 1 || r.Strategy != "严格" && r.Strategy != "标准" && r.Strategy != "宽松" {
		return ErrInvalidInput
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if r.Enabled && r.Strategy == "标准" && r.Inclusion == "" && r.Exclusion == "" {
		_, err = tx.ExecContext(ctx, "DELETE FROM assessment_rules WHERE category_id=?", r.ID)
	} else {
		_, err = tx.ExecContext(ctx, `INSERT INTO assessment_rules VALUES(?,?,?,?,?) ON CONFLICT(category_id) DO UPDATE SET enabled=excluded.enabled,inclusion=excluded.inclusion,exclusion=excluded.exclusion,strategy=excluded.strategy`, r.ID, r.Enabled, r.Inclusion, r.Exclusion, r.Strategy)
	}
	if err != nil {
		return err
	}
	if _, err = tx.ExecContext(ctx, "UPDATE categories SET ai_threshold=? WHERE id=?", r.Threshold, r.ID); err != nil {
		return err
	}
	if err = s.queries.WithTx(tx).IncrementSearchGeneration(ctx); err != nil {
		return err
	}
	return tx.Commit()
}

func (s *Store) RecoverAssessments(ctx context.Context) error {
	_, err := s.db.ExecContext(ctx, `UPDATE assessment_items SET state=CASE WHEN batch='' THEN 'cancelled' ELSE 'queued' END WHERE state='running'`)
	return err
}

func (s *Store) ClaimAssessment(ctx context.Context, w ArticleAIWork, task string) (int64, error) {
	now := time.Now().UnixMilli()
	if w.ItemID != 0 {
		res, err := s.db.ExecContext(ctx, "UPDATE assessment_items SET state='running',updated=?,code='' WHERE id=? AND state='queued'", now, w.ItemID)
		if err != nil {
			return 0, err
		}
		n, err := res.RowsAffected()
		if n == 0 {
			return 0, ErrConflict
		}
		return w.ItemID, err
	}
	res, err := s.db.ExecContext(ctx, `INSERT OR IGNORE INTO assessment_items(batch,article_id,task,profile,state,created,updated) VALUES('',?,?,?,'running',?,?)`, w.ArticleID, task, w.Profile, now, now)
	if err != nil {
		return 0, err
	}
	n, err := res.RowsAffected()
	if err != nil || n == 0 {
		return 0, ErrConflict
	}
	return res.LastInsertId()
}

func (s *Store) FinishAssessment(ctx context.Context, id int64, state, code string) error {
	_, err := s.db.ExecContext(ctx, "UPDATE assessment_items SET state=?,code=?,updated=? WHERE id=? AND state='running'", state, code, time.Now().UnixMilli(), id)
	return err
}
