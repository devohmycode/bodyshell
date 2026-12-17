package ui

import (
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/gdamore/tcell/v2"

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

// waitLimit is how long a test waits for the app before it fails: the tests wait for what they expect, never for
// a set time, and this only stops a test whose app hangs.
const waitLimit = 30 * time.Second

// syncKey is a key the app has no use for: the tests send it after the others and wait for the app to reach it.
const syncKey = tcell.KeyF64

// app is the app running on tcell's simulation screen, started as main starts it. The tests talk to it as a
// terminal does, with keys and clicks, and read what the screen shows. The app runs in its own goroutine: a test
// reads its state inside do or get, which run in the app's loop.
type app struct {
	t      *testing.T
	shell  *Shell
	screen tcell.SimulationScreen
	synced chan struct{}
	ended  chan struct{}
	err    error

	timers []func()       // what Shell.after was asked to run later
	ticks  map[int]func() // what Shell.tick was asked to run at regular times
	nextID int
}

// launch starts the app with its settings in dir, on a simulation screen of w × h cells.
func launch(t *testing.T, dir string, w, h int, vars map[string]string) *app {
	t.Helper()
	path := filepath.Join(dir, settings.FileName)
	lookup := func(k string) (string, bool) { v, ok := vars[k]; return v, ok }
	a := &app{
		t:      t,
		shell:  New(NewContext(settings.Load(path), path, lookup)),
		screen: tcell.NewSimulationScreen("UTF-8"),
		synced: make(chan struct{}, 64),
		ended:  make(chan struct{}),
		ticks:  map[int]func(){},
	}
	// Time is the tests': a notification goes away when expire says so, a timer ticks when tick says so.
	a.shell.after = func(_ time.Duration, f func()) { a.timers = append(a.timers, f) }
	a.shell.tick = func(_ time.Duration, f func()) func() {
		a.nextID++
		id := a.nextID
		a.ticks[id] = f
		return func() { delete(a.ticks, id) }
	}
	keys := a.shell.App.GetInputCapture()
	a.shell.App.SetInputCapture(func(event *tcell.EventKey) *tcell.EventKey {
		if event.Key() == syncKey {
			a.synced <- struct{}{}
			return nil
		}
		return keys(event)
	})
	a.shell.App.SetScreen(a.screen)
	a.screen.SetSize(w, h)
	go func() {
		a.err = a.shell.Run()
		close(a.ended)
	}()
	t.Cleanup(a.stop)
	a.sync()
	a.settle()
	return a
}

// start is launch with a fresh settings folder and the test terminal.
func start(t *testing.T, w, h int) *app {
	t.Helper()
	return launch(t, t.TempDir(), w, h, testEnv)
}

// stop ends the app and waits for it.
func (a *app) stop() {
	a.shell.Stop()
	select {
	case <-a.ended:
	case <-time.After(waitLimit):
		a.t.Error("the app did not end")
	}
}

// hasEnded tells whether the app has ended, as after q.
func (a *app) hasEnded() bool {
	select {
	case <-a.ended:
		return true
	default:
		return false
	}
}

// sync waits until the app has dealt with every key and click sent so far, and drawn the screen.
func (a *app) sync() {
	a.t.Helper()
	a.screen.InjectKey(syncKey, 0, tcell.ModNone)
	select {
	case <-a.synced:
	case <-a.ended:
	case <-time.After(waitLimit):
		a.t.Fatal("the app does not take its keys")
	}
}

// do runs f in the app's loop, as a key handler runs, and draws the screen.
func (a *app) do(f func()) {
	a.t.Helper()
	ran := make(chan struct{})
	go a.shell.App.QueueUpdateDraw(func() {
		f()
		close(ran)
	})
	select {
	case <-ran:
	case <-a.ended:
		a.t.Fatal("the app has ended")
	case <-time.After(waitLimit):
		a.t.Fatal("the app does not answer")
	}
}

// get reads something of the app in its loop.
func get[T any](a *app, f func() T) T {
	a.t.Helper()
	var out T
	a.do(func() { out = f() })
	return out
}

// waitFor waits until a condition holds in the app; it fails the test when it never does.
func (a *app) waitFor(what string, cond func() bool) {
	a.t.Helper()
	deadline := time.Now().Add(waitLimit)
	for !get(a, cond) {
		if time.Now().After(deadline) {
			a.t.Fatalf("waited in vain for: %s\n%s", what, a.text())
		}
		time.Sleep(time.Millisecond)
	}
}

// settle waits until the focus is where the screen shows it: when the pane folds while it has the focus, the app
// moves the focus to the content in a step of its own.
func (a *app) settle() {
	a.t.Helper()
	a.waitFor("the focus to leave the folded pane", func() bool {
		return !a.shell.pane.HasFocus() || a.shell.paneShown()
	})
}

// keyEvent turns a key name ("down", "ctrl+b", "q", "shift+tab") into what the terminal sends.
func keyEvent(name string) (tcell.Key, rune, tcell.ModMask) {
	named := map[string]tcell.Key{
		"up": tcell.KeyUp, "down": tcell.KeyDown, "left": tcell.KeyLeft, "right": tcell.KeyRight,
		"enter": tcell.KeyEnter, "esc": tcell.KeyEscape, "tab": tcell.KeyTab, "shift+tab": tcell.KeyBacktab,
		"home": tcell.KeyHome, "end": tcell.KeyEnd, "pgup": tcell.KeyPgUp, "pgdown": tcell.KeyPgDn,
		"backspace": tcell.KeyBackspace, "ctrl+p": tcell.KeyCtrlP, "ctrl+b": tcell.KeyCtrlB, "ctrl+c": tcell.KeyCtrlC,
	}
	if key, ok := named[name]; ok {
		if strings.HasPrefix(name, "ctrl+") {
			return key, 0, tcell.ModCtrl
		}
		return key, 0, tcell.ModNone
	}
	if name == "space" {
		return tcell.KeyRune, ' ', tcell.ModNone
	}
	return tcell.KeyRune, []rune(name)[0], tcell.ModNone
}

// press sends keys one after the other, as a user would, and waits for the app to deal with them.
func (a *app) press(keys ...string) *app {
	a.t.Helper()
	for _, name := range keys {
		key, r, mod := keyEvent(name)
		a.screen.InjectKey(key, r, mod)
	}
	a.sync()
	return a
}

// typeText sends each character of a text as a key.
func (a *app) typeText(text string) *app {
	a.t.Helper()
	for _, r := range text {
		a.screen.InjectKey(tcell.KeyRune, r, tcell.ModNone)
	}
	a.sync()
	return a
}

// click presses and releases the left button of the mouse on a cell.
func (a *app) click(x, y int) *app {
	a.t.Helper()
	a.screen.InjectMouse(x, y, tcell.ButtonPrimary, tcell.ModNone)
	a.screen.InjectMouse(x, y, tcell.ButtonNone, tcell.ModNone)
	a.sync()
	return a
}

// wheel turns the mouse wheel over a cell, down when down is true.
func (a *app) wheel(x, y int, down bool) *app {
	a.t.Helper()
	button := tcell.WheelUp
	if down {
		button = tcell.WheelDown
	}
	a.screen.InjectMouse(x, y, button, tcell.ModNone)
	a.sync()
	return a
}

// resize gives the terminal another size, as dragging its window does.
func (a *app) resize(w, h int) *app {
	a.t.Helper()
	a.do(func() { a.screen.SetSize(w, h) })
	a.settle()
	return a
}

// expire lets the time of the notifications on screen run out.
func (a *app) expire() *app {
	a.t.Helper()
	a.do(func() {
		pending := a.timers
		a.timers = nil
		for _, f := range pending {
			f()
		}
	})
	return a
}

// ticking is the number of timers the page keeps running.
func (a *app) ticking() int {
	a.t.Helper()
	return get(a, func() int { return len(a.ticks) })
}

// tick lets the timers of the page (a running progress bar, a turning spinner) fire once.
func (a *app) tick() *app {
	a.t.Helper()
	a.do(func() {
		for _, f := range a.ticks {
			f()
		}
	})
	return a
}

// cells reads the screen: its cells, row after row, and its size.
func (a *app) cells() (cells []tcell.SimCell, w, h int) {
	a.t.Helper()
	a.do(func() {
		front, fw, fh := a.screen.GetContents()
		cells, w, h = append([]tcell.SimCell(nil), front...), fw, fh
	})
	return cells, w, h
}

// lines is what the screen shows, one string per row, without colours.
func (a *app) lines() []string {
	a.t.Helper()
	cells, w, h := a.cells()
	lines := make([]string, h)
	for y := range h {
		var b strings.Builder
		for x := range w {
			if runes := cells[y*w+x].Runes; len(runes) > 0 {
				b.WriteString(string(runes))
			} else {
				b.WriteByte(' ')
			}
		}
		lines[y] = b.String()
	}
	return lines
}

// text is the whole screen as one text.
func (a *app) text() string {
	a.t.Helper()
	return strings.Join(a.lines(), "\n")
}

// line is a row of the screen without the blanks at its end.
func (a *app) line(y int) string {
	a.t.Helper()
	return strings.TrimRight(a.lines()[y], " ")
}

// style is the style of a cell of the screen.
func (a *app) style(x, y int) tcell.Style {
	a.t.Helper()
	cells, w, _ := a.cells()
	return cells[y*w+x].Style
}

// find gives the cell where a text starts on screen; it fails the test when the screen lacks the text.
func (a *app) find(part string) (x, y int) {
	a.t.Helper()
	for row, line := range a.lines() {
		if i := strings.Index(line, part); i >= 0 {
			return len([]rune(line[:i])), row
		}
	}
	a.t.Fatalf("the screen lacks %q:\n%s", part, a.text())
	return 0, 0
}

func (a *app) contains(parts ...string) *app {
	a.t.Helper()
	s := a.text()
	for _, p := range parts {
		if !strings.Contains(s, p) {
			a.t.Errorf("the screen lacks %q:\n%s", p, s)
		}
	}
	return a
}

func (a *app) lacks(parts ...string) *app {
	a.t.Helper()
	s := a.text()
	for _, p := range parts {
		if strings.Contains(s, p) {
			a.t.Errorf("the screen still shows %q:\n%s", p, s)
		}
	}
	return a
}

// openPage opens the page with this title key through its number key, as a user would.
func (a *app) openPage(title string) *app {
	a.t.Helper()
	for i, p := range a.shell.pages {
		if p.Title() == title {
			return a.press(string(rune('1' + i)))
		}
	}
	a.t.Fatalf("no page %q", title)
	return a
}

// onPane tells whether the navigation pane has the focus.
func (a *app) onPane() bool {
	a.t.Helper()
	return get(a, a.shell.onPane)
}

// checkShell fails when the shell does not fill a screen of w × h cells exactly: the header on the first row, the
// status bar on the last one, and between them the frames of the pane and the content, corner to corner.
func (a *app) checkShell(w, h int) {
	a.t.Helper()
	lines := a.lines()
	if len(lines) != h {
		a.t.Fatalf("%d rows, want %d:\n%s", len(lines), h, a.text())
	}
	for i, l := range lines {
		if got := len([]rune(l)); got != w {
			a.t.Fatalf("row %d is %d cells wide, want %d: %q", i+1, got, w, l)
		}
	}
	sym := get(a, func() [4]rune {
		s := a.shell.c.Theme.Sym
		return [4]rune{s.TopLeft, s.TopRight, s.BottomLeft, s.BottomRight}
	})
	top, bottom := []rune(lines[1]), []rune(lines[h-2])
	if top[0] != sym[0] || top[w-1] != sym[1] || bottom[0] != sym[2] || bottom[w-1] != sym[3] {
		a.t.Errorf("the frames do not reach the corners of the screen:\n%s", a.text())
	}
	if strings.TrimSpace(lines[0]) == "" || strings.TrimSpace(lines[h-1]) == "" {
		a.t.Errorf("the header or the status bar is missing:\n%s", a.text())
	}
}
