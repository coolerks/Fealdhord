package appagent

import (
	"strings"
	"testing"

	"github.com/coolerks/Fealdhord/internal/assessment"
)

func TestAssessmentPermissions(t *testing.T) {
	r := NewRegistry()
	registerAssessmentTools(r, nil)
	if len(r.Tools()) != 8 {
		t.Fatal("工具缺失")
	}
	for _, tool := range r.Tools() {
		write := strings.HasSuffix(tool.Name, "draft_policy") || strings.HasSuffix(tool.Name, "create_job") || strings.HasSuffix(tool.Name, "control_job")
		if tool.RequiresApproval != write || tool.allowedInPlan == write || scopeSupports(MCPScope{Kind: "feed", ID: "only"}, tool.Name) || scopeSupports(MCPScope{Kind: "category", ID: "only"}, tool.Name) {
			t.Fatal(tool.Name)
		}
	}
	input := assessmentJobInput{Filter: assessment.Filter{Task: "featured"}}
	if _, ok := jobFilter(input); ok {
		t.Fatal("不能默认强制重评")
	}
	input.Mode = "missing"
	if f, ok := jobFilter(input); !ok || f.State != "missing" {
		t.Fatal(f)
	}
}
