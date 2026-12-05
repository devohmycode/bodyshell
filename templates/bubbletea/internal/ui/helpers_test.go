package ui

import (
	"path/filepath"
	"strings"
	"testing"

	tea "charm.land/bubbletea/v2"
	"charm.land/lipgloss/v2"
	"github.com/charmbracelet/x/ansi"

	"bodyshell/internal/settings"
)

// testEnv is a terminal with truecolor, UTF-8 and English, whatever the machine running the tests says.
var testEnv = map[string]string{"LANG": "en_US.UTF-8", "TERM": "xterm-256color", "COLORTERM": "truecolor"}

// withEnv is testEnv with some variables changed; an empty value removes the variable.
func withEnv(changes map[string]string) map[string]string {
	out := map[string]string{}
	for k, v := range testEnv {
		out[k] = v
	}
	for k, v := range changes {
		if v == "" {
			delete(out, k)
		} else {
			out[k] = v
		}
	}
	return out
}

// launch starts the app as main does, with its settings in dir, and gives it a terminal of w × h cells.
func launch(t *testing.T, dir string, w, h int, vars map[string]string) Model {
	t.Helper()
	path := filepath.Join(dir, settings.FileName)
	lookup := func(k string) (string, bool) { v, ok := vars[k]; return v, ok }
	m := New(NewContext(settings.Load(path), path, lookup))
	return send(m, tea.WindowSizeMsg{Width: w, Height: h})
}

// start is launch with a fresh settings folder and the test terminal.
func start(t *testing.T, w, h int) Model {
	t.Helper()
	return launch(t, t.TempDir(), w, h, testEnv)
}

// send gives the model messages one after the other, as the program would.
func send(m Model, msgs ...tea.Msg) Model {
	for _, msg := range msgs {
		next, _ := m.Update(msg)
		m = next.(Model)
	}
	return m
}

// press turns key names ("down", "ctrl+b", "q", "shift+tab") into key presses and sends them.
func press(m Model, keys ...string) Model {
	for _, k := range keys {
		m = send(m, key(k))
	}
	return m
}

func key(name string) tea.KeyPressMsg {
	named := map[string]rune{
		"up": tea.KeyUp, "down": tea.KeyDown, "left": tea.KeyLeft, "right": tea.KeyRight,
		"enter": tea.KeyEnter, "esc": tea.KeyEscape, "tab": tea.KeyTab, "space": tea.KeySpace,
		"home": tea.KeyHome, "end": tea.KeyEnd, "pgup": tea.KeyPgUp, "pgdown": tea.KeyPgDown,
		"backspace": tea.KeyBackspace,
	}
	var mod tea.KeyMod
	switch {
	case strings.HasPrefix(name, "ctrl+"):
		mod, name = tea.ModCtrl, strings.TrimPrefix(name, "ctrl+")
	case strings.HasPrefix(name, "shift+"):
		mod, name = tea.ModShift, strings.TrimPrefix(name, "shift+")
	}
	if code, ok := named[name]; ok {
		k := tea.KeyPressMsg{Code: code, Mod: mod}
		if code == tea.KeySpace {
			k.Text = " "
		}
		return k
	}
	r := []rune(name)[0]
	if mod != 0 {
		return tea.KeyPressMsg{Code: r, Mod: mod}
	}
	return tea.KeyPressMsg{Code: r, Text: name}
}

// typeText sends each character of a text as a key press.
func typeText(m Model, text string) Model {
	for _, r := range text {
		m = send(m, tea.KeyPressMsg{Code: r, Text: string(r)})
	}
	return m
}

// screen is what the terminal shows, without colours.
func screen(m Model) string { return ansi.Strip(m.View().Content) }

func screenLines(m Model) []string { return strings.Split(screen(m), "\n") }

// openPage opens the page with this title key through its number key, as a user would.
func openPage(t *testing.T, m Model, title string) Model {
	t.Helper()
	for i, p := range m.pages {
		if p.Title() == title {
			return press(m, string(rune('1'+i)))
		}
	}
	t.Fatalf("no page %q", title)
	return m
}

// checkSize fails when the screen is not exactly w × h cells.
func checkSize(t *testing.T, m Model, w, h int) {
	t.Helper()
	lines := screenLines(m)
	if len(lines) != h {
		t.Fatalf("%d lines, want %d:\n%s", len(lines), h, screen(m))
	}
	for i, l := range lines {
		if got := lipgloss.Width(l); got != w {
			t.Fatalf("line %d is %d cells wide, want %d: %q", i+1, got, w, l)
		}
	}
}

func contains(t *testing.T, m Model, parts ...string) {
	t.Helper()
	s := screen(m)
	for _, p := range parts {
		if !strings.Contains(s, p) {
			t.Errorf("the screen lacks %q:\n%s", p, s)
		}
	}
}

func lacks(t *testing.T, m Model, parts ...string) {
	t.Helper()
	s := screen(m)
	for _, p := range parts {
		if strings.Contains(s, p) {
			t.Errorf("the screen still shows %q:\n%s", p, s)
		}
	}
}
