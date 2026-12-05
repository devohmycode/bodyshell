package settings

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestAMissingFileGivesTheDefaults(t *testing.T) {
	got := Load(filepath.Join(t.TempDir(), FileName))
	if got != Defaults() {
		t.Fatalf("got %+v, want the defaults", got)
	}
	if got.Theme != "system" || got.Language != "system" || got.Symbols != "unicode" || !got.Pane {
		t.Fatalf("defaults differ from docs/tui-shell.md: %+v", got)
	}
}

func TestSavedSettingsAreReadBack(t *testing.T) {
	path := filepath.Join(t.TempDir(), "nested", FileName)
	want := Settings{Theme: "light", Language: "fr", Symbols: "ascii", Pane: false}
	if err := Save(path, want); err != nil {
		t.Fatal(err)
	}
	if got := Load(path); got != want {
		t.Fatalf("got %+v, want %+v", got, want)
	}
	text, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	for _, line := range []string{`theme = "light"`, `language = "fr"`, `symbols = "ascii"`, `pane = false`} {
		if !strings.Contains(string(text), line) {
			t.Errorf("settings.toml lacks %s:\n%s", line, text)
		}
	}
	entries, _ := os.ReadDir(filepath.Dir(path))
	if len(entries) != 1 {
		t.Errorf("the folder should hold settings.toml only, it holds %d files", len(entries))
	}
}

func TestUnknownValuesFallBackToTheirDefault(t *testing.T) {
	path := filepath.Join(t.TempDir(), FileName)
	text := "theme = \"purple\"\nlanguage = \"fr\"\nsymbols = 3\npane = \"yes\"\nother = 1\n"
	if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
		t.Fatal(err)
	}
	got := Load(path)
	want := Defaults()
	want.Language = "fr"
	if got != want {
		t.Fatalf("got %+v, want %+v", got, want)
	}
}

func TestAnUnreadableFileGivesTheDefaults(t *testing.T) {
	path := filepath.Join(t.TempDir(), FileName)
	if err := os.WriteFile(path, []byte("theme = \"dark\nthis is not toml"), 0o644); err != nil {
		t.Fatal(err)
	}
	if got := Load(path); got != Defaults() {
		t.Fatalf("got %+v, want the defaults", got)
	}
}

func TestTheVariablePointsAtAnotherFolder(t *testing.T) {
	dir := t.TempDir()
	got, err := Dir("app", func(k string) (string, bool) {
		if k == EnvConfigDir {
			return dir, true
		}
		return "", false
	})
	if err != nil || got != dir {
		t.Fatalf("got %q, %v; want %q", got, err, dir)
	}
	got, err = Dir("app", func(string) (string, bool) { return "", false })
	if err == nil && filepath.Base(got) != "app" {
		t.Fatalf("without the variable the folder is named after the app, got %q", got)
	}
}

func TestSaveRefusesUnknownValues(t *testing.T) {
	s := Defaults()
	s.Theme = "purple"
	if err := Save(filepath.Join(t.TempDir(), FileName), s); err == nil {
		t.Fatal("an unknown value must not be written")
	}
}
