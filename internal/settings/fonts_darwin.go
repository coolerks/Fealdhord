//go:build darwin && cgo

package settings

/*
#cgo CFLAGS: -x objective-c
#cgo LDFLAGS: -framework AppKit
#import <AppKit/AppKit.h>
#include <stdlib.h>

typedef struct {
    char *family;
    char *display;
} FealdhordFontEntry;

static FealdhordFontEntry *fealdhordListSystemFonts(int *outCount) {
    @autoreleasepool {
        NSFontManager *fm = [NSFontManager sharedFontManager];
        NSArray<NSString *> *families = [fm availableFontFamilies];
        if (!families || families.count == 0) {
            *outCount = 0;
            return NULL;
        }
        NSUInteger n = families.count;
        FealdhordFontEntry *entries = (FealdhordFontEntry *)calloc(n, sizeof(FealdhordFontEntry));
        if (!entries) {
            *outCount = 0;
            return NULL;
        }
        int count = 0;
        for (NSString *family in families) {
            if (!family || family.length == 0) {
                continue;
            }
            const char *famUTF8 = [family UTF8String];
            if (!famUTF8 || famUTF8[0] == '\0' || famUTF8[0] == '.') {
                continue;
            }
            entries[count].family = strdup(famUTF8);
            NSString *localized = [fm localizedNameForFamily:family face:nil];
            if (localized && localized.length > 0 && ![localized isEqualToString:family]) {
                const char *locUTF8 = [localized UTF8String];
                if (locUTF8 && locUTF8[0] != '\0') {
                    entries[count].display = strdup(locUTF8);
                }
            }
            count++;
        }
        *outCount = count;
        return entries;
    }
}

static void fealdhordFreeSystemFonts(FealdhordFontEntry *entries, int count) {
    if (!entries) {
        return;
    }
    for (int i = 0; i < count; i++) {
        free(entries[i].family);
        free(entries[i].display);
    }
    free(entries);
}
*/
import "C"

import (
	"context"
	"errors"
	"unsafe"
)

func enumerateSystemFonts(_ context.Context) ([]SystemFont, error) {
	var count C.int
	entries := C.fealdhordListSystemFonts(&count)
	if entries == nil {
		return nil, errors.New("无法读取 macOS 系统字体目录。")
	}
	defer C.fealdhordFreeSystemFonts(entries, count)

	slice := unsafe.Slice(entries, int(count))
	out := make([]SystemFont, 0, len(slice))
	for _, e := range slice {
		if e.family == nil {
			continue
		}
		item := SystemFont{
			Family: C.GoString(e.family),
		}
		if e.display != nil {
			item.DisplayName = C.GoString(e.display)
		}
		out = append(out, item)
	}
	return out, nil
}
