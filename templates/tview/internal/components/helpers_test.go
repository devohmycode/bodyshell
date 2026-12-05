package components

import (
	"strings"
	"testing"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// dark is the dark theme in truecolor with Unicode symbols; ascii, the same without colour and in ASCII.
func dark() *theme.Theme {
	th := theme.New(true, theme.TrueColor, theme.SymbolsFor(false))
	return &th
}

func ascii() *theme.Theme {
	th := theme.New(true, theme.NoColor, theme.SymbolsFor(true))
	return &th
}

// The colours of the dark palette the tests look for.
var (
	accent     = tcell.GetColor("#79b4cf")
	background = tcell.GetColor("#1c1f25")
	surface    = tcell.GetColor("#252930")
	muted      = tcell.GetColor("#9aa1ab")
)

// stage is tcell's simulation screen with the focus an application would keep: a component is drawn on it and
// given keys without an application running, so that nothing waits on anything.
type stage struct {
	t       *testing.T
	screen  tcell.SimulationScreen
	w, h    int
	focused tview.Primitive
}

func newStage(t *testing.T, w, h int) *stage {
	t.Helper()
	screen := tcell.NewSimulationScreen("UTF-8")
	if err := screen.Init(); err != nil {
		t.Fatal(err)
	}
	screen.SetSize(w, h)
	t.Cleanup(screen.Fini)
	return &stage{t: t, screen: screen, w: w, h: h}
}

// resize gives the screen another size.
func (s *stage) resize(w, h int) *stage {
	s.screen.SetSize(w, h)
	s.w, s.h = w, h
	return s
}

// focus gives the focus to a primitive, as tview.Application.SetFocus does.
func (s *stage) focus(p tview.Primitive) {
	if s.focused != nil {
		s.focused.Blur()
	}
	s.focused = p
	p.Focus(s.focus)
}

// draw draws a primitive over the whole screen.
func (s *stage) draw(p tview.Primitive) *stage {
	s.t.Helper()
	s.screen.Clear()
	p.SetRect(0, 0, s.w, s.h)
	p.Draw(s.screen)
	s.screen.Show()
	return s
}

// press gives keys to a primitive, as the application gives them to the primitive that has the focus.
func (s *stage) press(p tview.Primitive, keys ...string) *stage {
	s.t.Helper()
	named := map[string]tcell.Key{
		"up": tcell.KeyUp, "down": tcell.KeyDown, "left": tcell.KeyLeft, "right": tcell.KeyRight,
		"enter": tcell.KeyEnter, "esc": tcell.KeyEscape, "tab": tcell.KeyTab, "shift+tab": tcell.KeyBacktab,
		"home": tcell.KeyHome, "end": tcell.KeyEnd, "backspace": tcell.KeyBackspace,
	}
	for _, name := range keys {
		event := tcell.NewEventKey(tcell.KeyRune, []rune(name)[0], tcell.ModNone)
		if key, ok := named[name]; ok {
			event = tcell.NewEventKey(key, 0, tcell.ModNone)
		} else if name == "space" {
			event = tcell.NewEventKey(tcell.KeyRune, ' ', tcell.ModNone)
		}
		if handler := p.InputHandler(); handler != nil {
			handler(event, s.focus)
		}
	}
	return s
}

// mouse sends a mouse action on a cell to a primitive and tells whether the primitive took it.
func (s *stage) mouse(p tview.Primitive, action tview.MouseAction, x, y int) bool {
	s.t.Helper()
	consumed, _ := p.MouseHandler()(action, tcell.NewEventMouse(x, y, tcell.ButtonPrimary, tcell.ModNone), s.focus)
	return consumed
}

// click presses and releases the left button on a cell of a primitive.
func (s *stage) click(p tview.Primitive, x, y int) *stage {
	s.t.Helper()
	s.mouse(p, tview.MouseLeftDown, x, y)
	s.mouse(p, tview.MouseLeftClick, x, y)
	return s
}

// lines is what the screen shows, one string per row.
func (s *stage) lines() []string {
	s.t.Helper()
	cells, w, h := s.screen.GetContents()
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

// line is a row of the screen without the blanks at its end.
func (s *stage) line(y int) string {
	s.t.Helper()
	return strings.TrimRight(s.lines()[y], " ")
}

func (s *stage) text() string {
	s.t.Helper()
	return strings.Join(s.lines(), "\n")
}

// style is the style of a cell: its colours and its attributes.
func (s *stage) style(x, y int) (fg, bg tcell.Color, attributes tcell.AttrMask) {
	s.t.Helper()
	cells, w, _ := s.screen.GetContents()
	return cells[y*w+x].Style.Decompose()
}

// want fails when rows of the screen, from the first one, are not these.
func (s *stage) want(rows ...string) *stage {
	s.t.Helper()
	for y, row := range rows {
		if got := s.line(y); got != row {
			s.t.Errorf("row %d is %q, want %q\n%s", y, got, row, s.text())
		}
	}
	return s
}

func (s *stage) contains(parts ...string) *stage {
	s.t.Helper()
	text := s.text()
	for _, part := range parts {
		if !strings.Contains(text, part) {
			s.t.Errorf("the screen lacks %q:\n%s", part, text)
		}
	}
	return s
}

func (s *stage) lacks(parts ...string) *stage {
	s.t.Helper()
	text := s.text()
	for _, part := range parts {
		if strings.Contains(text, part) {
			s.t.Errorf("the screen still shows %q:\n%s", part, text)
		}
	}
	return s
}

// plainASCII fails when the screen shows a character outside ASCII, or a colour.
func (s *stage) plainASCII() {
	s.t.Helper()
	cells, _, _ := s.screen.GetContents()
	for _, c := range cells {
		for _, r := range c.Runes {
			if r > 127 {
				s.t.Fatalf("%q is not ASCII:\n%s", r, s.text())
			}
		}
		if fg, bg, _ := c.Style.Decompose(); fg != tcell.ColorDefault || bg != tcell.ColorDefault {
			s.t.Fatalf("a colour is drawn without colours: %v on %v\n%s", fg, bg, s.text())
		}
	}
}
