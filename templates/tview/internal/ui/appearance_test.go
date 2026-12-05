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
func openAppearance(a *app) (*app, *appearance) {
	a.t.Helper()
	a.openPage("page.appearance")
	if a.onPane() {
		a.press("enter")
	}
	return a, get(a, a.shell.page).(*appearance)
}

func setting(a *app) settings.Settings {
	a.t.Helper()
	return get(a, func() settings.Settings { return a.shell.c.Settings })
}

func TestAChangedSettingIsFoundAtTheNextLaunch(t *testing.T) {
	dir := t.TempDir()
	a, _ := openAppearance(launch(t, dir, 80, 24, testEnv))
	a.press("right", "right") // System → Dark → Light
	a.contains("light · English", "( ) System   ( ) Dark   (•) Light")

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
	a.press("q")

	// A new launch, as after quitting, starts with it.
	a = launch(t, dir, 80, 24, testEnv)
	if setting(a).Theme != "light" || get(a, a.shell.c.Dark) {
		t.Fatal("the light theme is back at the next launch")
	}
	a.contains("light · English")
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
	a, _ := openAppearance(launch(t, got, 120, 40, testEnv))
	a.contains(settings.EnvConfigDir + " points the app at another folder.")
	a.press("down", "down", "right")
	if s := settings.Load(filepath.Join(dir, settings.FileName)); s.Symbols != "ascii" {
		t.Fatalf("the change lands in the folder the variable names: %+v", s)
	}
}

func TestTheLanguageChangesAtOnceAndIsKept(t *testing.T) {
	dir := t.TempDir()
	a, page := openAppearance(launch(t, dir, 80, 24, testEnv))
	a.press("down", "enter") // open the language list
	if !get(a, page.language.IsOpen) {
		t.Fatal("Enter opens the list")
	}
	a.contains("English", "Français", "Enter choose", "Esc close")
	a.press("down", "down", "enter")
	a.contains("sombre · Français", "Accueil", "Apparence", "Langue", "Thème", "[ Français ")
	a.lacks("Theme")
	if get(a, page.language.IsOpen) {
		t.Fatal("choosing closes the list")
	}
	if s := settings.Load(filepath.Join(dir, settings.FileName)); s.Language != "fr" {
		t.Fatalf("language not saved: %+v", s)
	}
	a.press("q")

	a = launch(t, dir, 80, 24, testEnv)
	a.contains("Bienvenue dans "+AppName, "Pour commencer")
	a.press("?")
	a.contains("Touches", "Échap")
}

func TestEnglishIsTheDefaultAndSystemFollowsLang(t *testing.T) {
	a := launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"LANG": "de_DE.UTF-8"}))
	a.contains("Welcome to " + AppName)
	a.stop()
	a = launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"LANG": "fr_FR.UTF-8"}))
	a.contains("Bienvenue dans "+AppName, "sombre · Français")
}

func TestTheLanguageListClosesWithEsc(t *testing.T) {
	a, page := openAppearance(start(t, 80, 24))
	a.press("down", "space")
	if !get(a, page.language.IsOpen) {
		t.Fatal("Space opens the list too")
	}
	a.press("j", "esc")
	if get(a, page.language.IsOpen) || !get(a, page.language.HasFocus) {
		t.Fatal("Esc closes the list and keeps the focus on the setting")
	}
	if setting(a).Language != "system" {
		t.Fatal("Esc leaves the choice as it was")
	}
	a.press("left")
	if setting(a).Language != "fr" {
		t.Fatalf("← goes round the choices, from System to Français: got %q", setting(a).Language)
	}
	a.press("right", "right")
	if setting(a).Language != "en" {
		t.Fatalf("→ goes to the next choice: got %q", setting(a).Language)
	}

	// Tab closes the list and moves on; the shell's keys work while it is open.
	a.press("enter", "tab")
	if get(a, page.language.IsOpen) || !get(a, page.symbols.HasFocus) {
		t.Fatal("Tab closes the list and goes to the next control")
	}
	a.press("shift+tab", "enter", "1")
	if get(a, page.language.IsOpen) || get(a, func() int { return a.shell.current }) != 0 {
		t.Fatal("a page number closes the list and opens the page")
	}
}

func TestTheLanguageListOpensInsideThePage(t *testing.T) {
	a, _ := openAppearance(start(t, 60, 20))
	a.press("down", "enter")
	x, y := a.find("[ System ")
	lines := a.lines()
	for i, name := range []string{"System", "English", "Français"} {
		if row := []rune(lines[y+1+i]); !strings.HasPrefix(string(row[x:]), "  "+name) {
			t.Errorf("the list opens under the field, %s on its row %d: %q", name, i+1, string(row))
		}
	}
	a.checkShell(60, 20)

	// With the mouse: a click opens the list, a second one takes an option.
	a.press("esc")
	a.click(x+2, y)
	a.contains("  English")
	a.click(x+3, y+2)
	if setting(a).Language != "en" {
		t.Fatalf("a click on an option takes it, got %q", setting(a).Language)
	}
}

func TestASCIISymbols(t *testing.T) {
	a, _ := openAppearance(start(t, 80, 24))
	a.press("down", "down", "right")
	a.lacks("┌", "│", "▸", "↑↓", "•", "▾", "…", "›", "·")
	a.contains("+- Pages ", "| > Appearance", "(*) ASCII", "Up/Down move", "[ System               v ]")
	a.checkShell(80, 24)
	a.press("?")
	a.contains("+ Keys ", "Up/Down, k j", "1 ... 9")
	a.stop()

	a = launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{theme.EnvASCII: "1"}))
	a.lacks("┌", "▸")
	a, _ = openAppearance(a)
	a.contains("ASCII stays on here")
	a.stop()

	a = launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"LANG": "C"}))
	forced := get(a, func() bool { return a.shell.c.ForcedASCII })
	if runtime.GOOS != "windows" && (!forced || strings.Contains(a.text(), "┌")) {
		t.Fatal("a terminal without UTF-8 draws in ASCII")
	}
}

func TestRestoreTheDefaultsKeepsTheLanguageAndThePane(t *testing.T) {
	dir := t.TempDir()
	a, _ := openAppearance(launch(t, dir, 80, 24, testEnv))
	a.press("right")                                  // theme: dark
	a.press("down", "enter", "down", "down", "enter") // language: Français
	a.press("down", "right")                          // symbols: ASCII
	a.do(func() { a.shell.c.Settings.Pane = false })
	a.press("down", "enter") // Restore the defaults
	s := setting(a)
	if s.Theme != "system" || s.Symbols != "unicode" {
		t.Fatalf("theme and symbols go back to their defaults: %+v", s)
	}
	if s.Language != "fr" || s.Pane {
		t.Fatalf("the language and the pane stay: %+v", s)
	}
	a.contains("Valeurs par défaut rétablies.")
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
	a, _ := openAppearance(launch(t, filepath.Join(blocker, "app"), 120, 40, testEnv))
	a.press("right")
	if get(a, func() error { return a.shell.c.SaveErr }) == nil {
		t.Fatal("the failure is recorded")
	}
	a.contains("The settings could not be saved", "Not saved:")
	if !get(a, a.shell.c.Dark) || setting(a).Theme != "dark" {
		t.Fatal("the change still holds for this run")
	}
	a.expire()
	a.lacks("The settings could not be saved")
}
