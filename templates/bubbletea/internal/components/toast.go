package components

import (
	"strings"
	"time"

	tea "charm.land/bubbletea/v2"
	"charm.land/lipgloss/v2"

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

// ToastExpiredMsg takes a notification away once its time is up.
type ToastExpiredMsg struct{ ID int }

// Toast is a notification: a short message in a box that goes away by itself. A new one replaces the one on screen.
type Toast struct {
	id      int
	text    string
	kind    Kind
	visible bool
}

// Show puts a message on screen; the command it returns takes it away after ToastDuration.
func (t *Toast) Show(text string, kind Kind) tea.Cmd {
	t.id++
	t.text, t.kind, t.visible = text, kind, true
	id := t.id
	return tea.Tick(ToastDuration, func(time.Time) tea.Msg { return ToastExpiredMsg{ID: id} })
}

// Update hides the notification when its time is up; a message about an older one changes nothing.
func (t *Toast) Update(msg tea.Msg) {
	if m, ok := msg.(ToastExpiredMsg); ok && m.ID == t.id {
		t.visible = false
	}
}

// Visible tells whether a notification is on screen.
func (t *Toast) Visible() bool { return t.visible }

// Text is the message on screen.
func (t *Toast) Text() string { return t.text }

// View draws the notification at most maxWidth cells wide, "" when there is none.
func (t *Toast) View(th theme.Theme, maxWidth int) string {
	if !t.visible || maxWidth < 8 {
		return ""
	}
	var border lipgloss.Style
	switch t.kind {
	case Success:
		border = th.Success
	case Failure:
		border = th.Danger
	default:
		border = th.BorderFocus
	}
	fill := th.OnSurface(th.Text)
	width := min(maxWidth, Width(t.text)+4)
	var body []string
	for _, l := range Wrap(t.text, width-4) {
		body = append(body, fill.Render(" ")+PadWith(fill.Render(l), width-4, fill)+fill.Render(" "))
	}
	f := Frame{Border: th.OnSurface(border), Fill: fill}
	return strings.Join(f.Render(th.Sym, body, width, 0), "\n")
}
