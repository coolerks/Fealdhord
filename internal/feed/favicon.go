package feed

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/binary"
	"encoding/xml"
	"errors"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	"image/png"
	"io"
	"net/http"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/netpolicy"
	"golang.org/x/image/draw"
	_ "golang.org/x/image/webp"
	"golang.org/x/net/html"
)

var errCustomIcon = errors.New("无法加载自定义图标")

const (
	faviconFetchLimit  = 512 << 10
	faviconStoredLimit = 64 << 10
	faviconICOLimit    = 128 << 10
	faviconHTMLMaxByte = 128 << 10
	faviconMaxDecodePx = 2048
	faviconTargetPx    = 64
	faviconTimeout     = 5 * time.Second
)

var (
	svgEventAttrPattern = regexp.MustCompile(`(?i)\bon[a-z]+\s*=`)
	svgExtRefPattern    = regexp.MustCompile(`(?i)(?:xlink:)?href\s*=\s*["']\s*https?://|url\(\s*["']?\s*https?://`)
)

func (s *Service) favicon(ctx context.Context, siteURL, feedURL string) string {
	if !s.iconsAllowed(ctx) {
		return ""
	}
	if siteURL == "" {
		siteURL = feedURL
	}
	target := ResolveURL("/favicon.ico", siteURL)
	if target == "" {
		return ""
	}
	return s.fetchIcon(ctx, target)
}

func (s *Service) customIcon(ctx context.Context, raw string) (string, string, error) {
	raw = strings.TrimSpace(raw)
	if len(raw) > 4096 {
		return "", "", netpolicy.ErrInvalidURL
	}
	target, err := netpolicy.NormalizeURL(raw)
	if err != nil {
		return "", "", err
	}
	if s.fetcher == nil || !s.iconsAllowed(ctx) {
		return "", "", errCustomIcon
	}
	data := s.fetchIcon(ctx, target)
	if data == "" {
		return "", "", errCustomIcon
	}
	return target, data, nil
}

func (s *Service) fetchIcon(ctx context.Context, target string) string {
	response, err := s.fetcher.Fetch(ctx, target, netpolicy.Request{
		Accept: "image/*", MaxBytes: faviconFetchLimit, Timeout: faviconTimeout,
	})
	if err != nil || response.Status != http.StatusOK || len(response.Body) == 0 || len(response.Body) > faviconFetchLimit {
		return ""
	}
	kind, body := normalizeFavicon(response.Body)
	if kind == "" || len(body) == 0 {
		return ""
	}
	return "data:" + kind + ";base64," + base64.StdEncoding.EncodeToString(body)
}

func normalizeFavicon(body []byte) (string, []byte) {
	if len(body) <= faviconICOLimit && isValidICO(body) {
		return "image/x-icon", body
	}
	if isSafeSVG(body) {
		return "image/svg+xml", body
	}
	kind := http.DetectContentType(body)
	switch kind {
	case "image/png", "image/jpeg", "image/gif", "image/webp":
		config, _, err := image.DecodeConfig(bytes.NewReader(body))
		if err != nil || config.Width <= 0 || config.Height <= 0 || config.Width > faviconMaxDecodePx || config.Height > faviconMaxDecodePx {
			return "", nil
		}
		src, _, err := image.Decode(bytes.NewReader(body))
		if err != nil {
			return "", nil
		}
		if config.Width <= faviconTargetPx && config.Height <= faviconTargetPx && len(body) <= faviconStoredLimit {
			return kind, body
		}
		resized := resizeFaviconPNG(src, config.Width, config.Height)
		if len(resized) > 0 && len(resized) <= faviconStoredLimit {
			return "image/png", resized
		}
		if len(body) <= faviconStoredLimit && config.Width <= 512 && config.Height <= 512 {
			return kind, body
		}
		return "", nil
	default:
		return "", nil
	}
}

func resizeFaviconPNG(src image.Image, width, height int) []byte {
	dstW, dstH := width, height
	if dstW > faviconTargetPx || dstH > faviconTargetPx {
		if dstW >= dstH {
			dstH = max(1, dstH*faviconTargetPx/dstW)
			dstW = faviconTargetPx
		} else {
			dstW = max(1, dstW*faviconTargetPx/dstH)
			dstH = faviconTargetPx
		}
	}
	dst := image.NewNRGBA(image.Rect(0, 0, dstW, dstH))
	draw.CatmullRom.Scale(dst, dst.Bounds(), src, src.Bounds(), draw.Over, nil)
	var buf bytes.Buffer
	if err := png.Encode(&buf, dst); err != nil {
		return nil
	}
	return buf.Bytes()
}

func isValidICO(body []byte) bool {
	if len(body) < 6 || string(body[:4]) != "\x00\x00\x01\x00" {
		return false
	}
	count := int(binary.LittleEndian.Uint16(body[4:6]))
	directoryEnd := 6 + count*16
	if count == 0 || count > 64 || directoryEnd > len(body) {
		return false
	}
	for pos := 6; pos < directoryEnd; pos += 16 {
		size := binary.LittleEndian.Uint32(body[pos+8:])
		offset := binary.LittleEndian.Uint32(body[pos+12:])
		if size == 0 || offset < uint32(directoryEnd) || uint64(offset)+uint64(size) > uint64(len(body)) {
			return false
		}
		// ICO 目录本身不能证明图像完整。校验嵌入 PNG 或常见 Windows DIB 的像素区。
		frame := body[offset : offset+size]
		if bytes.HasPrefix(frame, []byte("\x89PNG")) {
			cfg, err := png.DecodeConfig(bytes.NewReader(frame))
			if err != nil || cfg.Width > 256 || cfg.Height > 256 {
				return false
			}
			if _, err := png.Decode(bytes.NewReader(frame)); err != nil {
				return false
			}
			continue
		}
		if len(frame) < 40 {
			return false
		}
		header := binary.LittleEndian.Uint32(frame)
		width := binary.LittleEndian.Uint32(frame[4:])
		height := binary.LittleEndian.Uint32(frame[8:])
		bits := uint32(binary.LittleEndian.Uint16(frame[14:]))
		if header < 40 || header > size || width == 0 || width > 256 || height == 0 || height > 512 || height%2 != 0 {
			return false
		}
		switch bits {
		case 1, 4, 8, 16, 24, 32:
		default:
			return false
		}
		palette := binary.LittleEndian.Uint32(frame[32:])
		if palette == 0 && bits <= 8 {
			palette = 1 << bits
		}
		stride := ((width*bits + 31) / 32) * 4
		if palette > 256 || header+palette*4+stride*(height/2) > size {
			return false
		}

	}
	return true
}

func isSafeSVG(body []byte) bool {
	if len(body) == 0 || len(body) > faviconStoredLimit {
		return false
	}
	trimmed := bytes.TrimSpace(body)
	if len(trimmed) < 4 || trimmed[0] != '<' {
		return false
	}
	lower := strings.ToLower(string(trimmed))
	if !strings.Contains(lower, "<svg") {
		return false
	}
	for _, forbidden := range []string{"<script", "javascript:", "vbscript:", "<foreignobject", "<iframe", "<object", "<embed"} {
		if strings.Contains(lower, forbidden) {
			return false
		}
	}
	if svgEventAttrPattern.MatchString(lower) || svgExtRefPattern.MatchString(lower) {
		return false
	}
	decoder := xml.NewDecoder(bytes.NewReader(trimmed))
	depth := 0
	root := false
	for {
		token, err := decoder.Token()
		if err == io.EOF {
			return root && depth == 0
		}
		if err != nil {
			return false
		}
		switch node := token.(type) {
		case xml.StartElement:
			if depth == 0 {
				if root || node.Name.Local != "svg" || node.Name.Space != "http://www.w3.org/2000/svg" {
					return false
				}
				root = true
			}
			depth++
			switch strings.ToLower(node.Name.Local) {
			case "script", "foreignobject", "iframe", "object", "embed":
				return false
			}
			for _, a := range node.Attr {
				name := strings.ToLower(a.Name.Local)
				if strings.HasPrefix(name, "on") || (name == "href" && !strings.HasPrefix(strings.TrimSpace(a.Value), "#")) {
					return false
				}
			}
		case xml.EndElement:
			depth--
		case xml.Directive:
			return false
		case xml.CharData:
			if depth == 0 && len(bytes.TrimSpace(node)) != 0 {
				return false
			}
		}
	}
}

type htmlIconCandidate struct {
	url      string
	priority int
	sizeDiff int
}

// discoverHTMLIcons 拉取站点页面头部，解析 <link rel="icon"> / apple-touch-icon 等声明。
func (s *Service) discoverHTMLIcons(ctx context.Context, pageURL string) []string {
	if s.fetcher == nil || pageURL == "" || !s.iconsAllowed(ctx) {
		return nil
	}
	response, err := s.fetcher.Fetch(ctx, pageURL, netpolicy.Request{
		HTMLHeadOnly: true, Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1", MaxBytes: faviconHTMLMaxByte, Timeout: faviconTimeout,
	})
	if err != nil || response.Status != http.StatusOK || len(response.Body) == 0 {
		return nil
	}
	base := response.URL
	if base == "" {
		base = pageURL
	}
	return extractHTMLIconURLs(response.Body, base)
}

func extractHTMLIconURLs(body []byte, base string) []string {
	tokenizer := html.NewTokenizer(bytes.NewReader(body))
	var found []htmlIconCandidate
	seen := map[string]struct{}{}
	for {
		tt := tokenizer.Next()
		switch tt {
		case html.ErrorToken:
			return sortHTMLIconCandidates(found)
		case html.EndTagToken:
			tn, _ := tokenizer.TagName()
			if strings.EqualFold(string(tn), "head") {
				return sortHTMLIconCandidates(found)
			}
		case html.StartTagToken, html.SelfClosingTagToken:
			tn, hasAttr := tokenizer.TagName()
			tag := strings.ToLower(string(tn))
			if tag == "body" {
				return sortHTMLIconCandidates(found)
			}
			if !hasAttr {
				continue
			}
			if tag == "base" {
				for {
					k, v, more := tokenizer.TagAttr()
					if strings.EqualFold(string(k), "href") {
						if resolved := ResolveURL(strings.TrimSpace(string(v)), base); resolved != "" {
							base = resolved
						}
					}
					if !more {
						break
					}
				}
				continue
			}
			if tag != "link" {
				continue
			}
			var rel, href, sizes string
			for {
				k, v, more := tokenizer.TagAttr()
				switch strings.ToLower(string(k)) {
				case "rel":
					rel = strings.ToLower(strings.TrimSpace(string(v)))
				case "href":
					href = strings.TrimSpace(string(v))
				case "sizes":
					sizes = strings.ToLower(strings.TrimSpace(string(v)))
				}
				if !more {
					break
				}
			}
			prio := iconRelPriority(rel)
			if prio == 0 || href == "" {
				continue
			}
			resolved := ResolveURL(href, base)
			if resolved == "" {
				continue
			}
			if _, ok := seen[resolved]; ok {
				continue
			}
			seen[resolved] = struct{}{}
			found = append(found, htmlIconCandidate{
				url:      resolved,
				priority: prio,
				sizeDiff: iconSizeDistance(sizes),
			})
		}
	}
}

func iconRelPriority(rel string) int {
	if rel == "" {
		return 0
	}
	tokens := strings.Fields(rel)
	hasIcon := false
	hasShortcut := false
	hasApple := false
	hasMask := false
	for _, tok := range tokens {
		switch tok {
		case "icon":
			hasIcon = true
		case "shortcut":
			hasShortcut = true
		case "apple-touch-icon", "apple-touch-icon-precomposed":
			hasApple = true
		case "mask-icon":
			hasMask = true
		}
	}
	switch {
	case hasIcon && !hasShortcut:
		return 1
	case hasIcon && hasShortcut:
		return 2
	case hasApple:
		return 3
	case hasMask:
		return 4
	default:
		return 0
	}
}

func iconSizeDistance(sizes string) int {
	if sizes == "" || sizes == "any" {
		return 32
	}
	best := 9999
	for _, part := range strings.Fields(sizes) {
		wStr, _, ok := strings.Cut(part, "x")
		if !ok {
			continue
		}
		w, err := strconv.Atoi(wStr)
		if err != nil || w <= 0 {
			continue
		}
		diff := w - faviconTargetPx
		if diff < 0 {
			diff = -diff
		}
		if diff < best {
			best = diff
		}
	}
	return best
}

func sortHTMLIconCandidates(items []htmlIconCandidate) []string {
	sort.SliceStable(items, func(i, j int) bool {
		if items[i].priority != items[j].priority {
			return items[i].priority < items[j].priority
		}
		return items[i].sizeDiff < items[j].sizeDiff
	})
	items = items[:min(4, len(items))]
	out := make([]string, 0, len(items))
	for _, item := range items {
		out = append(out, item.url)
	}
	return out
}
