package updater

import (
	"fmt"
	"net/url"
	"strconv"
	"strings"
)

type semver struct {
	major int
	minor int
	patch int
	pre   []string
}

func parseSemver(raw string) (semver, bool) {
	s := strings.TrimSpace(raw)
	s = strings.TrimPrefix(strings.TrimPrefix(s, "v"), "V")
	if idx := strings.IndexByte(s, '+'); idx >= 0 {
		s = s[:idx]
	}
	var prePart string
	if idx := strings.IndexByte(s, '-'); idx >= 0 {
		prePart = s[idx+1:]
		s = s[:idx]
	}
	parts := strings.Split(s, ".")
	if len(parts) != 3 {
		return semver{}, false
	}
	maj, err1 := strconv.Atoi(parts[0])
	min, err2 := strconv.Atoi(parts[1])
	pat, err3 := strconv.Atoi(parts[2])
	if err1 != nil || err2 != nil || err3 != nil || maj < 0 || min < 0 || pat < 0 {
		return semver{}, false
	}
	var pre []string
	if prePart != "" {
		pre = strings.Split(prePart, ".")
	}
	return semver{major: maj, minor: min, patch: pat, pre: pre}, true
}

// CompareVersions 按 Semver 2.0 规则比较版本，a > b 返回 1，a < b 返回 -1，相等返回 0。
func CompareVersions(a, b string) int {
	pa, okA := parseSemver(a)
	pb, okB := parseSemver(b)
	if !okA && !okB {
		return strings.Compare(strings.TrimSpace(a), strings.TrimSpace(b))
	}
	if !okA {
		return -1
	}
	if !okB {
		return 1
	}
	if pa.major != pb.major {
		return cmpInt(pa.major, pb.major)
	}
	if pa.minor != pb.minor {
		return cmpInt(pa.minor, pb.minor)
	}
	if pa.patch != pb.patch {
		return cmpInt(pa.patch, pb.patch)
	}
	if len(pa.pre) == 0 && len(pb.pre) == 0 {
		return 0
	}
	if len(pa.pre) == 0 {
		return 1
	}
	if len(pb.pre) == 0 {
		return -1
	}
	n := len(pa.pre)
	if len(pb.pre) > n {
		n = len(pb.pre)
	}
	for i := 0; i < n; i++ {
		if i >= len(pa.pre) {
			return -1
		}
		if i >= len(pb.pre) {
			return 1
		}
		ai, bi := pa.pre[i], pb.pre[i]
		an, errA := strconv.Atoi(ai)
		bn, errB := strconv.Atoi(bi)
		switch {
		case errA == nil && errB == nil:
			if an != bn {
				return cmpInt(an, bn)
			}
		case errA == nil:
			return -1
		case errB == nil:
			return 1
		default:
			if ai != bi {
				return strings.Compare(ai, bi)
			}
		}
	}
	return 0
}

func cmpInt(a, b int) int {
	if a < b {
		return -1
	}
	if a > b {
		return 1
	}
	return 0
}

// DefaultChannelForVersion 根据当前应用版本号推导默认更新渠道。
func DefaultChannelForVersion(version string) Channel {
	lower := strings.ToLower(strings.TrimSpace(version))
	switch {
	case strings.Contains(lower, "-alpha") || strings.Contains(lower, "-dev"):
		return ChannelAlpha
	case strings.Contains(lower, "-beta") || strings.Contains(lower, "-rc"):
		return ChannelBeta
	case strings.Contains(lower, "-"):
		return ChannelAlpha
	default:
		return ChannelStable
	}
}

func NormalizeChannel(ch Channel) (Channel, error) {
	switch Channel(strings.ToLower(strings.TrimSpace(string(ch)))) {
	case ChannelStable:
		return ChannelStable, nil
	case ChannelBeta:
		return ChannelBeta, nil
	case ChannelAlpha:
		return ChannelAlpha, nil
	default:
		return "", ErrInvalidChannel
	}
}

// ChannelAllows 判定订阅渠道是否允许接收某发布渠道的版本（向上兼容更稳定渠道）。
func ChannelAllows(subscribed, release Channel) bool {
	switch subscribed {
	case ChannelStable:
		return release == ChannelStable
	case ChannelBeta:
		return release == ChannelStable || release == ChannelBeta
	case ChannelAlpha:
		return release == ChannelStable || release == ChannelBeta || release == ChannelAlpha
	default:
		return false
	}
}

// NormalizeBaseURL 校验并规范化自定义更新源域名。空字符串表示使用默认源。
func NormalizeBaseURL(raw string) (string, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return "", nil
	}
	parsed, err := url.Parse(trimmed)
	if err != nil || parsed.Host == "" {
		return "", ErrInvalidBaseURL
	}
	scheme := strings.ToLower(parsed.Scheme)
	host := strings.ToLower(parsed.Hostname())
	if scheme != "https" {
		if !(scheme == "http" && (host == "localhost" || host == "127.0.0.1")) {
			return "", ErrInvalidBaseURL
		}
	}
	parsed.RawQuery = ""
	parsed.Fragment = ""
	clean := strings.TrimRight(parsed.String(), "/")
	if clean == "" {
		return "", ErrInvalidBaseURL
	}
	return clean, nil
}

// SelectAsset 按平台、架构与当前安装形态挑选最匹配的下载资产。
func SelectAsset(assets []Asset, goos, goarch, installKind string) *Asset {
	var best *Asset
	bestScore := -1
	for i := range assets {
		a := &assets[i]
		if !strings.EqualFold(a.Platform, goos) {
			continue
		}
		archScore := 0
		switch {
		case strings.EqualFold(a.Arch, goarch):
			archScore = 100
		case goos == "darwin" && strings.EqualFold(a.Arch, "universal"):
			archScore = 80
		default:
			continue
		}

		kindScore := 0
		switch {
		// macOS 下 dmg/pkg/app_bundle 均运行于 .app 包中，应用内更新优先选择 app_bundle (.app.zip) 以实现无缝自替换重启。
		case goos == "darwin" && a.InstallKind == "app_bundle" &&
			(installKind == "" || strings.EqualFold(installKind, "app_bundle") || strings.EqualFold(installKind, "dmg") || strings.EqualFold(installKind, "pkg")):
			kindScore = 55
		case installKind != "" && strings.EqualFold(a.InstallKind, installKind):
			kindScore = 50
		case goos == "darwin" && a.InstallKind == "app_bundle":
			kindScore = 40
		case goos == "windows" && a.InstallKind == "portable":
			kindScore = 35
		case goos == "linux" && a.InstallKind == "appimage":
			kindScore = 35
		default:
			kindScore = 10
		}

		total := archScore + kindScore
		if total > bestScore {
			bestScore = total
			best = a
		}
	}
	if best == nil {
		return nil
	}
	copied := *best
	return &copied
}

func manifestURL(baseURL string, channel Channel) string {
	return fmt.Sprintf("%s/updates/%s.json", strings.TrimRight(baseURL, "/"), channel)
}
