package translation

import (
	"slices"
	"testing"
)

func TestSupportedLanguagesIncludesAllTenUILocales(t *testing.T) {
	want := []string{"zh-CN", "zh-TW", "en", "ja", "ko", "fr", "de", "es", "pt", "ru"}
	if len(SupportedLanguages) != len(want) {
		t.Fatalf("len(SupportedLanguages) = %d, want %d", len(SupportedLanguages), len(want))
	}
	got := make([]string, 0, len(SupportedLanguages))
	for _, option := range SupportedLanguages {
		got = append(got, option.Code)
	}
	for _, code := range want {
		if !slices.Contains(got, code) {
			t.Errorf("SupportedLanguages missing %q", code)
		}
	}
}

func TestNormalizeTargetLang(t *testing.T) {
	cases := []struct {
		in   string
		want string
	}{
		{"", "zh-CN"},
		{"zh-Hans", "zh-CN"},
		{"zh-hans", "zh-CN"},
		{"zh-Hant", "zh-TW"},
		{"ZH-HANT", "zh-TW"},
		{"PT", "pt"},
		{"pt", "pt"},
		{"en", "en"},
	}
	for _, tc := range cases {
		if got := NormalizeTargetLang(tc.in); got != tc.want {
			t.Errorf("NormalizeTargetLang(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

func TestDetectLocalPortuguese(t *testing.T) {
	sample := "Esta não é uma atualização comum, mas também traz melhorias para você e mais recursos dos aplicativos."
	lang, confident := DetectLocal(sample)
	if !confident || lang != "pt" {
		t.Fatalf("DetectLocal(pt) = (%q, %v), want (\"pt\", true)", lang, confident)
	}
	if !MatchesTarget(lang, confident, "pt") {
		t.Fatalf("expected Portuguese text to match target pt")
	}
}

func TestPortugueseProviderMappings(t *testing.T) {
	if got := mapGoogleLang("pt"); got != "pt" {
		t.Errorf("mapGoogleLang(pt) = %q, want pt", got)
	}
	if got := mapMicrosoftLang("pt"); got != "pt" {
		t.Errorf("mapMicrosoftLang(pt) = %q, want pt", got)
	}
	if got := mapAlibabaLang("pt"); got != "pt" {
		t.Errorf("mapAlibabaLang(pt) = %q, want pt", got)
	}
	if got := mapBaiduLang("pt"); got != "pt" {
		t.Errorf("mapBaiduLang(pt) = %q, want pt", got)
	}
	if got := mapYoudaoLang("pt"); got != "pt" {
		t.Errorf("mapYoudaoLang(pt) = %q, want pt", got)
	}
	if (&caiyunEngine{}).SupportsLanguagePair("en", "pt") {
		t.Errorf("caiyunEngine should not claim support for target pt")
	}
	for _, provider := range SupportedProviders() {
		hasPT := slices.Contains(provider.SupportedLanguages, "pt")
		if provider.ID == string(EngineCaiyun) {
			if hasPT {
				t.Errorf("provider %s should not include pt", provider.ID)
			}
		} else if !hasPT {
			t.Errorf("provider %s missing pt in SupportedLanguages", provider.ID)
		}
	}
}
