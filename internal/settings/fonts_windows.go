//go:build windows

package settings

import (
	"context"
	"syscall"
	"unsafe"

	"golang.org/x/sys/windows"
)

const (
	lfFaceSize     = 32
	defaultCharset = 1
)

type logFontW struct {
	Height         int32
	Width          int32
	Escapement     int32
	Orientation    int32
	Weight         int32
	Italic         byte
	Underline      byte
	StrikeOut      byte
	CharSet        byte
	OutPrecision   byte
	ClipPrecision  byte
	Quality        byte
	PitchAndFamily byte
	FaceName       [lfFaceSize]uint16
}

var (
	fontUser32          = windows.NewLazySystemDLL("user32.dll")
	fontGdi32           = windows.NewLazySystemDLL("gdi32.dll")
	procGetDC           = fontUser32.NewProc("GetDC")
	procReleaseDC       = fontUser32.NewProc("ReleaseDC")
	procEnumFontFamExW  = fontGdi32.NewProc("EnumFontFamiliesExW")
)

func enumerateSystemFonts(_ context.Context) ([]SystemFont, error) {
	hdc, _, _ := procGetDC.Call(0)
	if hdc == 0 {
		return nil, nil
	}
	defer procReleaseDC.Call(0, hdc)

	var lf logFontW
	lf.CharSet = defaultCharset

	var out []SystemFont
	cb := syscall.NewCallback(func(lpelfe *logFontW, _ uintptr, _ uint32, _ uintptr) uintptr {
		if lpelfe != nil {
			name := syscall.UTF16ToString(lpelfe.FaceName[:])
			if name != "" && name[0] != '@' {
				out = append(out, SystemFont{Family: name})
			}
		}
		return 1
	})

	_, _, _ = procEnumFontFamExW.Call(
		hdc,
		uintptr(unsafe.Pointer(&lf)),
		cb,
		0,
		0,
	)
	return out, nil
}
