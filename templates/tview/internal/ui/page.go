package ui

import (
	// @bodyshell:if agents
	"github.com/gdamore/tcell/v2"
	// @bodyshell:end
	"github.com/rivo/tview"

	"bodyshell/internal/components"
)

// Page is one page of the app: a column of primitives, which the shell shows in the content area and scrolls. The
// shell gives the focus to the page's controls with Tab; each control takes its own keys, as tview's primitives do.
type Page interface {
	// Title is the key of the page's name, in the pane and the header.
	Title() string
	// Body is the column the content area shows.
	Body() *components.Scroll
	// Controls are the primitives that take the focus, in the order Tab follows. A page without any only scrolls.
	Controls() []tview.Primitive
	// Refresh writes the page's texts and values again: once at launch, then after each change of a setting.
	Refresh(c *Context)
	// Hints are the keys of the control that has the focus, for the status bar.
	Hints(c *Context) []Hint
	// Leave closes what the page opened (a list) when the focus goes elsewhere; setFocus is the application's.
	Leave(setFocus func(p tview.Primitive))
}

// @bodyshell:if agents
// filler is a page that fills the content area with a layout of its own rather than a scrolling column, as the
// Agent page does with its conversation over its composer. The content area shows its layout with no blank row
// above it; while the page has the focus, its Key takes the keys before the shell (nil for a key it has dealt
// with), and its Hints list every key of the status bar but the help's, or Ctrl+C's while a field takes the text.
type filler interface {
	Layout() tview.Primitive
	Key(event *tcell.EventKey) *tcell.EventKey
}

// @bodyshell:end
// Hint is a key and its action, in the status bar.
type Hint struct {
	Key    string
	Action string
}

// basePage gives a page its column and the methods a page without controls does not need.
type basePage struct {
	body *components.Scroll
}

func (p *basePage) Body() *components.Scroll  { return p.body }
func (*basePage) Controls() []tview.Primitive { return nil }
func (*basePage) Hints(*Context) []Hint       { return nil }
func (*basePage) Leave(func(tview.Primitive)) {}

// focused is the index of the control that has the focus, -1 when none has.
func focused(controls []tview.Primitive) int {
	for i, c := range controls {
		if c.HasFocus() {
			return i
		}
	}
	return -1
}

// usesUpDown tells whether ↑ ↓ belong to a control (a list, a table, an open dropdown) rather than moving the focus
// to the control before or after it.
func usesUpDown(p tview.Primitive) bool {
	u, ok := p.(interface{ UsesUpDown() bool })
	return ok && u.UsesUpDown()
}

// takesText tells whether a control is a text field: letters, digits and "?" then go to it.
func takesText(p tview.Primitive) bool {
	t, ok := p.(interface{ TakesText() bool })
	return ok && t.TakesText()
}

// labelColumn gives the column where the values of the Appearance and About pages start: 29 cells when the page is
// wide, else just after the longest label.
func labelColumn(labels func() []string) func(width int) int {
	return func(width int) int {
		if width >= 80 {
			return 29
		}
		n := 0
		for _, l := range labels() {
			n = max(n, components.Width(l))
		}
		return n + 3
	}
}
