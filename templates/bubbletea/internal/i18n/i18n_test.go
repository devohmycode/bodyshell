package i18n

import (
	"regexp"
	"sort"
	"strings"
	"testing"
)

func sorted(m map[string]bool) []string {
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}

func TestBothCataloguesHoldTheSameKeys(t *testing.T) {
	missing, orphan := map[string]bool{}, map[string]bool{}
	for k := range en {
		if _, ok := fr[k]; !ok {
			missing[k] = true
		}
	}
	for k := range fr {
		if _, ok := en[k]; !ok {
			orphan[k] = true
		}
	}
	for _, k := range sorted(missing) {
		t.Errorf("%q has no French text in the catalogues", k)
	}
	for _, k := range sorted(orphan) {
		t.Errorf("%q has a French text but no English one", k)
	}
}

var verb = regexp.MustCompile(`%[-+# 0-9.]*[a-zA-Z%]`)

func TestTranslationsKeepTheirValues(t *testing.T) {
	for k, e := range en {
		if strings.TrimSpace(e) == "" || strings.TrimSpace(fr[k]) == "" {
			t.Errorf("%q has an empty text", k)
			continue
		}
		ev, fv := verb.FindAllString(e, -1), verb.FindAllString(fr[k], -1)
		if strings.Join(ev, " ") != strings.Join(fv, " ") {
			t.Errorf("%q: English has %v, French has %v", k, ev, fv)
		}
	}
}

func TestLanguageChoice(t *testing.T) {
	env := func(vars map[string]string) func(string) (string, bool) {
		return func(k string) (string, bool) { v, ok := vars[k]; return v, ok }
	}
	cases := []struct {
		setting string
		vars    map[string]string
		want    Lang
	}{
		{"en", map[string]string{"LANG": "fr_FR.UTF-8"}, EN},
		{"fr", map[string]string{"LANG": "en_US.UTF-8"}, FR},
		{"system", map[string]string{"LANG": "fr_FR.UTF-8"}, FR},
		{"system", map[string]string{"LC_ALL": "en_GB.UTF-8", "LANG": "fr_FR.UTF-8"}, EN},
		{"system", map[string]string{"LC_MESSAGES": "fr_CA", "LANG": "de_DE.UTF-8"}, FR},
		{"system", map[string]string{"LANG": "de_DE.UTF-8"}, EN},
		{"system", map[string]string{"LANG": "fr"}, FR},
	}
	for _, c := range cases {
		if got := Resolve(c.setting, env(c.vars)); got != c.want {
			t.Errorf("%s with %v: got %s, want %s", c.setting, c.vars, got, c.want)
		}
	}
}

func TestEnglishIsTheDefaultAndTheFallback(t *testing.T) {
	if For("de").Lang() != EN {
		t.Error("a language the app lacks gives English")
	}
	if got := For(FR).T("no.such.key"); got != "no.such.key" {
		t.Errorf("a missing key shows itself, got %q", got)
	}
	for k, text := range fr {
		if got := For(FR).T(k); got != text {
			t.Errorf("%q in French: got %q, want %q", k, got, text)
		}
		if got := For("de").T(k); got != en[k] {
			t.Errorf("%q in a language the app lacks: got %q, want the English %q", k, got, en[k])
		}
	}
}
