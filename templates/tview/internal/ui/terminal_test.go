package ui

import (
	"bytes"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/gdamore/tcell/v2"

	"bodyshell/internal/settings"
)

// tty is a terminal that is not there: it keeps what tcell writes to it, so that a test reads the escape sequences
// a real terminal would get, and it never sends a key.
type tty struct {
	mu   sync.Mutex
	out  bytes.Buffer
	wake chan struct{}
}

func (f *tty) Start() error        { f.wake = make(chan struct{}); return nil }
func (f *tty) Stop() error         { return nil }
func (f *tty) Drain() error        { close(f.wake); return nil }
func (f *tty) Close() error        { return nil }
func (f *tty) NotifyResize(func()) {}

func (f *tty) WindowSize() (tcell.WindowSize, error) {
	return tcell.WindowSize{Width: 80, Height: 24}, nil
}

// Read waits for the end of the app: nobody types.
func (f *tty) Read([]byte) (int, error) {
	<-f.wake
	return 0, nil
}

func (f *tty) Write(p []byte) (int, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	return f.out.Write(p)
}

func (f *tty) String() string {
	f.mu.Lock()
	defer f.mu.Unlock()
	return f.out.String()
}

// onTerminal runs the app on tcell's own terminal screen, the one a real terminal gets, described by the terminfo
// entry called term; vars is the environment the app sees. It returns everything the terminal would have received
// from the launch of the app to its end, and what the app panicked with, if it did. during runs in the app's loop
// once the first screen is drawn.
func onTerminal(t *testing.T, term string, vars map[string]string, during func(s *Shell)) (out string, panicked any) {
	t.Helper()
	// What tcell itself reads from the environment: a UTF-8 terminal, and nothing that changes its colours.
	for _, name := range []string{"COLORTERM", "TCELL_TRUECOLOR", "NO_COLOR", "TCELL_ALTSCREEN", "LINES", "COLUMNS", "LC_CTYPE", "LANG"} {
		t.Setenv(name, "")
	}
	t.Setenv("LC_ALL", "en_US.UTF-8")
	info, err := tcell.LookupTerminfo(term)
	if err != nil {
		t.Fatalf("no terminfo entry for %s: %v", term, err)
	}
	terminal := &tty{}
	screen, err := tcell.NewTerminfoScreenFromTtyTerminfo(terminal, info)
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(t.TempDir(), settings.FileName)
	lookup := func(k string) (string, bool) { v, ok := vars[k]; return v, ok }
	shell := New(NewContext(settings.Load(path), path, lookup))
	shell.App.SetScreen(screen)

	ended := make(chan any, 1)
	go func() {
		defer func() { ended <- recover() }()
		if err := shell.Run(); err != nil {
			t.Errorf("the app ended with %v", err)
		}
	}()
	drawn := make(chan struct{})
	go shell.App.QueueUpdateDraw(func() {
		if during != nil {
			during(shell)
		}
		close(drawn)
	})
	select {
	case <-drawn:
		shell.Stop()
		select {
		case panicked = <-ended:
		case <-time.After(waitLimit):
			t.Fatal("the app did not end")
		}
	case panicked = <-ended:
	case <-time.After(waitLimit):
		t.Fatal("the app did not draw its first screen")
	}
	return terminal.String(), panicked
}

var sgr = regexp.MustCompile("\x1b\\[([0-9;:]*)m")

// colourCodes lists the colour parameters of the escape sequences of a text: 30 to 49 and 90 to 107.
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

func TestTheTerminalGetsThePalettesOwnColours(t *testing.T) {
	// Truecolor: the accent and the background as light.json and dark.json write them.
	out, _ := onTerminal(t, "xterm-truecolor", withEnv(nil), nil)
	if !strings.Contains(out, "38;2;121;180;207") || !strings.Contains(out, "48;2;28;31;37") {
		t.Error("truecolor: the terminal gets #79b4cf and #1c1f25 as 24-bit colours")
	}

	// 256 colours: the numbers of the palette, even on a terminal tcell knows as a truecolor one.
	for _, term := range []string{"xterm-256color", "xterm-truecolor"} {
		out, _ = onTerminal(t, term, withEnv(map[string]string{"COLORTERM": ""}), nil)
		if !strings.Contains(out, "38;5;110") || !strings.Contains(out, "48;5;234") {
			t.Errorf("256 colours on %s: the terminal gets colours 110 and 234 of its palette", term)
		}
		if strings.Contains(out, "38;2;") || strings.Contains(out, "48;2;") {
			t.Errorf("256 colours on %s: no 24-bit colour is sent", term)
		}
	}

	// 16 colours: cyan for the accent, on the terminal's own background.
	for _, term := range []string{"xterm", "xterm-truecolor"} {
		out, _ = onTerminal(t, term, withEnv(map[string]string{"COLORTERM": "", "TERM": "xterm"}), nil)
		codes := colourCodes(out)
		if !slices.Contains(codes, "36") {
			t.Errorf("16 colours on %s: the accent is cyan, got %v", term, codes)
		}
		for _, code := range codes {
			if n, _ := strconv.Atoi(code); n == 38 || (n >= 40 && n <= 48) || n >= 100 {
				t.Fatalf("16 colours on %s: the terminal keeps its background, and gets no colour beyond its 16: %s", term, code)
			}
		}
		if !strings.Contains(out, "\x1b[7m") && !strings.Contains(out, ";7m") {
			t.Errorf("16 colours on %s: the selected row is in reverse video", term)
		}
	}

	// NO_COLOR: no colour at all, bold and reverse video instead.
	out, _ = onTerminal(t, "xterm-truecolor", withEnv(map[string]string{"NO_COLOR": "1"}), nil)
	if codes := colourCodes(out); len(slices.DeleteFunc(codes, func(c string) bool { return c == "39" || c == "49" })) > 0 {
		t.Errorf("NO_COLOR: the terminal gets colours: %v", codes)
	}
	if !strings.Contains(out, "\x1b[1m") || !strings.Contains(out, "\x1b[7m") {
		t.Error("NO_COLOR: emphasis uses bold and reverse video")
	}
}

func TestLeavingGivesTheTerminalBack(t *testing.T) {
	const (
		alternateScreen = "\x1b[?1049h"
		mainScreen      = "\x1b[?1049l"
		hideCursor      = "\x1b[?25l"
		showCursor      = "\x1b[?25h"
		mouseOn         = "\x1b[?1000h"
		mouseOff        = "\x1b[?1000l"
		pasteOn         = "\x1b[?2004h"
		pasteOff        = "\x1b[?2004l"
		resetColours    = "\x1b[39;49m"
	)
	check := func(what, out string) {
		t.Helper()
		for _, pair := range [][2]string{{alternateScreen, mainScreen}, {hideCursor, showCursor}, {mouseOn, mouseOff}, {pasteOn, pasteOff}} {
			on, off := strings.Index(out, pair[0]), strings.LastIndex(out, pair[1])
			if on < 0 || off < on {
				t.Errorf("%s: %q is not undone by %q", what, pair[0], pair[1])
			}
		}
		if at := strings.LastIndex(out, resetColours); at < strings.LastIndex(out, "38;2;") {
			t.Errorf("%s: the colours are not given back", what)
		}
		if strings.LastIndex(out, mainScreen) < strings.LastIndex(out, "Welcome") {
			t.Errorf("%s: the main screen comes back after the last drawing", what)
		}
	}

	out, panicked := onTerminal(t, "xterm-truecolor", withEnv(nil), nil)
	if panicked != nil {
		t.Fatalf("the app panicked: %v", panicked)
	}
	if !strings.Contains(out, "Welcome to "+AppName) {
		t.Fatal("the app drew its first screen")
	}
	check("on quitting", out)

	// A panic in the interface: tview gives the terminal back, then lets the panic go on.
	out, panicked = onTerminal(t, "xterm-truecolor", withEnv(nil), func(*Shell) { panic("boom") })
	if panicked != "boom" {
		t.Fatalf("the panic goes on once the terminal is back, got %v", panicked)
	}
	check("after a panic", out)
}
