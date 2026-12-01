package theme

import (
	"errors"
	"net/url"
	"strings"
	"unicode/utf8"
)

type cssResource struct {
	start, end int
	path       string
	fragment   string
}

type themeCSS struct {
	text      string
	resources []cssResource
}

var cssNewlines = strings.NewReplacer("\r\n", "\n", "\r", "\n", "\f", "\n")

var (
	errInvalidCSS  = errors.New("主题 CSS 语法无效。")
	errCSSResource = errors.New("主题 CSS 仅支持主题目录内的字体、图片和文档内片段。")
)

// ValidateCSS uses the same interpretation of resource addresses as rendering.
func ValidateCSS(css string) error {
	_, err := parseThemeCSS(css)
	return err
}

func parseThemeCSS(css string) (themeCSS, error) {
	if !utf8.ValidString(css) || strings.ContainsRune(css, 0) {
		return themeCSS{}, errors.New("CSS 文件必须是有效的 UTF-8 文本。")
	}
	if len(css) > MaxCSSBytes {
		return themeCSS{}, errors.New("CSS 文件大小超过限制（最大 512 KiB）。")
	}
	parsed := themeCSS{text: cssNewlines.Replace(strings.TrimPrefix(css, "\uFEFF"))}
	p := cssScanner{text: parsed.text}
	var groups []bool
	imageDepth := 0
	for !p.done() {
		start := p.pos
		c := p.text[p.pos]
		switch {
		case c == '/' && p.comment():
			if err := p.skipComment(); err != nil {
				return themeCSS{}, err
			}
		case c == '"' || c == '\'':
			value, err := p.readString()
			if err != nil {
				return themeCSS{}, err
			}
			// Only a string directly in an image source position is a URL.
			if len(groups) > 0 && groups[len(groups)-1] {
				if err := parsed.addResource(start, p.pos, value); err != nil {
					return themeCSS{}, err
				}
			}
		case c == '@':
			p.pos++
			name := strings.ToLower(p.readName())
			if name == "import" {
				return themeCSS{}, errors.New("主题 CSS 不允许使用 @import。")
			}
		case cssNameByte(c) || p.validEscape():
			name := strings.ToLower(p.readName())
			if p.done() || p.text[p.pos] != '(' {
				continue
			}
			p.pos++
			switch name {
			case "url", "src":
				value, err := p.readURL()
				if err != nil {
					return themeCSS{}, err
				}
				if err := parsed.addResource(start, p.pos, value); err != nil {
					return themeCSS{}, err
				}
			case "image", "-webkit-image", "image-set", "-webkit-image-set":
				groups = append(groups, true)
				imageDepth++
			default:
				if imageDepth > 0 && (name == "var" || name == "attr" || name == "env" || name == "if" || strings.HasPrefix(name, "--")) {
					return themeCSS{}, errCSSResource
				}
				groups = append(groups, false)
			}
		case c == '(':
			groups = append(groups, false)
			p.pos++
		case c == ')':
			if len(groups) == 0 {
				return themeCSS{}, errInvalidCSS
			}
			if groups[len(groups)-1] {
				imageDepth--
			}
			groups = groups[:len(groups)-1]
			p.pos++
		case c == '\\':
			return themeCSS{}, errInvalidCSS
		default:
			p.pos++
		}
	}
	if len(groups) > 0 {
		return themeCSS{}, errInvalidCSS
	}
	return parsed, nil
}

func (c *themeCSS) addResource(start, end int, value string) error {
	ref, err := url.Parse(strings.Trim(value, " \t\n"))
	if err != nil || ref.IsAbs() || ref.Host != "" || ref.Opaque != "" {
		return errCSSResource
	}
	resource := cssResource{start: start, end: end, fragment: ref.EscapedFragment()}
	if ref.Path == "" && ref.RawQuery == "" && !ref.ForceQuery && resource.fragment != "" {
		c.resources = append(c.resources, resource)
		return nil
	}
	rel, err := CleanRelativePath(ref.Path)
	if err != nil {
		return errCSSResource
	}
	if _, ok := AssetContentType(rel); !ok {
		return errCSSResource
	}
	resource.path = rel
	c.resources = append(c.resources, resource)
	return nil
}

func (c themeCSS) render(id, revision string) string {
	if len(c.resources) == 0 {
		return c.text
	}
	var out strings.Builder
	end := 0
	for _, resource := range c.resources {
		out.WriteString(c.text[end:resource.start])
		out.WriteString(`url("`)
		if resource.path != "" {
			out.WriteString(AssetURL(id, resource.path, revision))
		}
		if resource.fragment != "" {
			out.WriteByte('#')
			out.WriteString(resource.fragment)
		}
		out.WriteString(`")`)
		end = resource.end
	}
	out.WriteString(c.text[end:])
	return out.String()
}

type cssScanner struct {
	text string
	pos  int
}

func (p *cssScanner) done() bool { return p.pos >= len(p.text) }
func (p *cssScanner) comment() bool {
	return strings.HasPrefix(p.text[p.pos:], "/*")
}

func (p *cssScanner) skipComment() error {
	end := strings.Index(p.text[p.pos+2:], "*/")
	if end < 0 {
		return errInvalidCSS
	}
	p.pos += end + 4
	return nil
}

func (p *cssScanner) validEscape() bool {
	return p.text[p.pos] == '\\' && p.pos+1 < len(p.text) && p.text[p.pos+1] != '\n'
}

func cssSpace(c byte) bool { return c == ' ' || c == '\t' || c == '\n' }

func cssNameByte(c byte) bool {
	return c >= 0x80 || c == '-' || c == '_' || c >= 'a' && c <= 'z' ||
		c >= 'A' && c <= 'Z' || c >= '0' && c <= '9'
}

func (p *cssScanner) readName() string {
	start := p.pos
	for !p.done() && cssNameByte(p.text[p.pos]) {
		p.pos++
	}
	if p.done() || !p.validEscape() {
		return p.text[start:p.pos]
	}
	var name strings.Builder
	name.WriteString(p.text[start:p.pos])
	for !p.done() {
		switch {
		case cssNameByte(p.text[p.pos]):
			name.WriteByte(p.text[p.pos])
			p.pos++
		case p.validEscape():
			name.WriteRune(p.readEscape())
		default:
			return name.String()
		}
	}
	return name.String()
}

func (p *cssScanner) readString() (string, error) {
	quote := p.text[p.pos]
	p.pos++
	var value strings.Builder
	for !p.done() {
		c := p.text[p.pos]
		switch {
		case c == quote:
			p.pos++
			return value.String(), nil
		case c == '\n':
			return "", errInvalidCSS
		case p.validEscape():
			value.WriteRune(p.readEscape())
		case c == '\\' && p.pos+1 < len(p.text):
			p.pos += 2 // Escaped newline in a quoted string.
		default:
			value.WriteByte(c)
			p.pos++
		}
	}
	return "", errInvalidCSS
}

func (p *cssScanner) skipSpace() {
	for !p.done() && cssSpace(p.text[p.pos]) {
		p.pos++
	}
}

func (p *cssScanner) readURL() (string, error) {
	p.skipSpace()
	if p.done() {
		return "", errInvalidCSS
	}
	if c := p.text[p.pos]; c == '"' || c == '\'' {
		value, err := p.readString()
		if err != nil {
			return "", err
		}
		// After a string, CSS permits comments before the closing delimiter.
		p.skipSpace()
		for p.comment() {
			if err := p.skipComment(); err != nil {
				return "", err
			}
			p.skipSpace()
		}
		return value, p.closeURL()
	}

	var value strings.Builder
	for !p.done() {
		c := p.text[p.pos]
		switch {
		case c == ')' || cssSpace(c):
			p.skipSpace()
			return value.String(), p.closeURL()
		case p.validEscape():
			value.WriteRune(p.readEscape())
		case c == '"' || c == '\'' || c == '(' || c == '\\' || c < 0x20 || c == 0x7f:
			return "", errInvalidCSS
		default:
			value.WriteByte(c)
			p.pos++
		}
	}
	return "", errInvalidCSS
}

func (p *cssScanner) closeURL() error {
	if p.done() || p.text[p.pos] != ')' {
		return errInvalidCSS
	}
	p.pos++
	return nil
}

func (p *cssScanner) readEscape() rune {
	p.pos++
	var value rune
	count := 0
	for !p.done() && count < 6 {
		digit := cssHex(p.text[p.pos])
		if digit < 0 {
			break
		}
		value = 16*value + digit
		count++
		p.pos++
	}
	if count == 0 {
		r, size := utf8.DecodeRuneInString(p.text[p.pos:])
		p.pos += size
		return r
	}
	if !p.done() && cssSpace(p.text[p.pos]) {
		p.pos++
	}
	if value == 0 || !utf8.ValidRune(value) {
		return utf8.RuneError
	}
	return value
}

func cssHex(c byte) rune {
	switch {
	case c >= '0' && c <= '9':
		return rune(c - '0')
	case c >= 'a' && c <= 'f':
		return rune(c-'a') + 10
	case c >= 'A' && c <= 'F':
		return rune(c-'A') + 10
	default:
		return -1
	}
}
