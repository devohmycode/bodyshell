package ui

import (
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/gdamore/tcell/v2"

	"bodyshell/internal/components"
	"bodyshell/internal/settings"
	"bodyshell/internal/theme"
)

func TestTheShellFitsIn80By24(t *testing.T) {
	a := start(t, 80, 24)
	a.checkShell(80, 24)
	lines := a.lines()
	if !strings.HasPrefix(lines[0], " "+AppMark+" "+AppName+"  ›  Home") || !strings.HasSuffix(lines[0], "dark · English ") {
		t.Errorf("header: %q", lines[0])
	}
	if !strings.HasPrefix(lines[1], "┌─ Pages ──────────┐┌───") {
		t.Errorf("the pane is 20 columns wide with its title: %q", lines[1])
	}
	if !strings.HasPrefix(lines[3], "│ ▸ Home           ││ Welcome to "+AppName) {
		t.Errorf("current page and welcome: %q", lines[3])
	}
	if got := a.line(23); got != " ↑↓ move  Enter open  Tab focus  Ctrl+B pane  ? help  q quit" {
		t.Errorf("status bar: %q", got)
	}
	a.contains("Getting started", "┌ App shell ", "┌ Adjustable theme ", "Appearance", "About")
	if strings.Contains(a.text(), "┃") {
		t.Error("the Home page fits without scrolling at 80 × 24")
	}
}

func TestEveryPageFitsIn80By24And120By40(t *testing.T) {
	for _, size := range [][2]int{{80, 24}, {120, 40}, {60, 20}} {
		a := start(t, size[0], size[1])
		for i := range a.shell.pages {
			a.press(strconv.Itoa(i + 1))
			// @bodyshell:if agents
			if get(a, a.shell.typing) {
				a.press("tab") // the Agent page's composer takes "?" and the digits as text: leave it
			}
			// @bodyshell:end
			a.checkShell(size[0], size[1])
			a.press("?")
			a.checkShell(size[0], size[1])
			a.contains("Ctrl+B")
			a.press("esc")
		}
		a.stop()
	}
}

func TestTheAppearancePageAt120By40(t *testing.T) {
	a := start(t, 120, 40).openPage("page.appearance")
	a.checkShell(120, 40)
	lines := a.lines()
	if !strings.HasSuffix(lines[0], "dark · English · truecolor ") {
		t.Errorf("the header shows the colour depth on Appearance: %q", lines[0])
	}
	if !strings.HasPrefix(lines[1], "┌─ Pages ────────────────┐┌") {
		t.Errorf("the pane is 26 columns wide at 120: %q", lines[1])
	}
	a.contains(
		"│ ▸ Appearance           ││",
		"││ Theme                        (•) System   ( ) Dark   ( ) Light",
		"││ Language                     [ System               ▾ ]",
		"││ Symbols                      (•) Unicode  ( ) ASCII",
		"││ Colours                      truecolor (from COLORTERM)",
		"││   NO_COLOR turns colours off; a 256- or 16-colour terminal gets the palette's fallbacks.",
		"││ Settings file                ",
		"││ [ Restore the defaults ]",
	)
	a.press("enter")
	if got := a.line(39); got != " ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+B pane  ? help  q quit" {
		t.Errorf("status bar: %q", got)
	}
}

func TestBelow60By20OnlyAMessageShows(t *testing.T) {
	for _, size := range [][2]int{{59, 20}, {60, 19}, {30, 8}} {
		a := start(t, size[0], size[1])
		a.contains("The terminal is too small")
		a.lacks("Pages", "Welcome")
		a.stop()
	}
	a := start(t, 59, 20)
	a.contains("(60 × 20 at least)")
	a.press("3", "tab") // nothing moves behind the message
	if get(a, func() int { return a.shell.current }) != 0 {
		t.Error("keys do nothing while the terminal is too small")
	}
	a.resize(60, 20)
	a.checkShell(60, 20)
	a.lacks("too small")
	a.contains("Welcome to " + AppName)
}

func TestResizingRedrawsAtOnce(t *testing.T) {
	a := start(t, 80, 24)
	a.resize(120, 40)
	a.checkShell(120, 40)
	if !strings.HasPrefix(a.lines()[1], "┌─ Pages ────────────────┐┌") {
		t.Error("the pane widens with the terminal")
	}
	a.resize(100, 30)
	a.checkShell(100, 30)
}

func TestThePaneFoldsByItselfBelow70Columns(t *testing.T) {
	a := start(t, 69, 24)
	a.lacks("Pages")
	if a.onPane() {
		t.Error("with the pane folded the content has the focus")
	}
	a.resize(70, 24)
	a.contains("┌─ Pages ")

	// The pane folds under the focus: the focus goes to the content.
	a.press("esc")
	if !a.onPane() {
		t.Fatal("Esc goes back to the pane once it is shown")
	}
	a.resize(64, 24)
	a.lacks("Pages")
	a.checkShell(64, 24)
	if !get(a, func() bool { return a.shell.page().Body().HasFocus() }) {
		t.Error("the content took the focus when the pane folded")
	}
}

func TestCtrlBFoldsThePaneAndTheChoiceIsKept(t *testing.T) {
	dir := t.TempDir()
	a := launch(t, dir, 80, 24, testEnv)
	a.press("ctrl+b")
	a.lacks("Pages")
	a.checkShell(80, 24)
	if got := settings.Load(filepath.Join(dir, settings.FileName)); got.Pane {
		t.Fatal("settings.toml should say pane = false")
	}
	a.stop()

	a = launch(t, dir, 80, 24, testEnv)
	a.lacks("Pages")
	if a.onPane() {
		t.Error("a folded pane does not have the focus")
	}
	a.press("ctrl+b")
	a.contains("┌─ Pages ")
	a.stop()

	// Below 70 columns Ctrl+B brings the folded pane back for this run.
	a = launch(t, t.TempDir(), 64, 24, testEnv)
	a.lacks("Pages")
	a.press("ctrl+b")
	a.contains("┌─ Pages ")
	a.checkShell(64, 24)
}

func TestTheKeyboardMovesThroughThePages(t *testing.T) {
	a := start(t, 80, 24)
	last := len(a.shell.pages) - 1
	cursor := func() int { return get(a, func() int { row, _ := a.shell.pane.GetSelection(); return row }) }
	current := func() int { return get(a, func() int { return a.shell.current }) }

	a.press("down")
	if cursor() != 1 || current() != 0 {
		t.Fatalf("↓ moves the cursor only: cursor %d, page %d", cursor(), current())
	}
	a.press("j", "j", "j", "j", "j")
	if cursor() != last {
		t.Fatalf("the cursor stops on the last page, got %d", cursor())
	}
	a.press("k", "up", "home", "enter")
	if current() != 0 || a.onPane() {
		t.Fatalf("Enter opens the page and enters it: page %d", current())
	}
	a.press("esc")
	if !a.onPane() {
		t.Fatal("Esc goes back to the pane")
	}
	a.press("end", "space")
	if current() != last {
		t.Fatalf("Space opens the page too, got %d", current())
	}
	a.contains("About", "Version", Version, "Licences")
	a.press("1")
	if current() != 0 {
		t.Fatal("1 opens the first page")
	}
}

func TestTabMovesTheFocusBetweenThePaneAndTheContent(t *testing.T) {
	a := start(t, 80, 24)
	a.press("tab")
	if a.onPane() {
		t.Fatal("Tab goes into the content")
	}
	a.contains("Esc back", "↑↓ scroll")
	a.press("tab")
	if !a.onPane() {
		t.Fatal("Home has no control: the next Tab goes back to the pane")
	}
	a.openPage("page.appearance")
	page := get(a, a.shell.page).(*appearance)
	a.press("tab", "tab", "tab", "tab")
	if !get(a, page.restore.HasFocus) {
		t.Fatal("Tab goes from control to control, down to the last one")
	}
	a.press("tab")
	if !a.onPane() {
		t.Fatal("after the last control Tab goes back to the pane")
	}
	a.press("shift+tab")
	if !get(a, page.restore.HasFocus) {
		t.Fatal("Shift+Tab comes back on the last control")
	}
	a.press("shift+tab", "shift+tab", "shift+tab", "shift+tab")
	if !a.onPane() {
		t.Fatal("before the first control Shift+Tab goes back to the pane")
	}
}

func TestHelpShowsEveryKeyAndEscClosesIt(t *testing.T) {
	a := start(t, 80, 24)
	a.press("?")
	a.contains("┌ Keys ", "Ctrl+B", "Tab, Shift+Tab", "q, Ctrl+C", "1 … 9", "[ Close ]", "Esc close")
	a.checkShell(80, 24)
	a.press("2") // the keys of the shell wait for the help to close
	if get(a, func() int { return a.shell.current }) != 0 {
		t.Error("a page number does nothing under the help")
	}
	a.press("esc")
	a.lacks("┌ Keys ")
	if !a.onPane() {
		t.Error("the focus is back where it was")
	}
	a.press("?", "enter")
	a.lacks("┌ Keys ")
	a.press("?", "?")
	a.lacks("┌ Keys ")
}

func TestQAndCtrlCQuit(t *testing.T) {
	for _, key := range []string{"q", "ctrl+c"} {
		a := start(t, 80, 24)
		a.press("x", "z")
		if a.hasEnded() {
			t.Fatal("another key does not quit")
		}
		a.press(key)
		select {
		case <-a.ended:
		case <-time.After(waitLimit):
			t.Fatalf("%s quits", key)
		}
		if a.err != nil {
			t.Errorf("the app ends without an error, got %v", a.err)
		}
	}
	a := start(t, 80, 24)
	a.press("?", "q")
	select {
	case <-a.ended:
	case <-time.After(waitLimit):
		t.Fatal("q quits from the help too")
	}
}

func TestTheContentScrollsAndKeepsTheFocusInView(t *testing.T) {
	a := start(t, 60, 20).openPage("page.appearance")
	if a.onPane() {
		t.Fatal("the pane is folded at 60 columns")
	}
	a.lacks("[ Restore the defaults ]")
	a.contains("┃") // a mark on the right border says the page is longer than the screen
	a.press("down", "down", "down")
	a.contains("[ Restore the defaults ]")
	a.press("up", "up", "up")
	a.contains("Theme")
	a.checkShell(60, 20)

	a.press("pgdown")
	a.contains("[ Restore the defaults ]")
	a.press("pgup")
	a.lacks("[ Restore the defaults ]")
}

func TestAPageWithoutControlsScrollsWithTheArrows(t *testing.T) {
	// A long path makes the About page longer than the screen, whatever the machine.
	dir := filepath.Join(t.TempDir(), strings.Repeat("a-long-folder-name/", 16))
	a := launch(t, dir, 60, 20, testEnv).openPage("page.about")
	offset := func() int { return get(a, func() int { o, _, _ := a.shell.page().Body().Lines(); return o }) }
	if offset() != 0 {
		t.Fatal("a page opens at its top")
	}
	a.contains("┃", "↑↓ scroll")
	a.press("down", "j")
	if offset() != 2 {
		t.Fatalf("↓ and j scroll a page without controls, got %d", offset())
	}
	a.press("k")
	if offset() != 1 {
		t.Fatalf("k scrolls back, got %d", offset())
	}
	a.press("pgdown")
	if offset() <= 2 {
		t.Fatal("PgDn scrolls by a screen")
	}
	a.press("home")
	if offset() != 0 {
		t.Fatal("Home goes back to the top")
	}
	a.press("end")
	a.contains("Licences")
	a.checkShell(60, 20)
}

func TestTheMouseOpensAPageAndPressesAControl(t *testing.T) {
	a := start(t, 80, 24)
	x, y := a.find("About")
	a.click(x, y)
	if get(a, func() int { return a.shell.current }) != len(a.shell.pages)-1 {
		t.Fatal("a click on the pane opens the page")
	}
	a.contains("Version")
	if a.onPane() {
		t.Error("the page opened by a click has the focus")
	}
	// The wheel over the pane leaves its pages where they are: they all fit.
	a.wheel(x, y, true).wheel(x, y, true)
	if got := a.lines()[3]; !strings.HasPrefix(got, "│   Home") {
		t.Errorf("the first page stays on the first row of the pane: %q", got)
	}

	x, y = a.find("Appearance")
	a.click(x, y)
	x, y = a.find("( ) Light")
	a.click(x, y)
	if got := get(a, func() string { return a.shell.c.Settings.Theme }); got != "light" {
		t.Fatalf("a click on a choice takes it, got %q", got)
	}
	a.contains("light · English")

	// The wheel scrolls the content.
	a.resize(80, 20)
	a.lacks("[ Restore the defaults ]")
	a.wheel(40, 10, true).wheel(40, 10, true).wheel(40, 10, true).wheel(40, 10, true)
	a.contains("[ Restore the defaults ]")
	x, y = a.find("[ Restore the defaults ]")
	a.click(x+2, y)
	if got := get(a, func() string { return a.shell.c.Settings.Theme }); got != "system" {
		t.Fatalf("a click on a button presses it, got %q", got)
	}
	a.wheel(40, 10, false).wheel(40, 10, false).wheel(40, 10, false).wheel(40, 10, false)
	a.contains("Theme")
	a.checkShell(80, 20)
}

// colours lists the colours the cells of the screen are drawn with, the terminal's own aside.
func colours(a *app) map[tcell.Color]bool {
	found := map[tcell.Color]bool{}
	cells, _, _ := a.cells()
	for _, c := range cells {
		fg, bg, _ := c.Style.Decompose()
		for _, colour := range []tcell.Color{fg, bg} {
			if colour != tcell.ColorDefault {
				found[colour] = true
			}
		}
	}
	return found
}

func TestNoColorTurnsEveryColourOff(t *testing.T) {
	a := launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"NO_COLOR": "1"}))
	_, _, attributes := a.style(2, 3).Decompose() // the row of the pane under the cursor
	if attributes&tcell.AttrReverse == 0 {
		t.Error("the pane's cursor row is shown in reverse video")
	}
	for i := range a.shell.pages {
		a.press(strconv.Itoa(i+1), "tab")
		if found := colours(a); len(found) > 0 {
			t.Fatalf("page %d draws colours under NO_COLOR: %v\n%s", i+1, found, a.text())
		}
		a.press("?")
		if found := colours(a); len(found) > 0 {
			t.Fatalf("the help draws colours under NO_COLOR: %v", found)
		}
		a.press("esc", "esc")
	}
	a.openPage("page.appearance").press("enter")
	a.contains("no colour (from NO_COLOR)")
	x, y := a.find("Theme")
	if _, _, attributes := a.style(x, y).Decompose(); attributes&tcell.AttrBold == 0 || attributes&tcell.AttrUnderline == 0 {
		t.Error("the focused setting is bold and underlined")
	}
}

func TestColoursFollowTheDepth(t *testing.T) {
	cases := []struct {
		vars                       map[string]string
		accent, background, border tcell.Color
		depth                      string
	}{
		{withEnv(nil), tcell.GetColor("#79b4cf"), tcell.GetColor("#1c1f25"), tcell.GetColor("#3b4049"), "truecolor (from COLORTERM)"},
		{withEnv(map[string]string{"COLORTERM": "", "WT_SESSION": "5a1b"}), tcell.GetColor("#79b4cf"), tcell.GetColor("#1c1f25"), tcell.GetColor("#3b4049"), "truecolor (from WT_SESSION)"},
		{withEnv(map[string]string{"COLORTERM": ""}), tcell.PaletteColor(110), tcell.PaletteColor(234), tcell.PaletteColor(238), "256 colours (from TERM)"},
		{withEnv(map[string]string{"COLORTERM": "", "TERM": "xterm"}), tcell.PaletteColor(6), tcell.ColorDefault, tcell.PaletteColor(8), "16 colours"},
	}
	for _, c := range cases {
		a := launch(t, t.TempDir(), 120, 40, c.vars)
		fg, bg, _ := a.style(1, 0).Decompose() // the app's mark, in the header
		if fg != c.accent || bg != c.background {
			t.Errorf("%s: the mark is %v on %v, want %v on %v", c.depth, fg, bg, c.accent, c.background)
		}
		// The pane has the focus: its border is in the accent colour, the content's in the border colour.
		if fg, _, _ := a.style(0, 1).Decompose(); fg != c.accent {
			t.Errorf("%s: the border of the focused pane is %v, want %v", c.depth, fg, c.accent)
		}
		if fg, _, _ := a.style(119, 1).Decompose(); fg != c.border {
			t.Errorf("%s: the border of the content is %v, want %v", c.depth, fg, c.border)
		}
		fg, bg, attributes := a.style(2, 3).Decompose() // the row of the pane under the cursor
		if c.background == tcell.ColorDefault {
			if attributes&tcell.AttrReverse == 0 || fg != tcell.ColorDefault || bg != tcell.ColorDefault {
				t.Errorf("%s: the selected row is in reverse video on the terminal's own colours", c.depth)
			}
		} else if fg != c.background || bg != c.accent {
			t.Errorf("%s: the selected row is %v on %v, want background on accent", c.depth, fg, bg)
		}
		a.openPage("page.appearance").contains(c.depth)
		a.stop()
	}
}

func TestSystemFollowsTheBackgroundTheTerminalNames(t *testing.T) {
	a := start(t, 80, 24)
	a.contains("dark · English") // a terminal that does not say counts as dark
	a.stop()

	a = launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"COLORFGBG": "0;15"}))
	a.contains("light · English")
	if _, bg, _ := a.style(0, 0).Decompose(); bg != tcell.GetColor("#f4f5f7") {
		t.Errorf("a light terminal gets the light background, got %v", bg)
	}
	a.stop()

	a = launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"COLORFGBG": "15;default;0"}))
	a.contains("dark · English")
}

func TestChangingTheThemeLeavesNoColourOfTheOtherOne(t *testing.T) {
	palette := func(dark bool) map[tcell.Color]bool {
		th := theme.New(dark, theme.TrueColor, theme.SymbolsFor(false))
		colours := map[tcell.Color]bool{}
		for _, name := range theme.Names {
			colours[th.Color(name)] = true
		}
		return colours
	}
	// Every colour on screen is one of the palette of the moment: a widget that kept a colour from the theme it
	// was made with, or from tview's own defaults, shows here.
	check := func(a *app, what string, dark bool) {
		t.Helper()
		allowed := palette(dark)
		for colour := range colours(a) {
			if !allowed[colour] {
				t.Errorf("%s: %v is not a colour of the palette in use\n%s", what, colour, a.text())
				return
			}
		}
	}

	a := start(t, 120, 60) // dark, as a terminal that does not name its background
	_, page := openAppearance(a)
	a.press("right", "right") // System → Dark → Light, while the app runs
	a.contains("light · English")
	for i, p := range a.shell.pages {
		a.press("esc", strconv.Itoa(i+1))
		check(a, p.Title()+" from the pane", false)
		for range len(p.Controls()) + 1 {
			a.press("tab")
			check(a, p.Title(), false)
		}
		a.press("?")
		check(a, "the help over "+p.Title(), false)
		a.press("esc")
	}
	a.do(func() { a.shell.c.Notify("Saved.", components.Success) })
	check(a, "a notification", false)

	a, page = openAppearance(a)
	a.press("down", "enter")
	if !get(a, page.language.IsOpen) {
		t.Fatal("the language list is open")
	}
	check(a, "the language list", false)
	a.press("esc", "up", "left") // Light → Dark
	a.contains("dark · English")
	for i, p := range a.shell.pages {
		a.press("esc", strconv.Itoa(i+1), "tab")
		check(a, p.Title()+" back in dark", true)
	}
}

func TestANotificationGoesAwayByItself(t *testing.T) {
	a := start(t, 80, 24)
	a.do(func() { a.shell.c.Notify("Saved.", components.Success) })
	a.contains("Saved.")
	a.checkShell(80, 24)
	x, y := a.find("Saved.")
	if _, bg, _ := a.style(x, y).Decompose(); bg != tcell.GetColor("#252930") {
		t.Errorf("a notification stands on the surface colour, got %v", bg)
	}
	if fg, _, _ := a.style(x-2, y).Decompose(); fg != tcell.GetColor("#5fc49a") {
		t.Errorf("the border of a success is in the success colour, got %v", fg)
	}
	// A second one replaces the first, whose time then runs out without taking the second away.
	a.do(func() { a.shell.c.Notify("Again.", components.Info) })
	a.lacks("Saved.").contains("Again.")
	a.do(func() { a.timers[0](); a.timers = a.timers[1:] })
	a.contains("Again.")
	a.expire()
	a.lacks("Again.")
}

func TestANotificationGoesAwayOnTheClock(t *testing.T) {
	a := start(t, 80, 24)
	a.do(func() {
		// The real timer, with a short time: the test waits for the notification to go, however long it takes.
		a.shell.after = func(_ time.Duration, f func()) {
			time.AfterFunc(5*time.Millisecond, func() { a.shell.App.QueueUpdateDraw(f) })
		}
		a.shell.c.Notify("Saved.", components.Success)
	})
	a.waitFor("the notification to go away", func() bool { return !a.shell.toast.Visible() })
	a.lacks("Saved.")
}

func TestATimerDrawsAfterEachTick(t *testing.T) {
	a := start(t, 80, 24)
	ticks := 0
	var stop func()
	a.do(func() {
		a.shell.tick = a.shell.ticker // the real one
		stop = a.shell.c.Every(time.Millisecond, func() { ticks++ })
	})
	a.waitFor("the timer to tick", func() bool { return ticks >= 3 })
	a.do(stop)
	a.do(stop) // stopping twice is harmless
}
