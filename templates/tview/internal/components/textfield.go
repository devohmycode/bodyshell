package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// TextField is tview's InputField in the app's look: a one-line text field with a placeholder while it is empty.
// While it has the focus it takes every key but the ones the shell keeps: Tab, Esc, ↑ ↓, PgUp, PgDn, Ctrl+B and
// Ctrl+C.
type TextField struct {
	*tview.InputField
	th    *theme.Theme
	width int
}

// NewTextField makes an empty field width cells wide that takes at most limit characters.
func NewTextField(th *theme.Theme, width, limit int) *TextField {
	f := &TextField{InputField: tview.NewInputField(), th: th, width: width}
	f.SetFieldWidth(width).SetAcceptanceFunc(tview.InputFieldMaxLength(limit))
	return f
}

// TakesText tells the shell that letters, digits and "?" are text here, not shortcuts.
func (f *TextField) TakesText() bool { return true }

// Width is the width of the field.
func (f *TextField) Width() int { return f.width }

// Draw gives the field the theme of the moment, then lets tview draw it.
func (f *TextField) Draw(screen tcell.Screen) {
	th := *f.th
	field := th.Field()
	f.SetBackgroundColor(th.Color(theme.Background))
	f.SetFieldStyle(field).SetPlaceholderStyle(field.Foreground(th.Color(theme.TextMuted)))
	f.InputField.Draw(screen)
}
