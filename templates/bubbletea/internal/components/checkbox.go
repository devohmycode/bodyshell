package components

import (
	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/theme"
)

// Checkbox is a box to tick: Enter or Space ticks or clears it. It draws "[✓] label", "[x] label" in ASCII.
type Checkbox struct {
	Checked bool
}

// HandleKey takes a key and reports whether it was the checkbox's.
func (c *Checkbox) HandleKey(k tea.KeyPressMsg) bool {
	switch k.String() {
	case "enter", "space":
		c.Checked = !c.Checked
		return true
	}
	return false
}

// View draws the checkbox and its label.
func (c *Checkbox) View(t theme.Theme, label string, focused bool) string {
	mark := t.Sym.CheckOff
	if c.Checked {
		mark = t.Sym.CheckOn
	}
	style := t.Text
	if focused {
		style = t.Focus
	}
	return style.Render(mark + " " + label)
}
