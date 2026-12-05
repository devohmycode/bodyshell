package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Field is a setting on a page: a label and, beside it, the control that sets it or the text that shows it. When
// the two do not fit side by side, the control goes under the label. The label takes the focus style while its
// control has the focus.
type Field struct {
	*tview.Box
	th     *theme.Theme
	label  string
	body   tview.Primitive
	column func(width int) int // where the body starts beside the label, for a field of this width
	need   int                 // the width the body needs beside the label, when it has none of its own
}

// NewField makes a field around a control or a text. The column function gives the cell where the body starts
// when it stands beside the label.
func NewField(th *theme.Theme, body tview.Primitive, column func(width int) int) *Field {
	return &Field{Box: tview.NewBox(), th: th, body: body, column: column, need: 20}
}

// SetLabel sets the label.
func (f *Field) SetLabel(label string) *Field {
	f.label = label
	return f
}

// SetNeed sets the width a body without a width of its own needs beside the label (20 cells by default, for a
// wrapped text).
func (f *Field) SetNeed(width int) *Field {
	f.need = width
	return f
}

// bodyRect is where the body stands inside a field of this width at (0, 0): beside the label, or under it.
func (f *Field) bodyRect(width int) (x, y, w, h int) {
	need := f.need
	wide, isWide := f.body.(Wide)
	if isWide {
		need = wide.Width()
	}
	x, y = f.column(width), 0
	if x+need > width {
		x, y = 2, 1
	}
	w = max(0, width-x)
	if isWide {
		w = min(w, need)
	}
	h = 1
	if sized, ok := f.body.(Sized); ok {
		h = sized.Height(w)
	}
	return x, y, w, h
}

// Height is the height of the field at a width.
func (f *Field) Height(width int) int {
	_, y, _, h := f.bodyRect(width)
	return max(1, y+h)
}

// Draw draws the label and the body.
func (f *Field) Draw(screen tcell.Screen) {
	x, y, w, h := f.GetRect()
	if w <= 0 || h <= 0 {
		return
	}
	th := *f.th
	Fill(screen, x, y, w, h, plain(th.Text))
	style := th.Text
	if f.body.HasFocus() {
		style = th.Focus
	}
	Print(screen, x, y, w, f.label, style)
	bx, by, bw, bh := f.bodyRect(w)
	f.body.SetRect(x+bx, y+by, bw, bh)
	f.body.Draw(screen)
}

// Focus gives the focus to the body.
func (f *Field) Focus(delegate func(p tview.Primitive)) { delegate(f.body) }

// HasFocus tells whether the body has the focus.
func (f *Field) HasFocus() bool { return f.body.HasFocus() }

// InputHandler gives the keys to the body.
func (f *Field) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	return f.body.InputHandler()
}

// PasteHandler gives a pasted text to the body.
func (f *Field) PasteHandler() func(text string, setFocus func(p tview.Primitive)) {
	return f.body.PasteHandler()
}

// MouseHandler gives the clicks to the body.
func (f *Field) MouseHandler() mouseHandler {
	return f.body.MouseHandler()
}
