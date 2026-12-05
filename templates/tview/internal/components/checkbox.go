package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Checkbox is tview's Checkbox in the app's look: "[✓] label", "[x] label" in ASCII. Enter or Space ticks or
// clears it, and so does a click. It takes the focus style while it has the focus.
type Checkbox struct {
	*tview.Checkbox
	th   *theme.Theme
	text string
}

// NewCheckbox makes a cleared checkbox.
func NewCheckbox(th *theme.Theme) *Checkbox {
	return &Checkbox{Checkbox: tview.NewCheckbox(), th: th}
}

// SetText sets the label, written after the box.
func (c *Checkbox) SetText(text string) *Checkbox {
	c.text = text
	return c
}

// Width is the width of the box and its label.
func (c *Checkbox) Width() int { return Width(c.th.Sym.CheckOn + " " + c.text) }

// Draw gives the checkbox the theme of the moment, then lets tview draw it. tview writes the label before the
// box; the strings of the box hold the label here, so that it comes after.
func (c *Checkbox) Draw(screen tcell.Screen) {
	th := *c.th
	c.SetBackgroundColor(th.Color(theme.Background))
	c.SetCheckedString(tview.Escape(th.Sym.CheckOn + " " + c.text))
	c.SetUncheckedString(tview.Escape(th.Sym.CheckOff + " " + c.text))
	c.SetCheckedStyle(th.Text).SetUncheckedStyle(th.Text).SetActivatedStyle(th.Focus)
	c.Checkbox.Draw(screen)
}
