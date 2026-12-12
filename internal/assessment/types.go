// Package assessment 定义文章评估管理的桌面契约。
package assessment

type Filter struct {
	Target   string   `json:"target,omitempty"`
	IDs      []string `json:"ids,omitempty"`
	Task     string   `json:"task"`
	From     int64    `json:"from"`
	Until    int64    `json:"until"`
	Feed     string   `json:"feed"`
	Search   string   `json:"search"`
	Reading  string   `json:"reading"`
	Favorite bool     `json:"favorite"`
	Category string   `json:"category"`
	Batch    string   `json:"batch"`
	State    string   `json:"state"`
	Offset   int      `json:"offset"`
}
type Item struct {
	Evidence   *Evidence `json:"evidence,omitempty"`
	Dimensions []float64 `json:"dimensions,omitempty"`
	Feedback   int       `json:"feedback,omitempty"`
	ID         string    `json:"id"`
	Title      string    `json:"title"`
	State      string    `json:"state"`
	Code       string    `json:"code"`
	Evaluated  int64     `json:"evaluated"`
	Score      int       `json:"score"`
	Categories string    `json:"categories"`
	Reason     string    `json:"reason"`
}
type Batch struct {
	Target  string `json:"target,omitempty"`
	ID      string `json:"id"`
	Created int64  `json:"created"`
	Task    string `json:"task"`
	Total   int    `json:"total"`
	Done    int    `json:"done"`
	Failed  int    `json:"failed"`
	Pending int    `json:"pending"`
	Paused  int    `json:"paused"`
	Running int    `json:"running"`
}
type Overview struct {
	Counts   map[string]int    `json:"counts"`
	Items    []Item            `json:"items"`
	Batches  []Batch           `json:"batches"`
	Feeds    map[string]string `json:"feeds"`
	Blocked  string            `json:"blocked"`
	RetryAt  int64             `json:"retryAt"`
	Requests int               `json:"requests"`
	Tokens   int               `json:"tokens"`
}
type Rule struct {
	ID        string  `json:"id"`
	Name      string  `json:"name"`
	Enabled   bool    `json:"enabled"`
	Inclusion string  `json:"inclusion"`
	Exclusion string  `json:"exclusion"`
	Strategy  string  `json:"strategy"`
	Threshold float64 `json:"threshold"`
}
type Rules struct {
	MinimumScore   int    `json:"minimumScore"`
	MinimumQuality int    `json:"minimumQuality"`
	Weights        []int  `json:"weights,omitempty"`
	Preference     string `json:"preference"`
	Categories     []Rule `json:"categories"`
}

type Plan struct {
	Filter   Filter `json:"filter"`
	Expected int    `json:"expected"`
}

// Policy 的权重顺序固定为相关性、质量、实用与启发、重要性、信息增量。
type Policy struct {
	Preference     string `json:"preference"`
	Weights        []int  `json:"weights"`
	MinimumScore   int    `json:"minimumScore"`
	MinimumQuality int    `json:"minimumQuality"`
}

func (p Policy) Valid() bool {
	if len(p.Preference) > 4096 || len(p.Weights) != 5 || p.MinimumScore < 0 || p.MinimumScore > 100 || p.MinimumQuality < 0 || p.MinimumQuality > 100 || p.Weights[0] == 100 {
		return false
	}
	total := 0
	for _, w := range p.Weights {
		if w < 0 || w > 100 {
			return false
		}
		total += w
	}
	return total == 100
}

type Evidence struct {
	Kind        string `json:"kind"`
	Sufficiency string `json:"sufficiency"`
	Flag        string `json:"flag"`
	Ceiling     int    `json:"ceiling"`
}

func (e Evidence) Limit() (int, bool) {
	if len(e.Kind) == 0 || len(e.Kind) > 64 || e.Sufficiency != "充分" && e.Sufficiency != "部分充分" && e.Sufficiency != "不足" && e.Sufficiency != "无效" {
		return 0, false
	}
	cap, ok := map[string]int{"无": 100, "广告": 0, "垃圾": 0, "明确排除": 0, "标题党": 45, "营销": 55, "拼凑": 55, "夸大": 55, "简单转载": 65}[e.Flag]
	return cap, ok
}
