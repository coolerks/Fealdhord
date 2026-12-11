package translation

import (
	"context"
	"fmt"
	"strings"
	"unicode"

	"github.com/coolerks/Fealdhord/internal/ai"
	xhtml "golang.org/x/net/html"
)

const (
	repairTextBytes = 1024
	maxRepairUnits  = 32
)

func (s *Service) repairBody(ctx context.Context, work *bodyWork, adapter ai.Model, planner batchPlanner,
	units []translationUnit, title, background bool,
) error {
	invalid := &ai.ModelError{Code: "InvalidModelOutput"}
	var failure error
	if title {
		_, missing, err := s.runBodyBatch(ctx, work, adapter, planner, nil, true, "", background, true)
		if err != nil && !canSkipFailedBatch(err) && modelErrorCode(err) != "TranslationRefused" {
			return err
		}
		failure = err
		if missing && err == nil {
			failure = invalid
		}
	}
	if len(units) > maxRepairUnits && failure == nil {
		failure = invalid
	}
	for _, unit := range units[:min(len(units), maxRepairUnits)] {
		if ctx.Err() != nil {
			return ctx.Err()
		}
		missing, _, err := s.runBodyBatch(ctx, work, adapter, planner, []translationUnit{unit}, false, "", background, true)
		if err != nil {
			failure = err
			if !canSkipFailedBatch(err) && modelErrorCode(err) != "TranslationRefused" {
				return err
			}
			continue
		}
		if len(missing) == 0 {
			continue
		}

		// Rescue markup-heavy or long paragraphs without asking the model to copy formatting markers.
		if len(unit.wireText()) > repairTextBytes || (unit.format != nil && len(unit.format.markers) > 0) {
			recovered, err := s.repairBodyText(ctx, work, adapter, planner, unit, background)
			if err != nil {
				failure = err
				if !canSkipFailedBatch(err) && modelErrorCode(err) != "TranslationRefused" {
					return err
				}
				continue
			}
			if recovered {
				continue
			}
		}
		failure = invalid
	}
	return failure
}

func (s *Service) repairBodyText(ctx context.Context, work *bodyWork, adapter ai.Model, planner batchPlanner,
	original translationUnit, background bool,
) (bool, error) {
	planner.batchBytes = min(planner.byteLimit(), repairTextBytes)
	planner.system += "\n本次只翻译段落内各文字片段，保留片段顺序和对应 ID。片段之间可能有链接、加粗或代码，由程序恢复。"
	text, err := planPlainTextRepair(original, planner.byteLimit(), func(unit translationUnit) bool {
		_, fits := planner.request([]translationUnit{unit}, false, "")
		return fits
	})
	if err != nil {
		return false, err
	}
	hint := truncateRunes(original.wireText(), 160)
	for _, batch := range planner.group(text.units, false, func(translationUnit) string { return "" }, func(translationUnit) bool { return false }) {
		missing, _, err := s.streamBodyBatch(ctx, work, adapter, planner, batch, false, hint, background, true,
			func(unit translationUnit, translated string) error {
				text.parts[text.slots[unit.ID]] = translated
				return nil
			})
		if err != nil || len(missing) != 0 {
			return false, err
		}
	}
	translated, ok := text.restore(original)
	if !ok {
		return false, nil
	}
	return true, s.persistAcceptedUnit(ctx, work, original, translated)
}

// plainTextRepair keeps the markup locally and exposes only visible text as translation units.
type plainTextRepair struct {
	parts []string
	units []translationUnit
	slots map[string]int
}

func planPlainTextRepair(original translationUnit, limit int, fits func(translationUnit) bool) (plainTextRepair, error) {
	repair := plainTextRepair{slots: make(map[string]int)}
	tokens := xhtml.NewTokenizer(strings.NewReader(original.HTML))
	for kind := tokens.Next(); kind != xhtml.ErrorToken; kind = tokens.Next() {
		raw := string(tokens.Raw())
		token := tokens.Token()
		if kind == xhtml.StartTagToken && (token.Data == "code" || token.Data == "kbd") {
			repair.parts = append(repair.parts, takeInlineAtom(tokens, raw, token.Data))
			continue
		}
		if kind != xhtml.TextToken || !strings.ContainsFunc(token.Data, unicode.IsLetter) {
			repair.parts = append(repair.parts, raw)
			continue
		}
		parentID := fmt.Sprintf("%s-t%d", original.ID, len(repair.parts))
		fragments, err := splitInline(raw, parentID, limit, fits)
		if err != nil {
			return plainTextRepair{}, err
		}
		for _, unit := range fragments {
			unit.format = encodeInline(unit.HTML)
			repair.slots[unit.ID] = len(repair.parts)
			repair.parts = append(repair.parts, "")
			repair.units = append(repair.units, unit)
		}
	}
	return repair, nil
}

func (r plainTextRepair) restore(original translationUnit) (string, bool) {
	original.format = nil
	return validateUnit(original, strings.Join(r.parts, ""))
}
