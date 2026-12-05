package ui

import (
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"bodyshell/internal/settings"
	"bodyshell/internal/theme"
)

// openAppearance opens the Appearance page with the focus on its first control.
func openAppearance(t *testing.T, m Model) Model {
	t.Helper()
	m = openPage(t, m, "page.appearance")
	if m.focus == onPane {
		m = press(m, "enter")
	}
	return m
}

func TestAChangedSettingIsFoundAtTheNextLaunch(t *testing.T) {
	dir := t.TempDir()
	m := openAppearance(t, launch(t, dir, 80, 24, testEnv))
	m = press(m, "right", "right") // System → Dark → Light
	contains(t, m, "light · English")

	// The file is written at once and holds the new value.
	path := filepath.Join(dir, settings.FileName)
	text, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("settings.toml was not written: %v", err)
	}
	if !strings.Contains(string(text), `theme = "light"`) {
		t.Fatalf("settings.toml:\n%s", text)
	}
	if got := settings.Load(path); got.Theme != "light" {
		t.Fatalf("read back %+v", got)
	}

	// A new launch, as after quitting, starts with it.
	m = launch(t, dir, 80, 24, testEnv)
	if m.c.Settings.Theme != "light" || m.c.Dark() {
		t.Fatal("the light theme is back at the next launch")
	}
	contains(t, m, "light · English")
}

func TestTheVariablePointsTheAppAtAnotherFolder(t *testing.T) {
	dir := t.TempDir()
	got, err := settings.Dir(AppSlug, func(k string) (string, bool) {
		if k == settings.EnvConfigDir {
			return dir, true
		}
		return "", false
	})
	if err != nil || got != dir {
		t.Fatalf("got %q, %v", got, err)
	}
	m := openAppearance(t, launch(t, got, 120, 40, testEnv))
	contains(t, m, settings.EnvConfigDir+" points the app at another folder.")
	m = press(m, "down", "down", "right")
	if s := settings.Load(filepath.Join(dir, settings.FileName)); s.Symbols != "ascii" {
		t.Fatalf("the change lands in the folder the variable names: %+v", s)
	}
}

func TestTheLanguageChangesAtOnceAndIsKept(t *testing.T) {
	dir := t.TempDir()
	m := openAppearance(t, launch(t, dir, 80, 24, testEnv))
	m = press(m, "down", "enter") // open the language list
	contains(t, m, "English", "Français")
	m = press(m, "down", "down", "enter")
	contains(t, m, "sombre · Français", "Accueil", "Apparence", "Langue", "Thème")
	lacks(t, m, "Theme")
	if s := settings.Load(filepath.Join(dir, settings.FileName)); s.Language != "fr" {
		t.Fatalf("language not saved: %+v", s)
	}
	m = launch(t, dir, 80, 24, testEnv)
	contains(t, m, "Bienvenue dans "+AppName, "Pour commencer")
	m = press(m, "?")
	contains(t, m, "Touches", "Échap")
}

func TestEnglishIsTheDefaultAndSystemFollowsLang(t *testing.T) {
	m := launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"LANG": "de_DE.UTF-8"}))
	contains(t, m, "Welcome to "+AppName)
	m = launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"LANG": "fr_FR.UTF-8"}))
	contains(t, m, "Bienvenue dans "+AppName, "sombre · Français")
}

func TestTheLanguageListClosesWithEsc(t *testing.T) {
	m := openAppearance(t, start(t, 80, 24))
	m = press(m, "down", "enter")
	if !m.pages[m.current].(*appearance).dropOpen {
		t.Fatal("Enter opens the list")
	}
	m = press(m, "esc")
	if m.pages[m.current].(*appearance).dropOpen || m.focus != onContent {
		t.Fatal("Esc closes the list and keeps the focus on the page")
	}
	m = press(m, "left")
	if m.c.Settings.Language != "fr" {
		t.Fatalf("← goes round the choices, from System to Français: got %q", m.c.Settings.Language)
	}
	m = press(m, "right", "right")
	if m.c.Settings.Language != "en" {
		t.Fatalf("→ goes to the next choice: got %q", m.c.Settings.Language)
	}
}

func TestASCIISymbols(t *testing.T) {
	m := openAppearance(t, start(t, 80, 24))
	m = press(m, "down", "down", "right")
	lacks(t, m, "┌", "│", "▸", "↑↓", "•")
	contains(t, m, "+- Pages ", "| > Appearance", "(*) ASCII", "Up/Down move")
	checkSize(t, m, 80, 24)

	m = launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{theme.EnvASCII: "1"}))
	lacks(t, m, "┌", "▸")
	m = openAppearance(t, m)
	contains(t, m, "ASCII stays on here")

	m = launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"LANG": "C"}))
	if runtime.GOOS != "windows" && (!m.c.ForcedASCII || strings.Contains(screen(m), "┌")) {
		t.Fatal("a terminal without UTF-8 draws in ASCII")
	}
}

func TestRestoreTheDefaultsKeepsTheLanguageAndThePane(t *testing.T) {
	dir := t.TempDir()
	m := openAppearance(t, launch(t, dir, 80, 24, testEnv))
	m = press(m, "right")                                  // theme: dark
	m = press(m, "down", "enter", "down", "down", "enter") // language: Français
	m = press(m, "down", "right")                          // symbols: ASCII
	m.c.Settings.Pane = false
	m = press(m, "down", "enter") // Restore the defaults
	s := m.c.Settings
	if s.Theme != "system" || s.Symbols != "unicode" {
		t.Fatalf("theme and symbols go back to their defaults: %+v", s)
	}
	if s.Language != "fr" || s.Pane {
		t.Fatalf("the language and the pane stay: %+v", s)
	}
	contains(t, m, "Valeurs par défaut rétablies.")
	if got := settings.Load(filepath.Join(dir, settings.FileName)); got != s {
		t.Fatalf("the file holds %+v, want %+v", got, s)
	}
}

func TestAFileThatCannotBeWrittenIsSaid(t *testing.T) {
	dir := t.TempDir()
	blocker := filepath.Join(dir, "file")
	if err := os.WriteFile(blocker, nil, 0o644); err != nil {
		t.Fatal(err)
	}
	// The settings folder would have to be inside a file: writing fails.
	m := openAppearance(t, launch(t, filepath.Join(blocker, "app"), 80, 24, testEnv))
	m = press(m, "right")
	if m.c.SaveErr == nil {
		t.Fatal("the failure is recorded")
	}
	if !m.c.Toast.Visible() || !strings.Contains(m.c.Toast.Text(), "could not be saved") {
		t.Fatalf("a notification says so: %q", m.c.Toast.Text())
	}
	if !m.c.Dark() || m.c.Settings.Theme != "dark" {
		t.Fatal("the change still holds for this run")
	}
}
