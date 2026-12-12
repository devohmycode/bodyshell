package i18n

import (
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

// usedKeys reads the Go files of the module (tests aside) and returns every key passed as a literal to T, Tf or
// Key, with the file that uses it.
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

func TestEveryTextOfTheInterfaceExistsInBothLanguages(t *testing.T) {
	for key, used := range usedKeys(t) {
		if _, ok := en[key]; !ok {
			t.Errorf("%q (used in %s) has no English text in the catalogues", key, used)
		}
		if _, ok := fr[key]; !ok {
			t.Errorf("%q (used in %s) has no French text in the catalogues", key, used)
		}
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

func TestTheWelcomeTakesTheAppsName(t *testing.T) {
	if got := For(FR).Tf("home.title", "X"); got != "Bienvenue dans X" {
		t.Errorf("got %q", got)
	}
}
