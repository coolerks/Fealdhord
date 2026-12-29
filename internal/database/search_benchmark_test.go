package database

import (
	"database/sql"
	"fmt"
	"path/filepath"
	"slices"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

// 用 -benchtime=30x 复测验收样本。建库和每个词的首次查询不计入热查询耗时。
func BenchmarkSearch100K(b *testing.B) {
	ctx := b.Context()
	s, err := Open(ctx, filepath.Join(b.TempDir(), "library.db"))
	if err != nil {
		b.Fatal(err)
	}
	defer s.Close()
	feed, err := s.EnsureFeed(ctx, "https://fixture.test/rss", "测试订阅")
	if err != nil {
		b.Fatal(err)
	}
	for batch := range 100 {
		err = s.withWriteTx(ctx, func(q *sqlc.Queries, tx *sql.Tx) error {
			for j := range 1000 {
				i := batch*1000 + j
				body := "普通文章 daily report"
				if i%100 == 0 {
					body += " 折栈 astronomy"
				}
				id, _, err := upsertArticle(ctx, q, ArticleInput{FeedID: feed, GUID: fmt.Sprint(i), Title: fmt.Sprintf("标题 %06d", i), Text: body, FetchedAt: int64(i + 1)})
				if err != nil {
					return err
				}
				if err = syncArticleSearchExtraTx(ctx, tx, id); err != nil {
					return err
				}
			}
			return nil
		})
		if err != nil {
			b.Fatal(err)
		}
	}
	for _, term := range []string{"astronomy", "折栈", "栈", "普通文章", "普", "daily", "missingword"} {
		b.Run(term, func(b *testing.B) {
			want := 50
			if term == "missingword" {
				want = 0
			}
			run := func() time.Duration {
				start := time.Now()
				page, err := s.QueryArticles(ctx, ArticleQuery{Search: term})
				elapsed := time.Since(start)
				if err != nil || len(page.Items) != want {
					b.Fatalf("首页结果 %d，期望 %d，错误 %v", len(page.Items), want, err)
				}
				return elapsed
			}
			first := run()
			var samples []time.Duration
			for b.Loop() {
				samples = append(samples, run())
			}
			slices.Sort(samples)
			b.ReportMetric(float64(first)/float64(time.Millisecond), "ms/first")
			b.ReportMetric(float64(samples[(len(samples)*95-1)/100])/float64(time.Millisecond), "ms/p95")
		})
	}
}
