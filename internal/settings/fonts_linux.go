//go:build linux

package settings

import "strings"

// Fontconfig expands family and familylang together. Separators are control
// characters, which are excluded from selectable font family names.
const fontconfigNameFormat = "%{[]family,familylang{%{family}\x1f%{familylang}\x1e}}"

func parseFontconfigNames(row string) SystemFont {
	var names []localizedFontName
	for _, pair := range strings.Split(row, "\x1e") {
		name, locale, ok := strings.Cut(pair, "\x1f")
		if ok {
			names = append(names, localizedFontName{name: name, locale: locale})
		}
	}
	return systemFontFromNames(names)
}
