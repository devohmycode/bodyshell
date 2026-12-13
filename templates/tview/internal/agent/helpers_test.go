package agent

import (
	"strings"
	"testing"
	"time"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/theme"
)

// unicode draws in the dark theme in truecolor; ascii, with ASCII symbols and no colour. Both in English, at t0;
// french is unicode in French.
var (
	unicode = Look{Theme: theme.New(true, theme.TrueColor, theme.SymbolsFor(false)), Cat: i18n.For(i18n.EN), Now: t0}
	ascii   = Look{Theme: theme.New(true, theme.NoColor, theme.SymbolsFor(true)), Cat: i18n.For(i18n.EN), Now: t0}
	french  = Look{Theme: unicode.Theme, Cat: i18n.For(i18n.FR), Now: t0}
)

// canvas is tcell's simulation screen: the components are drawn on it as the app draws them, and the tests read
// its cells.
type canvas struct {
	t      *testing.T
	screen tcell.SimulationScreen
	w, h   int
}

func newCanvas(t *testing.T, w, h int) *canvas {
	t.Helper()
	screen := tcell.NewSimulationScreen("UTF-8")
	if err := screen.Init(); err != nil {
		t.Fatal(err)
	}
	screen.SetSize(w, h)
	t.Cleanup(screen.Fini)
	return &canvas{t: t, screen: screen, w: w, h: h}
}

// paint draws lines one under the other on a screen wider than the lines should be, so that a line too wide shows.
func paint(t *testing.T, lines []Line) *canvas {
	t.Helper()
	c := newCanvas(t, 140, max(1, len(lines)))
	for y, ln := range lines {
		ln.Draw(c.screen, 0, y, c.w)
	}
	c.screen.Show()
	return c
}

// draw draws a primitive over the whole screen.
func (c *canvas) draw(p tview.Primitive) *canvas {
	c.screen.Clear()
	p.SetRect(0, 0, c.w, c.h)
	p.Draw(c.screen)
	c.screen.Show()
	return c
}

// rows is what the screen shows, row by row, without the blanks at the end of each row.
func (c *canvas) rows() []string {
	cells, w, h := c.screen.GetContents()
	out := make([]string, h)
	for y := range h {
		var b strings.Builder
		for x := range w {
			if runes := cells[y*w+x].Runes; len(runes) > 0 {
				b.WriteString(string(runes))
			} else {
				b.WriteByte(' ')
			}
		}
		out[y] = strings.TrimRight(b.String(), " ")
	}
	return out
}

func (c *canvas) style(x, y int) tcell.Style {
	cells, w, _ := c.screen.GetContents()
	return cells[y*w+x].Style
}

// same fails unless the lines, drawn on the screen, show these rows.
func same(t *testing.T, what string, lines []Line, want ...string) {
	t.Helper()
	got := paint(t, lines).rows()
	if len(lines) == 0 {
		got = nil
	}
	if strings.Join(got, "\n") != strings.Join(want, "\n") {
		t.Errorf("%s:\n got %q\nwant %q", what, got, want)
	}
}

// fits fails when a line is wider than the width.
func fits(t *testing.T, what string, lines []Line, width int) {
	t.Helper()
	for _, ln := range lines {
		if w := ln.Width(); w > width {
			t.Errorf("%s: a line is %d cells wide, %d at most: %q", what, w, width, ln.String())
		}
	}
}

// plainText is the text of each line.
func plainText(lines []Line) []string {
	out := make([]string, len(lines))
	for i, ln := range lines {
		out[i] = strings.TrimRight(ln.String(), " ")
	}
	return out
}

// row is a line with a left part and a right part, width cells wide.
func row(left, right string, width int) string {
	return left + strings.Repeat(" ", width-components.Width(left)-components.Width(right)) + right
}

// keyOn gives a key to a primitive, as the application does.
func keyOn(p tview.Primitive, key tcell.Key, r rune, mod tcell.ModMask) {
	p.InputHandler()(tcell.NewEventKey(key, r, mod), func(tview.Primitive) {})
}

func TestNumbers(t *testing.T) {
	for n, want := range map[int]string{950: "950", 12_400: "12.4k", 200_000: "200k", 18_250: "18.2k"} {
		if got := Tokens(n); got != want {
			t.Errorf("Tokens(%d) = %q, want %q", n, got, want)
		}
	}
	for d, want := range map[time.Duration]string{200 * time.Millisecond: "0.2 s", 3400 * time.Millisecond: "3.4 s",
		12 * time.Second: "12 s", 125 * time.Second: "2 min 5 s"} {
		if got := Duration(d); got != want {
			t.Errorf("Duration(%v) = %q, want %q", d, got, want)
		}
	}
}
