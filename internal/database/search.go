package database

import (
	"context"
	"database/sql"
	"fmt"
	"log/slog"
	"slices"
	"strings"
	"time"
	"unicode"
	"unicode/utf16"
	"unicode/utf8"
)

const articleFTSRankExpr = "bm25(5,2,2,1,1,4,2,1)"

type SearchTextRange struct {
	Start int `json:"start"`
	End   int `json:"end"`
}

type SearchSnippet struct {
	Field   string            `json:"field"`
	Text    string            `json:"text"`
	Matches []SearchTextRange `json:"matches"`
}

type searchDoc struct {
	Title          string
	Author         string
	Summary        string
	Content        string
	TranslatedText string
	FeedTitle      string
}

func (d searchDoc) translatedParts() (title, summary string) {
	if d.TranslatedText == "" {
		return "", ""
	}
	parts := strings.SplitN(d.TranslatedText, "\n", 2)
	if len(parts) == 1 {
		return strings.TrimSpace(parts[0]), ""
	}
	return strings.TrimSpace(parts[0]), strings.TrimSpace(parts[1])
}

type searchClause struct {
	Field   string // "", "title", "author", "summary", "feed"
	Raw     string
	Phrase  bool
	Negated bool
	Terms   []string
}

type parsedSearch struct {
	FTSMatch       string
	Clauses        []searchClause
	NeedsPostCheck bool
}

func isCJK(r rune) bool {
	return unicode.In(r, unicode.Han, unicode.Hiragana, unicode.Katakana, unicode.Hangul)
}

// SearchTerms 返回用于高亮的正向检索词列表（自动忽略排除词与字段前缀）。
func SearchTerms(text string) []string {
	parsed, err := parseSearchQuery(text)
	if err != nil {
		return searchSegments(text)
	}
	seen := map[string]bool{}
	out := []string{}
	add := func(term string) {
		term = strings.TrimSpace(term)
		if term == "" || seen[term] {
			return
		}
		seen[term] = true
		out = append(out, term)
	}
	for _, clause := range parsed.Clauses {
		if clause.Negated {
			continue
		}
		if clause.Phrase {
			add(strings.ToLower(clause.Raw))
		}
		for _, term := range clause.Terms {
			add(term)
		}
	}
	return out
}

func cjkSearchTerms(terms []string) []string {
	out := make([]string, 0, len(terms))
	for _, term := range terms {
		first, _ := utf8.DecodeRuneInString(term)
		if isCJK(first) {
			out = append(out, term)
		}
	}
	return out
}

func matchesSearchText(text string, terms []string) bool {
	if len(terms) == 0 {
		return true
	}
	text = strings.ToLower(text)
	return !slices.ContainsFunc(terms, func(term string) bool { return !strings.Contains(text, term) })
}

func searchSegments(text string) []string {
	var result []string
	var current []rune
	kind := false
	flush := func() {
		if len(current) > 0 {
			result = append(result, string(current))
			current = nil
		}
	}
	for _, r := range strings.ToLower(text) {
		cjk := isCJK(r)
		if !cjk && !unicode.IsLetter(r) && !unicode.IsDigit(r) {
			flush()
			continue
		}
		if len(current) > 0 && kind != cjk {
			flush()
		}
		kind = cjk
		current = append(current, r)
	}
	flush()
	return result
}

// CJKTerms 是确定性派生索引，前缀避免单字/二字/拉丁分段互相混淆。
func CJKTerms(text string) string {
	seen := map[string]bool{}
	tokens := []string{}
	add := func(token string) {
		if !seen[token] {
			seen[token] = true
			tokens = append(tokens, token)
		}
	}
	for _, segment := range searchSegments(text) {
		chars := []rune(segment)
		if !isCJK(chars[0]) {
			add("词" + segment)
			continue
		}
		for index, r := range chars {
			add("单" + string(r))
			if index > 0 {
				add("双" + string(chars[index-1:index+1]))
			}
		}
	}
	return strings.Join(tokens, " ")
}

func normalizeSearchField(prefix string) string {
	switch strings.ToLower(prefix) {
	case "title", "标题":
		return "title"
	case "author", "作者":
		return "author"
	case "summary", "摘要":
		return "summary"
	case "feed", "source", "订阅", "来源":
		return "feed"
	default:
		return ""
	}
}

func tokenizeSearchClauses(query string) []searchClause {
	runes := []rune(strings.TrimSpace(query))
	n := len(runes)
	clauses := []searchClause{}
	i := 0
	for i < n {
		for i < n && unicode.IsSpace(runes[i]) {
			i++
		}
		if i >= n {
			break
		}
		negated := false
		if runes[i] == '-' && i+1 < n && !unicode.IsSpace(runes[i+1]) {
			negated = true
			i++
		}
		field := ""
		// 检查 field:value 前缀
		colonIdx := -1
		for j := i; j < n && !unicode.IsSpace(runes[j]) && runes[j] != '"'; j++ {
			if runes[j] == ':' || runes[j] == '：' {
				colonIdx = j
				break
			}
		}
		if colonIdx > i && colonIdx+1 < n && !unicode.IsSpace(runes[colonIdx+1]) {
			if mapped := normalizeSearchField(string(runes[i:colonIdx])); mapped != "" {
				field = mapped
				i = colonIdx + 1
			}
		}
		phrase := false
		var raw string
		if i < n && runes[i] == '"' {
			end := -1
			for j := i + 1; j < n; j++ {
				if runes[j] == '"' {
					end = j
					break
				}
			}
			if end > i+1 {
				phrase = true
				raw = strings.TrimSpace(string(runes[i+1 : end]))
				i = end + 1
			} else {
				// 未闭合或空引号，按普通文本消费
				start := i
				for i < n && !unicode.IsSpace(runes[i]) {
					i++
				}
				raw = strings.Trim(string(runes[start:i]), `"`)
			}
		} else {
			start := i
			for i < n && !unicode.IsSpace(runes[i]) {
				i++
			}
			raw = string(runes[start:i])
		}
		terms := searchSegments(raw)
		if len(terms) == 0 {
			continue
		}
		clauses = append(clauses, searchClause{
			Field:   field,
			Raw:     raw,
			Phrase:  phrase,
			Negated: negated,
			Terms:   terms,
		})
	}
	return clauses
}

func ftsQuote(text string) string {
	return `"` + strings.ReplaceAll(text, `"`, `""`) + `"`
}

func ftsColumnPrefix(field string) string {
	switch field {
	case "title":
		return "{title search_translated_text} : "
	case "author":
		return "author : "
	case "summary":
		return "{summary search_translated_text} : "
	case "feed":
		return "search_feed_title : "
	default:
		return ""
	}
}

func compileClauseFTS(clause searchClause) string {
	parts := make([]string, 0, len(clause.Terms))
	colPrefix := ftsColumnPrefix(clause.Field)
	for _, segment := range clause.Terms {
		chars := []rune(segment)
		if !isCJK(chars[0]) {
			// 拉丁词长度 >= 2 且非精确短语时，启用前缀匹配（如 agent* 命中 agents/agentic）
			usePrefix := !clause.Phrase && len(chars) >= 2
			token := ftsQuote(segment)
			cjkToken := ftsQuote("词" + segment)
			if usePrefix {
				token += "*"
				cjkToken += "*"
			}
			if colPrefix != "" {
				parts = append(parts, "("+colPrefix+token+")")
			} else {
				parts = append(parts, "("+token+" OR {cjk_terms search_extra_cjk} : "+cjkToken+")")
			}
			continue
		}
		if len(chars) == 1 {
			parts = append(parts, "{cjk_terms search_extra_cjk} : "+ftsQuote("单"+segment))
			continue
		}
		for index := 1; index < len(chars); index++ {
			parts = append(parts, "{cjk_terms search_extra_cjk} : "+ftsQuote("双"+string(chars[index-1:index+1])))
		}
	}
	if len(parts) == 0 {
		return ""
	}
	if len(parts) == 1 {
		return parts[0]
	}
	return "(" + strings.Join(parts, " AND ") + ")"
}

func parseSearchQuery(query string) (parsedSearch, error) {
	if !utf8.ValidString(query) || utf8.RuneCountInString(query) > 512 {
		return parsedSearch{}, ErrInvalidInput
	}
	clauses := tokenizeSearchClauses(query)
	if len(clauses) == 0 {
		return parsedSearch{}, nil
	}
	posParts := []string{}
	needsPostCheck := false
	for _, clause := range clauses {
		if clause.Negated {
			needsPostCheck = true
			continue
		}
		if clause.Phrase || clause.Field != "" {
			needsPostCheck = true
		}
		for _, term := range clause.Terms {
			first, _ := utf8.DecodeRuneInString(term)
			if isCJK(first) {
				needsPostCheck = true
			}
		}
		if expr := compileClauseFTS(clause); expr != "" {
			posParts = append(posParts, expr)
		}
	}
	if len(posParts) == 0 {
		return parsedSearch{Clauses: clauses, NeedsPostCheck: needsPostCheck}, nil
	}
	return parsedSearch{
		FTSMatch:       strings.Join(posParts, " AND "),
		Clauses:        clauses,
		NeedsPostCheck: needsPostCheck,
	}, nil
}

func compileSearch(query string) (string, []string, error) {
	parsed, err := parseSearchQuery(query)
	if err != nil {
		return "", nil, err
	}
	return parsed.FTSMatch, SearchTerms(query), nil
}

func docFieldText(doc searchDoc, field string) string {
	trTitle, trSummary := doc.translatedParts()
	switch field {
	case "title":
		return doc.Title + "\n" + trTitle
	case "author":
		return doc.Author
	case "summary":
		return doc.Summary + "\n" + trSummary
	case "feed":
		return doc.FeedTitle
	default:
		return doc.Title + "\n" + doc.Author + "\n" + doc.Summary + "\n" + doc.Content + "\n" + doc.TranslatedText + "\n" + doc.FeedTitle
	}
}

func clauseMatchesText(text string, clause searchClause) bool {
	lower := strings.ToLower(text)
	if clause.Phrase {
		phrase := strings.ToLower(strings.TrimSpace(clause.Raw))
		if phrase != "" && strings.Contains(lower, phrase) {
			return true
		}
		return false
	}
	for _, term := range clause.Terms {
		if !strings.Contains(lower, term) {
			return false
		}
	}
	return true
}

func matchesParsedSearch(doc searchDoc, parsed parsedSearch) bool {
	if !parsed.NeedsPostCheck {
		return true
	}
	for _, clause := range parsed.Clauses {
		target := docFieldText(doc, clause.Field)
		hit := clauseMatchesText(target, clause)
		if clause.Negated {
			if hit {
				return false
			}
		} else {
			if !hit {
				return false
			}
		}
	}
	return true
}

// MatchTextRanges 计算纯文本中命中检索词的 UTF-16 区间。
func MatchTextRanges(text string, terms []string) []SearchTextRange {
	if text == "" || len(terms) == 0 {
		return []SearchTextRange{}
	}
	runes := []rune(text)
	matched := make([]bool, len(runes))
	for _, term := range terms {
		needle := []rune(strings.ToLower(term))
		if len(needle) == 0 || len(needle) > len(runes) {
			continue
		}
		for start := 0; start+len(needle) <= len(runes); start++ {
			found := true
			for index, r := range needle {
				if unicode.ToLower(runes[start+index]) != r {
					found = false
					break
				}
			}
			if found {
				for index := range needle {
					matched[start+index] = true
				}
			}
		}
	}
	result := []SearchTextRange{}
	offset := 0
	for i := 0; i < len(runes); {
		if !matched[i] {
			offset += len(utf16.Encode(runes[i : i+1]))
			i++
			continue
		}
		start := offset
		for i < len(runes) && matched[i] {
			offset += len(utf16.Encode(runes[i : i+1]))
			i++
		}
		result = append(result, SearchTextRange{Start: start, End: offset})
	}
	return result
}

func collapseWhitespace(s string) string {
	var b strings.Builder
	b.Grow(len(s))
	inSpace := false
	for _, r := range strings.TrimSpace(s) {
		if unicode.IsSpace(r) {
			if !inSpace {
				b.WriteByte(' ')
				inSpace = true
			}
			continue
		}
		inSpace = false
		b.WriteRune(r)
	}
	return b.String()
}

func extractSnippetWindow(raw string, terms []string, maxRunes int) (string, []SearchTextRange) {
	cleaned := collapseWhitespace(raw)
	if cleaned == "" {
		return "", nil
	}
	runes := []rune(cleaned)
	lowerRunes := []rune(strings.ToLower(cleaned))
	firstHit := -1
	for _, term := range terms {
		needle := []rune(strings.ToLower(term))
		if len(needle) == 0 || len(needle) > len(lowerRunes) {
			continue
		}
		for i := 0; i+len(needle) <= len(lowerRunes); i++ {
			ok := true
			for j := range needle {
				if lowerRunes[i+j] != needle[j] {
					ok = false
					break
				}
			}
			if ok {
				if firstHit == -1 || i < firstHit {
					firstHit = i
				}
				break
			}
		}
	}
	if firstHit == -1 {
		return "", nil
	}
	start := 0
	end := len(runes)
	prefixEllipsis := false
	suffixEllipsis := false
	if len(runes) > maxRunes {
		lead := maxRunes / 3
		start = firstHit - lead
		if start < 0 {
			start = 0
		}
		end = start + maxRunes
		if end > len(runes) {
			end = len(runes)
			start = max(0, end-maxRunes)
		}
		if start > 0 {
			prefixEllipsis = true
		}
		if end < len(runes) {
			suffixEllipsis = true
		}
	}
	var out strings.Builder
	if prefixEllipsis {
		out.WriteString("…")
	}
	out.WriteString(string(runes[start:end]))
	if suffixEllipsis {
		out.WriteString("…")
	}
	text := out.String()
	matches := MatchTextRanges(text, terms)
	if len(matches) == 0 {
		return "", nil
	}
	return text, matches
}

// BuildSearchSnippet 按优先级提取用于列表/命令面板展示的命中片段。
func BuildSearchSnippet(doc searchDoc, terms []string) *SearchSnippet {
	if len(terms) == 0 {
		return nil
	}
	_, trSummary := doc.translatedParts()
	candidates := []struct {
		field string
		text  string
	}{
		{field: "translated_summary", text: trSummary},
		{field: "summary", text: doc.Summary},
		{field: "content", text: doc.Content},
		{field: "author", text: doc.Author},
		{field: "feed", text: doc.FeedTitle},
	}
	for _, candidate := range candidates {
		if strings.TrimSpace(candidate.text) == "" {
			continue
		}
		window, matches := extractSnippetWindow(candidate.text, terms, 140)
		if window != "" && len(matches) > 0 {
			return &SearchSnippet{
				Field:   candidate.field,
				Text:    window,
				Matches: matches,
			}
		}
	}
	return nil
}

type SearchHit struct{ ID, Title string }
type SearchResult struct {
	Items     []SearchHit
	Truncated bool
}

func (s *Store) Search(ctx context.Context, query string, limit int) (SearchResult, error) {
	result := SearchResult{Items: []SearchHit{}}
	if limit < 1 || limit > 1000 {
		return result, ErrInvalidInput
	}
	parsed, err := parseSearchQuery(strings.TrimSpace(query))
	if err != nil {
		return result, err
	}
	if parsed.FTSMatch == "" {
		return result, nil
	}
	rows, err := s.db.QueryContext(ctx, `SELECT a.id,a.title,a.author,a.summary,a.content_text,a.search_translated_text,a.search_feed_title
FROM article_fts JOIN articles a ON a.rowid=article_fts.rowid
WHERE article_fts MATCH ? AND a.archived_at IS NULL
ORDER BY bm25(article_fts,5,2,2,1,1,4,2,1),a.sort_at DESC,a.id DESC LIMIT 1001`, parsed.FTSMatch)
	if err != nil {
		return result, fmt.Errorf("全文索引查询: %w", err)
	}
	defer rows.Close()
	candidates := 0
	for rows.Next() {
		var id string
		var doc searchDoc
		if err := rows.Scan(&id, &doc.Title, &doc.Author, &doc.Summary, &doc.Content, &doc.TranslatedText, &doc.FeedTitle); err != nil {
			return result, err
		}
		candidates++
		if candidates > 1000 {
			result.Truncated = true
			break
		}
		if !matchesParsedSearch(doc, parsed) {
			continue
		}
		if len(result.Items) < limit {
			result.Items = append(result.Items, SearchHit{ID: id, Title: doc.Title})
		} else {
			result.Truncated = true
			break
		}
	}
	return result, rows.Err()
}

func (s *Store) CheckSearchIndex(ctx context.Context) error {
	s.write.Lock()
	defer s.write.Unlock()
	_, err := s.db.ExecContext(ctx, "INSERT INTO article_fts(article_fts,rank) VALUES('integrity-check',1)")
	return err
}

func composeSearchTranslatedText(title, summary string) string {
	title = strings.TrimSpace(title)
	summary = strings.TrimSpace(summary)
	if title == "" {
		return summary
	}
	if summary == "" {
		return title
	}
	return title + "\n" + summary
}

func syncArticleSearchExtraTx(ctx context.Context, exec interface {
	QueryRowContext(context.Context, string, ...any) *sql.Row
	ExecContext(context.Context, string, ...any) (sql.Result, error)
}, articleID string) error {
	var feedTitle, translated string
	err := exec.QueryRowContext(ctx, `SELECT
		COALESCE((SELECT f.title FROM feeds f WHERE f.id=a.feed_id), ''),
		COALESCE((
			SELECT trim(t.translated_title || char(10) || t.translated_summary, char(10))
			FROM article_translations t
			WHERE t.article_id=a.id
			  AND t.source_mode='summary'
			  AND t.content_hash=a.content_hash
			  AND (t.status='completed' OR (t.status='pending' AND t.translated_title<>''))
			ORDER BY t.updated_at DESC
			LIMIT 1
		), '')
	FROM articles a WHERE a.id=?`, articleID).Scan(&feedTitle, &translated)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil
		}
		return err
	}
	extraCJK := CJKTerms(translated + "\n" + feedTitle)
	_, err = exec.ExecContext(ctx, `UPDATE articles SET search_feed_title=?, search_translated_text=?, search_extra_cjk=? WHERE id=?`,
		feedTitle, translated, extraCJK, articleID)
	return err
}

func (s *Store) syncArticleSearchExtra(ctx context.Context, articleID string) {
	if articleID == "" {
		return
	}
	s.write.Lock()
	defer s.write.Unlock()
	if err := syncArticleSearchExtraTx(ctx, s.db, articleID); err != nil {
		slog.WarnContext(ctx, "同步文章搜索扩展索引失败", "component", "database", "article_id", articleID, "error", err)
	}
}

func (s *Store) syncArticlesSearchExtra(ctx context.Context, articleIDs []string) {
	if len(articleIDs) == 0 {
		return
	}
	s.write.Lock()
	defer s.write.Unlock()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		slog.WarnContext(ctx, "批量同步文章搜索扩展索引开启事务失败", "component", "database", "count", len(articleIDs), "error", err)
		return
	}
	defer tx.Rollback()
	for _, id := range articleIDs {
		if id == "" {
			continue
		}
		if err := syncArticleSearchExtraTx(ctx, tx, id); err != nil {
			slog.WarnContext(ctx, "批量同步文章搜索扩展索引失败", "component", "database", "article_id", id, "error", err)
			return
		}
	}
	if err := tx.Commit(); err != nil {
		slog.WarnContext(ctx, "批量同步文章搜索扩展索引提交失败", "component", "database", "count", len(articleIDs), "error", err)
	}
}

func (s *Store) syncFeedArticlesSearchExtra(ctx context.Context, feedID, feedTitle string) {
	if feedID == "" {
		return
	}
	s.write.Lock()
	defer s.write.Unlock()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		slog.WarnContext(ctx, "同步订阅文章搜索索引开启事务失败", "component", "database", "feed_id", feedID, "error", err)
		return
	}
	defer tx.Rollback()
	if err := syncFeedArticlesSearchExtraTx(ctx, tx, feedID, feedTitle); err != nil {
		slog.WarnContext(ctx, "同步订阅文章搜索索引失败", "component", "database", "feed_id", feedID, "error", err)
		return
	}
	if err := tx.Commit(); err != nil {
		slog.WarnContext(ctx, "同步订阅文章搜索索引提交失败", "component", "database", "feed_id", feedID, "error", err)
	}
}

func syncFeedArticlesSearchExtraTx(ctx context.Context, tx *sql.Tx, feedID, feedTitle string) error {
	rows, err := tx.QueryContext(ctx, `SELECT id, search_translated_text FROM articles WHERE feed_id=?`, feedID)
	if err != nil {
		return err
	}
	type item struct {
		id, translated string
	}
	items := []item{}
	for rows.Next() {
		var it item
		if err := rows.Scan(&it.id, &it.translated); err != nil {
			rows.Close()
			return err
		}
		items = append(items, it)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()
	for _, it := range items {
		extraCJK := CJKTerms(it.translated + "\n" + feedTitle)
		if _, err := tx.ExecContext(ctx, `UPDATE articles SET search_feed_title=?, search_extra_cjk=? WHERE id=?`, feedTitle, extraCJK, it.id); err != nil {
			return err
		}
	}
	return nil
}

func backfillArticleSearchExtra(ctx context.Context, tx *sql.Tx) error {
	started := time.Now()
	rows, err := tx.QueryContext(ctx, `SELECT id, search_translated_text, search_feed_title FROM articles WHERE search_translated_text<>'' OR search_feed_title<>''`)
	if err != nil {
		return err
	}
	type rowItem struct {
		id, translated, feedTitle string
	}
	items := []rowItem{}
	for rows.Next() {
		var it rowItem
		if err := rows.Scan(&it.id, &it.translated, &it.feedTitle); err != nil {
			rows.Close()
			return err
		}
		items = append(items, it)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()
	stmt, err := tx.PrepareContext(ctx, `UPDATE articles SET search_extra_cjk=? WHERE id=?`)
	if err != nil {
		return err
	}
	defer stmt.Close()
	for _, it := range items {
		extra := CJKTerms(it.translated + "\n" + it.feedTitle)
		if _, err := stmt.ExecContext(ctx, extra, it.id); err != nil {
			return err
		}
	}
	if _, err := tx.ExecContext(ctx, "INSERT INTO article_fts(article_fts) VALUES('rebuild')"); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, "UPDATE search_state SET generation=generation+1 WHERE id=1"); err != nil {
		return err
	}
	slog.InfoContext(ctx, "完成文章搜索扩展索引回填", "component", "database", "updated_count", len(items), "duration_ms", time.Since(started).Milliseconds())
	return nil
}

func (s *Store) RebuildSearchIndex(ctx context.Context) error {
	s.write.Lock()
	defer s.write.Unlock()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err = tx.ExecContext(ctx, `UPDATE articles SET search_feed_title = COALESCE((SELECT f.title FROM feeds f WHERE f.id = articles.feed_id), '')`); err != nil {
		return err
	}
	if _, err = tx.ExecContext(ctx, `UPDATE articles SET search_translated_text = COALESCE((
		SELECT trim(t.translated_title || char(10) || t.translated_summary, char(10))
		FROM article_translations t
		WHERE t.article_id = articles.id
		  AND t.source_mode = 'summary'
		  AND t.content_hash = articles.content_hash
		  AND (t.status = 'completed' OR (t.status = 'pending' AND t.translated_title <> ''))
		ORDER BY t.updated_at DESC
		LIMIT 1
	), '')`); err != nil {
		return err
	}
	if err = backfillArticleSearchExtra(ctx, tx); err != nil {
		return err
	}
	return tx.Commit()
}
