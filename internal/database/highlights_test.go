package database

import (
	"context"
	"path/filepath"
	"strings"
	"testing"
)

func TestHighlightsCRUDAndMarkdownExport(t *testing.T) {
	ctx := context.Background()
	store, err := Open(ctx, filepath.Join(t.TempDir(), "highlights.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })

	feedID, _ := store.EnsureFeed(ctx, "https://example.com/hl.xml", "Highlight Feed")
	artID, _ := store.UpsertArticle(ctx, ArticleInput{
		FeedID: feedID, GUID: "hl-1", Title: "Annotation Guide", URL: "https://example.com/hl/1",
	})

	h1, err := store.CreateHighlight(ctx, HighlightInput{
		ArticleID: artID, TargetSide: "original", BlockID: "b0",
		Exact: "important insight", Prefix: "This is an ", Suffix: " for readers.",
		StartOffset: 11, Color: "#fde68a", Note: "Key takeaway",
	})
	if err != nil {
		t.Fatalf("CreateHighlight: %v", err)
	}
	h2, err := store.CreateHighlight(ctx, HighlightInput{
		ArticleID: artID, TargetSide: "translation", TargetLang: "zh-CN", BlockID: "b0",
		Exact: "重要洞见", Color: "#bbf7d0", Note: "译文批注",
	})
	if err != nil {
		t.Fatalf("CreateHighlight translation: %v", err)
	}

	updated, err := store.UpdateHighlight(ctx, h1.ID, "#bfdbfe", "Updated note")
	if err != nil || updated.Color != "#bfdbfe" || updated.Note != "Updated note" {
		t.Fatalf("UpdateHighlight: %+v err=%v", updated, err)
	}

	list, err := store.ListArticleHighlights(ctx, artID)
	if err != nil || len(list) != 2 {
		t.Fatalf("ListArticleHighlights: len=%d err=%v", len(list), err)
	}

	all, total, err := store.ListAllHighlights(ctx, "译文", nil, 20, 0)
	if err != nil || total != 1 || len(all) != 1 || all[0].ID != h2.ID {
		t.Fatalf("ListAllHighlights search: total=%d len=%d err=%v", total, len(all), err)
	}

	md := FormatHighlightsMarkdown(list)
	if !strings.Contains(md, "## [Annotation Guide](https://example.com/hl/1)") || !strings.Contains(md, "> important insight") || !strings.Contains(md, "Updated note") {
		t.Fatalf("unexpected markdown export:\n%s", md)
	}

	if err := store.DeleteHighlight(ctx, h1.ID); err != nil {
		t.Fatalf("DeleteHighlight: %v", err)
	}
	list, _ = store.ListArticleHighlights(ctx, artID)
	if len(list) != 1 {
		t.Fatalf("expected 1 highlight after delete, got %d", len(list))
	}
}
