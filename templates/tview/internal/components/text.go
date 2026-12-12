package components

import (
	"strings"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Sized is a primitive whose height follows the width it is given: a wrapped text, a row of cards.
type Sized interface {
	Height(width int) int
}

// Wide is a primitive with a width of its own, narrower than the column it stands in: a button.
type Wide interface {
	Width() int
}

// mouseHandler is the function tview asks a primitive for, to give it the mouse: it tells whether it took the
// event, and which primitive gets the mouse events that follow.
type mouseHandler = func(
	action tview.MouseAction, event *tcell.EventMouse, setFocus func(p tview.Primitive),
) (consumed bool, capture tview.Primitive)

// ignoreMouse is the mouse handler of a primitive that takes no click: a text never takes the focus.
func ignoreMouse(tview.MouseAction, *tcell.EventMouse, func(tview.Primitive)) (bool, tview.Primitive) {
	return false, nil
}

// plain is a style's background alone, to paint the cells around a text without its bold or underline.
func plain(style tcell.Style) tcell.Style {
	_, bg, _ := style.Decompose()
	return tcell.StyleDefault.Background(bg)
}

// Text is a text that wraps to the width it is given: a title, a paragraph, a hint. Its style is a role of the
// theme, read when it is drawn. It never takes the focus, and an empty text takes no line.
type Text struct {
	*tview.Box
	th      *theme.Theme
	text    string
	role    theme.Role
	prefix  string      // written before the first line; the next lines start under the text
	surface bool        // drawn on the surface colour
	cutLeft bool        // kept on one line, cut on the left, rather than wrapped
	focused func() bool // while it tells true, the text takes the focus style
}

// NewText makes a text in a role of the theme.
func NewText(th *theme.Theme, role theme.Role, text string) *Text {
	return &Text{Box: tview.NewBox(), th: th, role: role, text: text}
}

// SetText replaces the text.
func (t *Text) SetText(text string) *Text {
	t.text = text
	return t
}

// GetText is the text.
func (t *Text) GetText() string { return t.text }

// SetPrefix writes a prefix before the first line, such as "  1. "; the lines after it start under the text.
func (t *Text) SetPrefix(prefix string) *Text {
	t.prefix = prefix
	return t
}

// SetIndent leaves n cells empty before every line.
func (t *Text) SetIndent(n int) *Text { return t.SetPrefix(strings.Repeat(" ", n)) }

// OnSurface draws the text on the surface colour, inside a card or a dialog.
func (t *Text) OnSurface() *Text {
	t.surface = true
	return t
}

// CutLeft keeps the text on one line and cuts its start when it is too long, as suits a path.
func (t *Text) CutLeft() *Text {
	t.cutLeft = true
	return t
}

// FocusWith makes the text take the focus style while focused tells true: the heading of a control follows it.
func (t *Text) FocusWith(focused func() bool) *Text {
	t.focused = focused
	return t
}

func (t *Text) lines(width int) []string {
	if t.text == "" {
		return nil
	}
	room := width - Width(t.prefix)
	if t.cutLeft {
		return []string{CutLeft(t.text, room, t.th.Sym.Ellipsis)}
	}
	return Wrap(t.text, room)
}

// Height is the number of lines the text takes at a width.
func (t *Text) Height(width int) int { return len(t.lines(width)) }

// Draw draws the text in its box.
func (t *Text) Draw(screen tcell.Screen) {
	x, y, w, h := t.GetRect()
	if w <= 0 || h <= 0 {
		return
	}
	th := *t.th
	style := th.Style(t.role)
	if t.focused != nil && t.focused() {
		style = th.Focus
	}
	if t.surface {
		style = th.OnSurface(style)
	}
	Fill(screen, x, y, w, h, plain(style))
	indent := Width(t.prefix)
	for i, line := range t.lines(w) {
		if i >= h {
			break
		}
		if i == 0 {
			Print(screen, x, y, w, t.prefix, style)
		}
		Print(screen, x+indent, y+i, w-indent, line, style)
	}
}

// MouseHandler takes no click.
func (t *Text) MouseHandler() mouseHandler {
	return ignoreMouse
}

// Span is a piece of a line in one style.
type Span struct {
	Text string
	Role theme.Role
}

// Line is one line made of pieces in several styles, some against its left edge and some against its right one:
// the header and the status bar. The pieces on the right are left out when both sides do not fit.
type Line struct {
	*tview.Box
	th    *theme.Theme
	left  []Span
	right []Span
}

// NewLine makes an empty line.
func NewLine(th *theme.Theme) *Line { return &Line{Box: tview.NewBox(), th: th} }

// Set replaces the pieces of the line.
func (l *Line) Set(left, right []Span) *Line {
	l.left, l.right = left, right
	return l
}

func spansWidth(spans []Span) int {
	n := 0
	for _, s := range spans {
		n += Width(s.Text)
	}
	return n
}

// Draw draws the line in its box.
func (l *Line) Draw(screen tcell.Screen) {
	x, y, w, h := l.GetRect()
	if w <= 0 || h <= 0 {
		return
	}
	th := *l.th
	Fill(screen, x, y, w, h, plain(th.Text))
	col := x
	for _, s := range l.left {
		col += Print(screen, col, y, x+w-col, s.Text, th.Style(s.Role))
	}
	if rw := spansWidth(l.right); rw > 0 && spansWidth(l.left)+1+rw <= w {
		col = x + w - rw
		for _, s := range l.right {
			col += Print(screen, col, y, x+w-col, s.Text, th.Style(s.Role))
		}
	}
}

// MouseHandler takes no click.
func (l *Line) MouseHandler() mouseHandler {
	return ignoreMouse
}

// Rule is a horizontal rule, drawn with the symbols' line in the border colour.
type Rule struct {
	*tview.Box
	th *theme.Theme
}

// NewRule makes a rule.
func NewRule(th *theme.Theme) *Rule { return &Rule{Box: tview.NewBox(), th: th} }

// Draw draws the rule across its box.
func (r *Rule) Draw(screen tcell.Screen) {
	x, y, w, h := r.GetRect()
	if h <= 0 {
		return
	}
	for col := x; col < x+w; col++ {
		screen.SetContent(col, y, r.th.Sym.Horizontal, nil, r.th.Border)
	}
}

// MouseHandler takes no click.
func (r *Rule) MouseHandler() mouseHandler {
	return ignoreMouse
}
