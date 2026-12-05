package components

import (
	"strings"

	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/theme"
)

// Tabs is a row of tabs, one open at a time: ← → open the previous or next one, round the row. The owner draws
// the open tab's content below.
type Tabs struct {
	Active int
	Count  int
}

// HandleKey takes a key and reports whether it was the tabs'.
func (tb *Tabs) HandleKey(k tea.KeyPressMsg) bool {
	if tb.Count == 0 {
		return false
	}
	switch k.String() {
	case "left":
		tb.Active = (tb.Active + tb.Count - 1) % tb.Count
	case "right":
		tb.Active = (tb.Active + 1) % tb.Count
	default:
		return false
	}
	return true
}

// View draws the tabs' labels; the open one is underlined, in the accent when the tabs have the focus.
func (tb *Tabs) View(t theme.Theme, labels []string, focused bool) string {
	parts := make([]string, len(labels))
	for i, l := range labels {
		switch {
		case i == tb.Active && focused:
			parts[i] = t.Focus.Underline(true).Render(" " + l + " ")
		case i == tb.Active:
			parts[i] = t.Bold.Underline(true).Render(" " + l + " ")
		default:
			parts[i] = t.Muted.Render(" " + l + " ")
		}
	}
	return strings.Join(parts, t.Border.Render(t.Sym.Vertical))
}
