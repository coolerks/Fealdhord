package chat

import (
	"testing"

	"github.com/coolerks/Fealdhord/internal/agentrun"
	"github.com/coolerks/Fealdhord/internal/ai"
)

func TestFilterNonInteractiveTools(t *testing.T) {
	input := []agentrun.ReadTool{
		{Definition: ai.ToolDefinition{Name: "AskUserQuestion"}, RequiresInteraction: true},
		{Definition: ai.ToolDefinition{Name: "ConfirmPlan"}, RequiresInteraction: true},
		{Definition: ai.ToolDefinition{Name: "opml_export"}, RequiresInteraction: true},
		{Definition: ai.ToolDefinition{Name: "schedule_create"}},
		{Definition: ai.ToolDefinition{Name: "write"}},
		{Definition: ai.ToolDefinition{Name: "article_list"}},
	}
	got := filterNonInteractiveTools(input)
	if len(got) != 3 {
		t.Fatalf("expected 3 tools after filtering, got %d", len(got))
	}
	for _, tool := range got {
		if tool.RequiresInteraction {
			t.Fatalf("interactive tool should be filtered out: %s", tool.Definition.Name)
		}
	}
}
