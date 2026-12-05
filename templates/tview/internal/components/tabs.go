package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Tabs is a row of tabs, one open at a time, with the text of the open one under it: ← → open the previous or the
// next one, round the row, and a click opens the tab under the pointer. The open tab is underlined, in the focus
// style while the tabs have the focus. tview has no tabs; this is written as tview writes its own primitives.
type Tabs struct {
	*tview.Box
	th     *theme.Theme
	labels []string
	texts  []string
	active int
}

// NewTabs makes a row without tabs.
func NewTabs(th *theme.Theme) *Tabs { return &Tabs{Box: tview.NewBox(), th: th} }

// SetTabs sets the name and the text of each tab; the open one stays open.
func (t *Tabs) SetTabs(labels, texts []string) *Tabs {
	t.labels, t.texts = labels, texts
	t.active = max(0, min(t.active, len(labels)-1))
	return t
}

// Active is the index of the open tab.
func (t *Tabs) Active() int { return t.active }

func (t *Tabs) text(width int) []string {
	if t.active >= len(t.texts) {
		return nil
	}
	return Wrap(t.texts[t.active], width-1)
}

// Height is the height of the tabs at a width: the row and the text of the open tab.
func (t *Tabs) Height(width int) int { return 1 + len(t.text(width)) }

// Draw draws the row of tabs and the text of the open one.
func (t *Tabs) Draw(screen tcell.Screen) {
	x, y, w, h := t.GetRect()
	if w <= 0 || h <= 0 {
		return
	}
	th := *t.th
	Fill(screen, x, y, w, h, plain(th.Text))
	col := x
	for i, label := range t.labels {
		if i > 0 {
			col += Print(screen, col, y, x+w-col, string(th.Sym.Vertical), th.Border)
		}
		style := th.Muted
		if i == t.active {
			style = th.Bold.Underline(true)
			if t.HasFocus() {
				style = th.Focus.Underline(true)
			}
		}
		col += Print(screen, col, y, x+w-col, " "+label+" ", style)
	}
	for i, line := range t.text(w) {
		if 1+i >= h {
			break
		}
		Print(screen, x+1, y+1+i, w-1, line, th.Text)
	}
}

// open opens a tab, round the row.
func (t *Tabs) open(index int) {
	if n := len(t.labels); n > 0 {
		t.active = (index + n) % n
	}
}

// InputHandler takes ← and →.
func (t *Tabs) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	return t.WrapInputHandler(func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
		switch event.Key() {
		case tcell.KeyLeft:
			t.open(t.active - 1)
		case tcell.KeyRight:
			t.open(t.active + 1)
		}
	})
}

// MouseHandler gives the focus to the tabs and opens the tab under a click.
func (t *Tabs) MouseHandler() mouseHandler {
	return t.WrapMouseHandler(func(
		action tview.MouseAction, event *tcell.EventMouse, setFocus func(p tview.Primitive),
	) (consumed bool, capture tview.Primitive) {
		px, py := event.Position()
		if !t.InRect(px, py) {
			return false, nil
		}
		switch action {
		case tview.MouseLeftDown:
			setFocus(t)
			return true, nil
		case tview.MouseLeftClick:
			x, y, _, _ := t.GetRect()
			col := x
			for i, label := range t.labels {
				end := col + Width(label) + 2
				if py == y && px >= col && px < end {
					t.open(i)
					break
				}
				col = end + 1
			}
			return true, nil
		}
		return false, nil
	})
}
