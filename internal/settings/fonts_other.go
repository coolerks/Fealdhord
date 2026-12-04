//go:build (!darwin && !windows && !linux) || (darwin && !cgo)

package settings

import (
	"context"
	"errors"
)

func enumerateSystemFonts(_ context.Context) ([]SystemFont, error) {
	return nil, errors.New("当前构建不支持枚举系统字体。")
}
