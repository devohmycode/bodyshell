package i18n

import (
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"testing"
)

// usedKeys reads the Go files of the module (tests and catalogues aside) and returns every key passed as a literal
// to T, Tf or Key, with the file that uses it.
func usedKeys(t *testing.T) map[string]string {
	t.Helper()
	root, err := filepath.Abs(filepath.Join("..", ".."))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(root, "go.mod")); err != nil {
		t.Fatalf("the module's root is not two folders up: %v", err)
	}
	call := regexp.MustCompile(`\b(?:T|Tf|Key)\(\s*"([^"]+)"`)
	used := map[string]string{}
	err = filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		name := d.Name()
		if d.IsDir() && (strings.HasPrefix(name, ".") && path != root || name == "vendor") {
			return filepath.SkipDir
		}
		if d.IsDir() || !strings.HasSuffix(name, ".go") || strings.HasSuffix(name, "_test.go") {
			return nil
		}
		if filepath.Dir(path) == filepath.Join(root, "internal", "i18n") && (name == "en.go" || name == "fr.go") {
			return nil
		}
		text, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		for _, m := range call.FindAllStringSubmatch(string(text), -1) {
			rel, _ := filepath.Rel(root, path)
			used[m[1]] = rel
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(used) == 0 {
		t.Fatal("no key found in the code; has the way texts are looked up changed?")
	}
	return used
}

func sorted(m map[string]bool) []string {
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}

func TestEveryTextOfTheInterfaceExistsInBothLanguages(t *testing.T) {
	for key, used := range usedKeys(t) {
		if _, ok := en[key]; !ok {
			t.Errorf("%q (used in %s) has no English text in en.go", key, used)
		}
		if _, ok := fr[key]; !ok {
			t.Errorf("%q (used in %s) has no French text in fr.go", key, used)
		}
	}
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
		t.Errorf("%q has no French text in fr.go", k)
	}
	for _, k := range sorted(orphan) {
		t.Errorf("%q is in fr.go but not in en.go", k)
	}
}

func TestNoTextIsLeftUnused(t *testing.T) {
	used := usedKeys(t)
	unused := map[string]bool{}
	for k := range en {
		if _, ok := used[k]; !ok {
			unused[k] = true
		}
	}
	for _, k := range sorted(unused) {
		t.Errorf("%q is in the catalogues but no code uses it", k)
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
	if got := For(FR).Tf("home.title", "X"); got != "Bienvenue dans X" {
		t.Errorf("got %q", got)
	}
}
