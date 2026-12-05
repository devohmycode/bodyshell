package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// List is tview's List in the app's look: a selectable list. ↑ ↓ (or k j, Home, End) move the cursor, Enter or
// Space chooses the item under it, and so does a click. The cursor's row is drawn on the accent colour while the
// list has the focus, on the surface colour otherwise.
type List struct {
	*tview.List
	th     *theme.Theme
	items  []string
	chosen int
	choose func(index int)
}

// NewList makes an empty list.
func NewList(th *theme.Theme) *List {
	l := &List{List: tview.NewList(), th: th, chosen: -1}
	l.ShowSecondaryText(false).SetHighlightFullLine(true).SetWrapAround(false).SetUseStyleTags(false, false)
	l.SetSelectedFunc(func(index int, _, _ string, _ rune) {
		l.chosen = index
		if l.choose != nil {
			l.choose(index)
		}
	})
	l.SetInputCapture(func(event *tcell.EventKey) *tcell.EventKey {
		switch event.Key() {
		case tcell.KeyLeft, tcell.KeyRight, tcell.KeyTab, tcell.KeyBacktab:
			return nil // tview would scroll the list sideways, or move in it with Tab
		}
		return event
	})
	return l
}

// SetItems sets the items of the list; the cursor stays where it is.
func (l *List) SetItems(items []string) *List {
	current := l.GetCurrentItem()
	l.items = items
	l.Clear()
	for _, item := range items {
		l.AddItem(item, "", 0, nil)
	}
	l.SetCurrentItem(max(0, min(current, len(items)-1)))
	return l
}

// Chosen is the item chosen with Enter, -1 before any.
func (l *List) Chosen() int { return l.chosen }

// SetChosenFunc sets the function called when the user chooses an item.
func (l *List) SetChosenFunc(choose func(index int)) *List {
	l.choose = choose
	return l
}

// UsesUpDown tells that ↑ ↓ move in the list, rather than between the controls of the page.
func (l *List) UsesUpDown() bool { return true }

// Draw gives the list the theme of the moment and the pointer of its cursor's row, then lets tview draw it.
func (l *List) Draw(screen tcell.Screen) {
	th := *l.th
	l.SetBackgroundColor(th.Color(theme.Background))
	l.SetMainTextStyle(th.Text)
	if l.HasFocus() {
		l.SetSelectedStyle(th.Selected)
	} else {
		l.SetSelectedStyle(th.SelectedBlur)
	}
	for i, item := range l.items {
		pointer := " "
		if i == l.GetCurrentItem() {
			pointer = th.Sym.Pointer
		}
		l.SetItemText(i, " "+pointer+" "+item, "")
	}
	l.List.Draw(screen)
}
