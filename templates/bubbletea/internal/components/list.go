package components

import (
	"fmt"
	"io"

	"charm.land/bubbles/v2/list"
	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/theme"
)

// List is a selectable list, on Bubbles' list: ↑ ↓ (or k j, Home, End) move the cursor, Enter or Space chooses the
// item under it. Its items are keys, turned into texts when it is drawn.
type List struct {
	model    list.Model
	delegate *listDelegate
	chosen   int
}

// NewList makes a list of items showing height rows.
func NewList(items []string, height int) List {
	d := &listDelegate{label: func(s string) string { return s }}
	its := make([]list.Item, len(items))
	for i, s := range items {
		its[i] = listItem(s)
	}
	m := list.New(its, d, 20, height)
	m.SetShowTitle(false)
	m.SetShowStatusBar(false)
	m.SetShowHelp(false)
	m.SetShowPagination(false)
	m.SetFilteringEnabled(false)
	m.DisableQuitKeybindings()
	return List{model: m, delegate: d, chosen: -1}
}

// Index is the item under the cursor.
func (l *List) Index() int { return l.model.Index() }

// Chosen is the item chosen with Enter, -1 before any.
func (l *List) Chosen() int { return l.chosen }

// HandleKey takes a key; it reports whether an item was chosen and whether the key was the list's.
func (l *List) HandleKey(k tea.KeyPressMsg) (chosen, handled bool) {
	switch k.String() {
	case "up", "k", "down", "j", "home", "end":
		l.model, _ = l.model.Update(k)
		return false, true
	case "enter", "space":
		l.chosen = l.model.Index()
		return true, true
	}
	return false, false
}

// View draws the list width cells wide; label turns an item into its text.
func (l *List) View(t theme.Theme, width int, focused bool, label func(string) string) string {
	l.delegate.theme, l.delegate.focused, l.delegate.width, l.delegate.label = t, focused, width, label
	l.model.SetWidth(width)
	return l.model.View()
}

type listItem string

func (i listItem) FilterValue() string { return string(i) }

// listDelegate draws one row: the pointer on the cursor's row, the accent when the list has the focus.
type listDelegate struct {
	theme   theme.Theme
	focused bool
	width   int
	label   func(string) string
}

func (d *listDelegate) Height() int                         { return 1 }
func (d *listDelegate) Spacing() int                        { return 0 }
func (d *listDelegate) Update(tea.Msg, *list.Model) tea.Cmd { return nil }

func (d *listDelegate) Render(w io.Writer, m list.Model, index int, item list.Item) {
	t := d.theme
	pointer := " "
	if index == m.Index() {
		pointer = t.Sym.Pointer
	}
	line := Pad(" "+pointer+" "+d.label(string(item.(listItem))), d.width)
	switch {
	case index == m.Index() && d.focused:
		line = t.Selected.Render(line)
	case index == m.Index():
		line = t.SelectedBlur.Render(line)
	default:
		line = t.Text.Render(line)
	}
	fmt.Fprint(w, line)
}
