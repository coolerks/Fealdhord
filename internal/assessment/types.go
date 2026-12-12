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
	Weights    []int  `json:"weights,omitempty"`
	Preference string `json:"preference"`
	Categories []Rule `json:"categories"`
}

type Plan struct {
	Filter   Filter `json:"filter"`
	Expected int    `json:"expected"`
}
