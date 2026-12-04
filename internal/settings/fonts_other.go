//go:build !darwin && !windows && !linux

package settings

import "context"

func enumerateSystemFonts(_ context.Context) ([]SystemFont, error) {
	return nil, nil
}
