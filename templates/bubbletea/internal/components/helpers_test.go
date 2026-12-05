package components

import (
	"strings"
	"testing"

	tea "charm.land/bubbletea/v2"
	"github.com/charmbracelet/x/ansi"

	"bodyshell/internal/theme"
)

// dark is the dark theme in truecolor with Unicode symbols; ascii the same with ASCII symbols.
var (
	dark  = theme.New(true, theme.TrueColor, theme.SymbolsFor(false))
	ascii = theme.New(true, theme.TrueColor, theme.SymbolsFor(true))
)

func press(name string) tea.KeyPressMsg {
	named := map[string]rune{
		"up": tea.KeyUp, "down": tea.KeyDown, "left": tea.KeyLeft, "right": tea.KeyRight,
		"enter": tea.KeyEnter, "esc": tea.KeyEscape, "tab": tea.KeyTab, "space": tea.KeySpace,
		"home": tea.KeyHome, "end": tea.KeyEnd, "backspace": tea.KeyBackspace,
	}
	if code, ok := named[name]; ok {
		if code == tea.KeySpace {
			return tea.KeyPressMsg{Code: code, Text: " "}
		}
		return tea.KeyPressMsg{Code: code}
	}
	r := []rune(name)[0]
	return tea.KeyPressMsg{Code: r, Text: name}
}

func plain(s string) string { return ansi.Strip(s) }

func has(t *testing.T, view string, parts ...string) {
	t.Helper()
	s := plain(view)
	for _, p := range parts {
		if !strings.Contains(s, p) {
			t.Errorf("the view lacks %q:\n%s", p, s)
		}
	}
}

func widthAtMost(t *testing.T, view string, w int) {
	t.Helper()
	for _, l := range strings.Split(view, "\n") {
		if Width(l) > w {
			t.Errorf("a line is %d cells wide, %d at most: %q", Width(l), w, plain(l))
		}
	}
}
