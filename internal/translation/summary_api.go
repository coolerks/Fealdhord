package translation

import (
	"context"
	"database/sql"
	"strings"
	"time"
	"unicode"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

func incompleteSummary(row sqlc.ArticleTranslation, title, summary string) bool {
	return row.SourceMode == "summary" && row.Status == "completed" &&
		(missingTranslation(title, row.TranslatedTitle) || missingTranslation(summary, row.TranslatedSummary))
}

func missingTranslation(source, translated string) bool {
	return strings.TrimSpace(source) != "" && strings.TrimSpace(translated) == ""
}

func (s *Service) translateSummaryWithAPI(
	ctx context.Context,
	article database.ArticleTranslationInput,
	req TranslateRequest,
	detectedLang string,
	engineID EngineID,
) (Record, error) {
	engine, err := s.resolveEngine(ctx, engineID, nil)
	if err != nil {
		return Record{}, err
	}
	if !engine.SupportsLanguagePair(detectedLang, req.TargetLang) {
		return Record{}, &ai.ModelError{Code: "UnsupportedLanguage"}
	}

	title := truncateRunes(strings.TrimSpace(article.Title), 512)
	summary := truncateRunes(strings.TrimSpace(article.Summary), 1500)
	translated, lang, err := s.translateMTTexts(ctx, engine, []string{title, summary}, req.TargetLang, req.Background)
	if err != nil {
		return Record{}, err
	}
	if lang == "" {
		lang = detectedLang
	}
	outTitle, outSummary := translated[0], translated[1]

	rec := Record{
		ArticleID:         article.ID,
		TargetLang:        req.TargetLang,
		SourceMode:        "summary",
		ContentHash:       article.ContentHash,
		DetectedLang:      lang,
		Status:            "completed",
		TranslatedTitle:   outTitle,
		TranslatedSummary: outSummary,
		Blocks:            []BlockTranslation{},
		ModelID:           "mt:" + string(engineID),
		UpdatedAt:         time.Now().UTC().UnixMilli(),
	}
	if !req.Force && lang != "" && strings.EqualFold(normalizeDetectedLang(lang), req.TargetLang) {
		rec.Status = "skipped_same_lang"
		rec.TranslatedTitle = ""
		rec.TranslatedSummary = ""
	}
	if err := s.saveRecord(ctx, rec, sql.NullInt64{}, sql.NullInt64{}); err != nil {
		return Record{}, &ai.ModelError{Code: "StorageError"}
	}
	s.notify(rec)
	if s.onChanged != nil {
		s.onChanged()
	}
	return rec, nil
}

// splitSummaryText keeps graphemes intact and prefers word or clause boundaries.
func splitSummaryText(text string, fits func(string) bool) ([]string, error) {
	var parts []string
	for text != "" {
		if fits(text) {
			return append(parts, text), nil
		}
		n := fittedTextBoundary(text, len(text), fits)
		if n == 0 {
			return nil, errTranslationBudget
		}
		parts = append(parts, text[:n])
		text = text[n:]
	}
	return parts, nil
}

func appendSummaryPart(dst *strings.Builder, source, translated string) {
	dst.WriteString(source[:len(source)-len(strings.TrimLeftFunc(source, unicode.IsSpace))])
	dst.WriteString(strings.TrimSpace(translated))
	dst.WriteString(source[len(strings.TrimRightFunc(source, unicode.IsSpace)):])
}

func (s *Service) translateMTTexts(ctx context.Context, engine Engine, fields []string, target string, background bool) ([]string, string, error) {
	caps := engine.Capabilities()
	var units []mtUnit
	var owners []int
	for i, field := range fields {
		parts, err := splitSummaryText(field, func(text string) bool { return mtUnitFits(text, caps) })
		if err != nil {
			return nil, "", err
		}
		for _, part := range parts {
			if strings.TrimSpace(part) == "" {
				continue
			}
			units = append(units, mtUnit{encoded: part})
			owners = append(owners, i)
		}
	}
	values := make([]strings.Builder, len(fields))
	lang, offset := "", 0
	for _, batch := range groupMTBatches(units, caps) {
		texts := make([]string, len(batch))
		for i, unit := range batch {
			texts[i] = unit.encoded
		}
		res, err := s.callEngineWithLimit(ctx, engine, BatchRequest{Texts: texts, TargetLang: target}, background)
		if err != nil {
			return nil, "", err
		}
		var rateLimit error
		for _, failure := range res.FailedIndices {
			rateLimit = keepMTRateLimit(rateLimit, failure)
		}
		if rateLimit != nil {
			return nil, "", rateLimit
		}
		if len(units) == 1 {
			lang = strings.TrimSpace(res.DetectedLang)
		}
		for i, source := range texts {
			if failure := res.FailedIndices[i]; failure != nil {
				return nil, "", failure
			}
			if i >= len(res.Translations) || strings.TrimSpace(res.Translations[i]) == "" {
				return nil, "", &ai.ModelError{Code: "InvalidModelOutput"}
			}
			appendSummaryPart(&values[owners[offset+i]], source, res.Translations[i])
		}
		if len(res.Translations) != len(texts) {
			return nil, "", &ai.ModelError{Code: "InvalidModelOutput"}
		}
		offset += len(batch)
	}
	out := make([]string, len(fields))
	for i := range values {
		out[i] = strings.TrimSpace(values[i].String())
	}
	return out, lang, nil
}

func normalizeDetectedLang(code string) string {
	c := strings.ToLower(strings.TrimSpace(code))
	switch c {
	case "zh", "zh-cn", "zh-hans", "zh-chs":
		return "zh-CN"
	case "zh-tw", "zh-hant", "zh-cht", "cht":
		return "zh-TW"
	case "jp":
		return "ja"
	case "kor":
		return "ko"
	case "fra":
		return "fr"
	case "spa":
		return "es"
	default:
		return code
	}
}
