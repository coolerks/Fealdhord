//go:build (darwin && cgo) || windows

package settings

import "testing"

func TestListNativeSystemFonts(t *testing.T) {
	fonts, err := NewService(nil).ListSystemFonts(t.Context())
	if err != nil || len(fonts) == 0 {
		t.Fatalf("原生系统字体目录不可用：%d 个家族，%v", len(fonts), err)
	}
}
