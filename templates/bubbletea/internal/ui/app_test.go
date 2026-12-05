package ui

import (
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"testing"

	tea "charm.land/bubbletea/v2"
	"charm.land/lipgloss/v2"

	"bodyshell/internal/components"
	"bodyshell/internal/settings"
)

func TestTheShellFitsIn80By24(t *testing.T) {
	m := start(t, 80, 24)
	checkSize(t, m, 80, 24)
	lines := screenLines(m)
	if !strings.HasPrefix(lines[0], " "+AppMark+" "+AppName+"  ›  Home") || !strings.HasSuffix(lines[0], "dark · English ") {
		t.Errorf("header: %q", lines[0])
	}
	if !strings.HasPrefix(lines[1], "┌─ Pages ──────────┐┌───") {
		t.Errorf("the pane is 20 columns wide with its title: %q", lines[1])
	}
	if !strings.HasPrefix(lines[3], "│ ▸ Home           ││ Welcome to "+AppName) {
		t.Errorf("current page and welcome: %q", lines[3])
	}
	if got := strings.TrimRight(lines[23], " "); got != " ↑↓ move  Enter open  Tab focus  Ctrl+B pane  ? help  q quit" {
		t.Errorf("status bar: %q", got)
	}
	contains(t, m, "Getting started", "┌ App shell ", "┌ Adjustable theme ", "Appearance", "About")
	if strings.Contains(screen(m), "┃") {
		t.Error("the Home page fits without scrolling at 80 × 24")
	}
}

func TestEveryPageFitsIn80By24And120By40(t *testing.T) {
	for _, size := range [][2]int{{80, 24}, {120, 40}, {60, 20}} {
		m := start(t, size[0], size[1])
		for i := range m.pages {
			m = press(m, strconv.Itoa(i+1))
			checkSize(t, m, size[0], size[1])
			m = press(m, "?")
			checkSize(t, m, size[0], size[1])
			m = press(m, "esc")
		}
	}
}

func TestTheAppearancePageAt120By40(t *testing.T) {
	m := openPage(t, start(t, 120, 40), "page.appearance")
	checkSize(t, m, 120, 40)
	lines := screenLines(m)
	if !strings.HasSuffix(lines[0], "dark · English · truecolor ") {
		t.Errorf("the header shows the colour depth on Appearance: %q", lines[0])
	}
	if !strings.HasPrefix(lines[1], "┌─ Pages ────────────────┐┌") {
		t.Errorf("the pane is 26 columns wide at 120: %q", lines[1])
	}
	want := []string{
		"│ ▸ Appearance           ││",
		"││ Theme                        (•) System   ( ) Dark   ( ) Light",
		"││ Language                     [ System               ▾ ]",
		"││ Symbols                      (•) Unicode  ( ) ASCII",
		"││ Colours                      truecolor (from COLORTERM)",
		"││ Settings file                ",
		"││ [ Restore the defaults ]",
	}
	s := screen(m)
	for _, w := range want {
		if !strings.Contains(s, w) {
			t.Errorf("the screen lacks %q:\n%s", w, s)
		}
	}
	m = press(m, "enter")
	if got := strings.TrimRight(screenLines(m)[39], " "); got != " ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+B pane  ? help  q quit" {
		t.Errorf("status bar: %q", got)
	}
}

func TestBelow60By20OnlyAMessageShows(t *testing.T) {
	for _, size := range [][2]int{{59, 20}, {60, 19}, {30, 8}} {
		m := start(t, size[0], size[1])
		checkSize(t, m, size[0], size[1])
		contains(t, m, "The terminal is too small")
		lacks(t, m, "Pages")
	}
	m := start(t, 59, 20)
	contains(t, m, "(60 × 20 at least)")
	m = send(m, tea.WindowSizeMsg{Width: 60, Height: 20})
	checkSize(t, m, 60, 20)
	lacks(t, m, "too small")
	contains(t, m, "Welcome to "+AppName)
}

func TestResizingRedrawsAtOnce(t *testing.T) {
	m := start(t, 80, 24)
	m = send(m, tea.WindowSizeMsg{Width: 120, Height: 40})
	checkSize(t, m, 120, 40)
	m = send(m, tea.WindowSizeMsg{Width: 100, Height: 30})
	checkSize(t, m, 100, 30)
}

func TestThePaneFoldsByItselfBelow70Columns(t *testing.T) {
	m := start(t, 69, 24)
	lacks(t, m, "Pages")
	if m.focus != onContent {
		t.Error("with the pane folded the content has the focus")
	}
	m = send(m, tea.WindowSizeMsg{Width: 70, Height: 24})
	contains(t, m, "┌─ Pages ")
}

func TestCtrlBFoldsThePaneAndTheChoiceIsKept(t *testing.T) {
	dir := t.TempDir()
	m := launch(t, dir, 80, 24, testEnv)
	m = press(m, "ctrl+b")
	lacks(t, m, "Pages")
	checkSize(t, m, 80, 24)
	if got := settings.Load(filepath.Join(dir, settings.FileName)); got.Pane {
		t.Fatal("settings.toml should say pane = false")
	}
	m = launch(t, dir, 80, 24, testEnv)
	lacks(t, m, "Pages")
	m = press(m, "ctrl+b")
	contains(t, m, "┌─ Pages ")

	// Below 70 columns Ctrl+B brings the folded pane back for this run.
	m = launch(t, t.TempDir(), 64, 24, testEnv)
	lacks(t, m, "Pages")
	m = press(m, "ctrl+b")
	contains(t, m, "┌─ Pages ")
}

func TestTheKeyboardMovesThroughThePages(t *testing.T) {
	m := start(t, 80, 24)
	last := len(m.pages) - 1
	m = press(m, "down")
	if m.cursor != 1 || m.current != 0 {
		t.Fatalf("↓ moves the cursor only: cursor %d, page %d", m.cursor, m.current)
	}
	m = press(m, "j", "j", "j", "j", "j")
	if m.cursor != last {
		t.Fatalf("the cursor stops on the last page, got %d", m.cursor)
	}
	m = press(m, "k", "up", "home", "enter")
	if m.current != 0 || m.focus != onContent {
		t.Fatalf("Enter opens the page and enters it: page %d, focus %d", m.current, m.focus)
	}
	m = press(m, "esc")
	if m.focus != onPane {
		t.Fatal("Esc goes back to the pane")
	}
	m = press(m, "end", "space")
	if m.current != last {
		t.Fatalf("Space opens the page too, got %d", m.current)
	}
	contains(t, m, "About", "Version", Version, "Licences")
	m = press(m, "1")
	if m.current != 0 {
		t.Fatal("1 opens the first page")
	}
}

func TestTabMovesTheFocusBetweenThePaneAndTheContent(t *testing.T) {
	m := start(t, 80, 24)
	m = press(m, "tab")
	if m.focus != onContent {
		t.Fatal("Tab goes into the content")
	}
	contains(t, m, "Esc back")
	m = press(m, "tab")
	if m.focus != onPane {
		t.Fatal("Home has no control: the next Tab goes back to the pane")
	}
	m = openPage(t, m, "page.appearance")
	m = press(m, "tab", "tab", "tab", "tab")
	if p := m.pages[m.current].(*appearance); m.focus != onContent || p.focus != rowRestore {
		t.Fatalf("Tab goes from control to control, got %d", p.focus)
	}
	m = press(m, "tab")
	if m.focus != onPane {
		t.Fatal("after the last control Tab goes back to the pane")
	}
	m = press(m, "shift+tab")
	if p := m.pages[m.current].(*appearance); p.focus != rowRestore {
		t.Fatal("Shift+Tab comes back on the last control")
	}
}

func TestHelpShowsEveryKeyAndEscClosesIt(t *testing.T) {
	m := start(t, 80, 24)
	m = press(m, "?")
	contains(t, m, "┌ Keys ", "Ctrl+B", "Tab, Shift+Tab", "q, Ctrl+C", "1 … 9", "[ Close ]", "Esc close")
	checkSize(t, m, 80, 24)
	m = press(m, "esc")
	lacks(t, m, "┌ Keys ")
}

func quits(t *testing.T, m Model, k string) bool {
	t.Helper()
	_, cmd := m.Update(key(k))
	if cmd == nil {
		return false
	}
	_, ok := cmd().(tea.QuitMsg)
	return ok
}

func TestQAndCtrlCQuit(t *testing.T) {
	m := start(t, 80, 24)
	if !quits(t, m, "q") || !quits(t, m, "ctrl+c") {
		t.Fatal("q and Ctrl+C quit")
	}
	if quits(t, m, "x") {
		t.Fatal("another key does not quit")
	}
}

func TestTheContentScrollsAndKeepsTheFocusInView(t *testing.T) {
	m := openPage(t, start(t, 60, 20), "page.appearance")
	if m.focus != onContent {
		t.Fatal("the pane is folded at 60 columns")
	}
	lacks(t, m, "[ Restore the defaults ]")
	m = press(m, "down", "down", "down")
	contains(t, m, "[ Restore the defaults ]")
	m = press(m, "up", "up", "up")
	contains(t, m, "Theme")
	checkSize(t, m, 60, 20)

	m = start(t, 60, 20)
	m = openPage(t, m, "page.about")
	m = press(m, "tab")
	before := m.scroll
	m = press(m, "pgdown")
	if m.scroll <= before && len(m.pages[m.current].View(m.c, m.pageWidth()).Lines) > m.rows() {
		t.Fatal("PgDn scrolls a long page")
	}
}

func TestTheMouseOpensAPageAndScrolls(t *testing.T) {
	m := start(t, 80, 24)
	idx := len(m.pages) - 1
	m = send(m, tea.MouseClickMsg{X: 4, Y: 3 + idx, Button: tea.MouseLeft})
	if m.current != idx {
		t.Fatalf("a click on the pane opens the page, got %d", m.current)
	}
	m = send(m, tea.MouseWheelMsg{X: 40, Y: 10, Button: tea.MouseWheelDown})
	checkSize(t, m, 80, 24)
}

var sgr = regexp.MustCompile("\x1b\\[([0-9;:]*)m")

// colourCodes lists the colour parameters of the escape sequences of a text.
func colourCodes(s string) []string {
	var out []string
	for _, m := range sgr.FindAllStringSubmatch(s, -1) {
		for _, p := range strings.FieldsFunc(m[1], func(r rune) bool { return r == ';' || r == ':' }) {
			n, _ := strconv.Atoi(p)
			if (n >= 30 && n <= 49) || (n >= 90 && n <= 107) {
				out = append(out, p)
			}
		}
	}
	return out
}

func TestNoColorTurnsEveryColourOff(t *testing.T) {
	m := launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"NO_COLOR": "1"}))
	m = send(m, backgroundTimeoutMsg{})
	for i := range m.pages {
		m = press(m, strconv.Itoa(i+1), "tab")
		v := m.View()
		if codes := colourCodes(v.Content); len(codes) > 0 {
			t.Fatalf("page %d draws colours under NO_COLOR: %v", i+1, codes)
		}
		if v.BackgroundColor != nil {
			t.Fatal("NO_COLOR keeps the terminal's background")
		}
		m = press(m, "esc")
	}
	if !strings.Contains(m.View().Content, "\x1b[7m") && !strings.Contains(m.View().Content, ";7m") {
		t.Error("the pane's cursor row is shown in reverse video")
	}
}

func TestColoursFollowTheDepth(t *testing.T) {
	cases := []struct {
		vars map[string]string
		want string
	}{
		{withEnv(nil), "38;2;121;180;207"},                                   // the dark accent, #79b4cf
		{withEnv(map[string]string{"COLORTERM": ""}), "38;5;110"},            // its 256-colour fallback
		{withEnv(map[string]string{"COLORTERM": "", "TERM": "xterm"}), "36"}, // cyan
	}
	for _, c := range cases {
		m := launch(t, t.TempDir(), 80, 24, c.vars)
		s := m.View().Content
		found := strings.Contains(s, c.want)
		if len(c.want) == 2 {
			found = slices.Contains(colourCodes(s), c.want)
		}
		if !found {
			t.Errorf("%v: the accent %q is missing", c.vars, c.want)
		}
	}
	m := launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"COLORTERM": "", "TERM": "xterm"}))
	m = send(m, backgroundTimeoutMsg{})
	if bg, _ := m.c.Theme.ScreenColors(); bg != nil || m.View().BackgroundColor != nil {
		t.Error("16 colours keep the terminal's background")
	}
}

func TestTheBackgroundIsPaintedOnceTheTerminalAnswered(t *testing.T) {
	m := start(t, 80, 24)
	if m.View().BackgroundColor != nil {
		t.Fatal("no background before the terminal said its own")
	}
	m = send(m, tea.BackgroundColorMsg{Color: m.c.Theme.Color("surface")})
	if m.View().BackgroundColor == nil {
		t.Fatal("the app paints its background once it knows the terminal's")
	}
	if !m.c.Dark() {
		t.Fatal("a dark terminal keeps the dark theme with System")
	}
}

func TestSystemFollowsALightTerminal(t *testing.T) {
	m := start(t, 80, 24)
	m = send(m, tea.BackgroundColorMsg{Color: m.c.Theme.Color("background")})
	if !m.c.Dark() {
		t.Fatal("dark background, dark theme")
	}
	white := lipgloss.Color("#ffffff")
	m = send(m, tea.BackgroundColorMsg{Color: white})
	if m.c.Dark() {
		t.Fatal("a light terminal gives the light theme with System")
	}
	contains(t, m, "light · English")
}

func TestANotificationGoesAwayByItself(t *testing.T) {
	m := start(t, 80, 24)
	cmd := m.c.Notify("Saved.", components.Success)
	if cmd == nil {
		t.Fatal("a notification comes with the command that ends it")
	}
	contains(t, m, "Saved.")
	checkSize(t, m, 80, 24)
	m = send(m, components.ToastExpiredMsg{ID: 1})
	lacks(t, m, "Saved.")
}
