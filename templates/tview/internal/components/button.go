package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Button is tview's Button in the app's look: "[ Label ]", on the accent colour while it has the focus (in reverse
// video where the terminal keeps its own colours). Enter presses it, as in tview, and so does Space; a click too.
type Button struct {
	*tview.Button
	th      *theme.Theme
	text    string
	surface bool // it stands on the surface colour: in a dialog
	danger  bool // it deletes something: its label takes the danger colour
}

// NewButton makes a button.
func NewButton(th *theme.Theme, text string) *Button {
	b := &Button{Button: tview.NewButton(""), th: th}
	b.SetInputCapture(spaceIsEnter)
	return b.SetText(text)
}

// spaceIsEnter is an input capture that turns Space into Enter, for the tview primitives that only take Enter.
func spaceIsEnter(event *tcell.EventKey) *tcell.EventKey {
	if event.Key() == tcell.KeyRune && event.Rune() == ' ' {
		return tcell.NewEventKey(tcell.KeyEnter, 0, tcell.ModNone)
	}
	return event
}

// SetText sets the label, written between brackets.
func (b *Button) SetText(text string) *Button {
	b.text = "[ " + text + " ]"
	b.SetLabel(tview.Escape(b.text)) // tview reads style tags in a label: the brackets must not look like one
	return b
}

// OnSurface makes the button stand on the surface colour, inside a dialog.
func (b *Button) OnSurface() *Button {
	b.surface = true
	return b
}

// Danger marks a button that deletes something.
func (b *Button) Danger() *Button {
	b.danger = true
	return b
}

// Width is the width of the label with its brackets.
func (b *Button) Width() int { return Width(b.text) }

// Draw gives the button the theme of the moment, then lets tview draw it.
func (b *Button) Draw(screen tcell.Screen) {
	th := *b.th
	style := th.Text
	if b.danger {
		style = th.Danger
	}
	if b.surface {
		style = th.OnSurface(style)
	}
	b.SetStyle(style).SetActivatedStyle(th.Selected)
	b.Button.Draw(screen)
}
