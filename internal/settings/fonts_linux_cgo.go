//go:build linux && cgo

package settings

/*
#cgo pkg-config: fontconfig
#include <fontconfig/fontconfig.h>
#include <stdlib.h>

static FcFontSet *fealdhordListFontconfigFamilies(void) {
    if (!FcInit()) {
        return NULL;
    }
    FcPattern *pattern = FcPatternCreate();
    FcObjectSet *objectSet = FcObjectSetBuild(FC_FAMILY, FC_FAMILYLANG, NULL);
    FcFontSet *fonts = NULL;
    if (pattern && objectSet) {
        fonts = FcFontList(NULL, pattern, objectSet);
    }
    if (objectSet) {
        FcObjectSetDestroy(objectSet);
    }
    if (pattern) {
        FcPatternDestroy(pattern);
    }
    return fonts;
}

static FcChar8 *fealdhordFormatFontconfigFamily(FcFontSet *fonts, int index, const char *format) {
    return FcPatternFormat(fonts->fonts[index], (const FcChar8 *)format);
}
*/
import "C"

import (
	"context"
	"errors"
	"unsafe"
)

// Fontconfig may perform a synchronous cache refresh. Give the caller its
// deadline without creating a new native scan while the first one finishes.
var fontconfigScan = make(chan struct{}, 1)

func enumerateSystemFonts(ctx context.Context) ([]SystemFont, error) {
	select {
	case <-ctx.Done():
		return nil, ctx.Err()
	case fontconfigScan <- struct{}{}:
	}
	type scanResult struct {
		fonts []SystemFont
		err   error
	}
	done := make(chan scanResult, 1)
	go func() {
		defer func() { <-fontconfigScan }()
		fonts, err := enumerateFontconfigFamilies(ctx)
		done <- scanResult{fonts, err}
	}()
	select {
	case <-ctx.Done():
		return nil, ctx.Err()
	case result := <-done:
		return result.fonts, result.err
	}
}

func enumerateFontconfigFamilies(ctx context.Context) ([]SystemFont, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	set := C.fealdhordListFontconfigFamilies()
	if set == nil {
		return nil, errors.New("无法读取 Fontconfig 字体目录。")
	}
	defer C.FcFontSetDestroy(set)
	format := C.CString(fontconfigNameFormat)
	defer C.free(unsafe.Pointer(format))

	catalog := make([]SystemFont, 0, int(set.nfont))
	for i := C.int(0); i < set.nfont; i++ {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		row := C.fealdhordFormatFontconfigFamily(set, i, format)
		if row == nil {
			return nil, errors.New("无法读取 Fontconfig 字体名称。")
		}
		font := parseFontconfigNames(C.GoString((*C.char)(unsafe.Pointer(row))))
		C.FcStrFree(row)
		if font.Family != "" {
			catalog = append(catalog, font)
		}
	}
	return catalog, nil
}
