package components

import (
	"time"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// ToastDuration is how long a notification stays on screen.
const ToastDuration = 3 * time.Second

// Kind says what a notification is about, which sets the colour of its border.
type Kind int

const (
	Info Kind = iota
	Success
	Failure
)

// Toast is a notification: a short message in a box, over the bottom right corner of the screen, that goes away
// by itself. A new one replaces the one on screen. It never takes the focus nor a key: the shell draws it after
// everything else and takes it away when its time is up.
type Toast struct {
	th      *theme.Theme
	frame   Frame
	box     *tview.Box
	id      int
	text    string
	kind    Kind
	visible bool
}

// NewToast makes a notification, hidden until Show.
func NewToast(th *theme.Theme) *Toast {
	t := &Toast{th: th, box: tview.NewBox()}
	t.frame = Frame{Surface: true, PadSide: 1, Edge: func(th theme.Theme) tcell.Style {
		switch t.kind {
		case Success:
			return th.Success
		case Failure:
			return th.Danger
		}
		return th.BorderFocus
	}}
	t.frame.Attach(t.box, th)
	return t
}

// Show puts a message on screen and returns its number, to give to Expire once ToastDuration has passed.
func (t *Toast) Show(text string, kind Kind) int {
	t.id++
	t.text, t.kind, t.visible = text, kind, true
	return t.id
}

// Expire takes the notification away when its time is up; the number of an older one changes nothing.
func (t *Toast) Expire(id int) {
	if id == t.id {
		t.visible = false
	}
}

// Visible tells whether a notification is on screen.
func (t *Toast) Visible() bool { return t.visible }

// Text is the message on screen.
func (t *Toast) Text() string { return t.text }

// Draw draws the notification at most maxWidth cells wide, its bottom right corner at the cell (right, bottom).
func (t *Toast) Draw(screen tcell.Screen, right, bottom, maxWidth int) {
	if !t.visible || maxWidth < 8 {
		return
	}
	th := *t.th
	width := min(maxWidth, Width(t.text)+4)
	lines := Wrap(t.text, width-4)
	height := len(lines) + 2
	t.box.SetRect(right-width+1, bottom-height+1, width, height)
	t.box.Draw(screen)
	x, y, w, _ := t.box.GetInnerRect()
	for i, line := range lines {
		Print(screen, x, y+i, w, line, th.OnSurface(th.Text))
	}
}
