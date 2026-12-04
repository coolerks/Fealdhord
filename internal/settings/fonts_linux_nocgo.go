//go:build linux && !cgo

package settings

import (
	"context"
	"fmt"
	"os/exec"
	"strings"
)

func enumerateSystemFonts(ctx context.Context) ([]SystemFont, error) {
	output, err := exec.CommandContext(ctx, "fc-list", "-f", fontconfigNameFormat+"\x1d").Output()
	if err != nil {
		if ctx.Err() != nil {
			return nil, ctx.Err()
		}
		return nil, fmt.Errorf("读取 Fontconfig 字体目录: %w", err)
	}

	var fonts []SystemFont
	for _, row := range strings.Split(string(output), "\x1d") {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		if font := parseFontconfigNames(row); font.Family != "" {
			fonts = append(fonts, font)
		}
	}
	return fonts, nil
}
