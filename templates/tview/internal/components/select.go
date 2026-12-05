package components

import (
	"strings"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// The width of an option's name in a Select, and of the whole field around it: "[ " and "▾ ]".
const (
	selectName  = 21
	selectWidth = selectName + 5
)

// Select is tview's DropDown in the app's look, "[ English              ▾ ]": Enter or Space opens its list, where
// ↑ ↓ move and Enter chooses; ← → change the choice without opening the list. tview would also open the list on
// any letter, to search it; here letters stay the shell's (q, ?, the page numbers).
type Select struct {
	*tview.DropDown
	th      *theme.Theme
	count   int
	quiet   bool // the choice is being set by the app, not by the user
	changed func(index int)
}

// NewSelect makes a dropdown without options.
func NewSelect(th *theme.Theme) *Select {
	s := &Select{DropDown: tview.NewDropDown(), th: th}
	s.SetUseStyleTags(false)
	s.SetInputCapture(func(event *tcell.EventKey) *tcell.EventKey {
		switch event.Key() {
		case tcell.KeyEnter, tcell.KeyEscape:
			return event
		case tcell.KeyUp, tcell.KeyDown, tcell.KeyHome, tcell.KeyEnd, tcell.KeyPgUp, tcell.KeyPgDn:
			if s.IsOpen() {
				return event
			}
		case tcell.KeyLeft, tcell.KeyRight:
			if !s.IsOpen() && s.count > 0 {
				step := 1
				if event.Key() == tcell.KeyLeft {
					step = -1
				}
				current, _ := s.GetCurrentOption()
				s.SetCurrentOption((max(current, 0) + step + s.count) % s.count)
			}
		case tcell.KeyRune:
			if event.Rune() == ' ' {
				return tcell.NewEventKey(tcell.KeyEnter, 0, tcell.ModNone)
			}
		}
		return nil
	})
	return s
}

// SetOptions sets the names of the options, keeping the current choice.
func (s *Select) SetOptions(options []string) *Select {
	current, _ := s.GetCurrentOption()
	padded := make([]string, len(options))
	for i, o := range options {
		o = Cut(o, selectName, s.th.Sym.Ellipsis)
		padded[i] = o + strings.Repeat(" ", selectName-Width(o))
	}
	s.count = len(options)
	s.DropDown.SetOptions(padded, func(_ string, index int) {
		if !s.quiet && s.changed != nil && index >= 0 {
			s.changed(index)
		}
	})
	return s.SetCurrent(current)
}

// SetCurrent makes an option the current one, without calling the function set with SetChangedFunc.
func (s *Select) SetCurrent(index int) *Select {
	s.quiet = true
	s.SetCurrentOption(index)
	s.quiet = false
	return s
}

// Current is the index of the current option.
func (s *Select) Current() int {
	index, _ := s.GetCurrentOption()
	return index
}

// SetChangedFunc sets the function called when the user takes another option.
func (s *Select) SetChangedFunc(changed func(index int)) *Select {
	s.changed = changed
	return s
}

// Close closes the list when it is open, as Esc does; setFocus is the application's SetFocus.
func (s *Select) Close(setFocus func(p tview.Primitive)) {
	if s.IsOpen() {
		s.InputHandler()(tcell.NewEventKey(tcell.KeyEscape, 0, tcell.ModNone), setFocus)
	}
}

// UsesUpDown tells that ↑ ↓ move in the list while it is open, rather than between the controls of the page.
func (s *Select) UsesUpDown() bool { return s.IsOpen() }

// Width is the width of the field.
func (s *Select) Width() int { return selectWidth }

// Draw gives the dropdown the theme of the moment, then lets tview draw it.
func (s *Select) Draw(screen tcell.Screen) {
	th := *s.th
	s.SetBackgroundColor(th.Color(theme.Background))
	s.SetFieldStyle(th.Text).SetFocusedStyle(th.Focus).SetPrefixStyle(th.Text)
	list := th.Text
	if th.Paints() {
		list = th.OnSurface(th.Text)
	}
	s.SetListStyles(list, th.Selected)
	s.SetTextOptions("  ", "   ", "[ ", th.Sym.DropDown+" ]", "")
	s.DropDown.Draw(screen)
}
