// Package i18n 将经过前端校验的界面资源嵌入桌面程序。
package i18n

import (
	"embed"
	"encoding/json"
	"strings"
)

//go:embed locales/*.json
var files embed.FS

// Catalog 只接受已打包的语言，调用方不能指定路径。
func Catalog(locale string) (map[string]string, bool) {
	if locale == "" || strings.ContainsAny(locale, "/\\.") {
		return nil, false
	}
	data, err := files.ReadFile("locales/" + locale + ".json")
	if err != nil {
		return nil, false
	}
	var labels map[string]string
	if json.Unmarshal(data, &labels) != nil || labels["menu_product"] == "" {
		return nil, false
	}
	return labels, true
}
