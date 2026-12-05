package agent

import (
	"strings"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/components"
	"bodyshell/internal/theme"
)

// The composer grows from one line to this many, then scrolls.
const composerLines = 5

// Composer is the field where a message is written: tview's TextArea in the app's look, with its prompt mark ">" and
// a placeholder, one line that grows to five, then scrolls. Enter sends the message; Ctrl+J, or Alt+Enter and
// Shift+Enter where the terminal reports them, adds a line; ↑ in an empty composer brings back the last message
// sent. While the agent answers, it takes no text and its placeholder says why. Tab, Esc, Ctrl+B, PgUp and PgDn are
// the page's and the shell's, which take them first.
type Composer struct {
	*tview.TextArea
	look    func() Look
	state   func() State
	send    func(text string)
	history []string // the messages sent, the last one last
}

// NewComposer makes an empty composer. look gives the look of the moment, state what the agent is doing, and send
// gets each message, already trimmed, as Enter sends it.
func NewComposer(look func() Look, state func() State, send func(text string)) *Composer {
	c := &Composer{TextArea: tview.NewTextArea(), look: look, state: state, send: send}
	c.SetWrap(true).SetWordWrap(true).SetLabel("> ").SetLabelWidth(2)
	return c
}

// busy tells whether the agent answers: the composer then takes no text.
func (c *Composer) busy() bool { return c.state != nil && c.state().Busy() }

// TakesText tells the shell that letters, digits and "?" are text here, while the agent does not answer.
func (c *Composer) TakesText() bool { return !c.busy() }

// UsesUpDown keeps ↑ ↓ in the composer: they move between its lines, and ↑ brings back the last message.
func (c *Composer) UsesUpDown() bool { return true }

// Height is the number of lines the composer takes at a width: one, growing with its text up to five.
func (c *Composer) Height(width int) int {
	room := max(1, width-2)
	n := 0
	for _, paragraph := range strings.Split(c.GetText(), "\n") {
		n += max(1, len(components.Wrap(paragraph, room)))
	}
	return max(1, min(composerLines, n))
}

// Draw gives the text area the look of the moment and its placeholder, then lets tview draw it.
func (c *Composer) Draw(screen tcell.Screen) {
	l := c.look()
	t := l.Theme
	placeholder := l.T("agent.placeholder")
	switch {
	case c.state != nil && c.state() == StateWaitingApproval:
		placeholder = l.T("agent.waiting")
	case c.busy():
		placeholder = ""
	}
	c.SetPlaceholder(placeholder)
	c.SetBackgroundColor(t.Color(theme.Background))
	c.SetTextStyle(t.Text).SetPlaceholderStyle(t.Muted).SetLabelStyle(t.Accent).SetSelectedStyle(t.Selected)
	// The text area scrolled while it was shorter: once the composer has grown to hold every line, they all show.
	if _, _, w, h := c.GetRect(); c.Height(w) <= h {
		c.SetOffset(0, 0)
	}
	c.TextArea.Draw(screen)
}

// submit sends the message written, and empties the composer.
func (c *Composer) submit() {
	text := strings.TrimSpace(c.GetText())
	if text == "" {
		return
	}
	c.history = append(c.history, text)
	c.SetText("", false)
	if c.send != nil {
		c.send(text)
	}
}

// newline is the key that makes tview's text area add a line.
var newline = tcell.NewEventKey(tcell.KeyEnter, 0, tcell.ModNone)

// InputHandler sends on Enter, adds a line on Ctrl+J (Alt+Enter, Shift+Enter), brings back the last message on ↑
// in an empty composer, and gives the other keys to the text area; it takes none while the agent answers.
func (c *Composer) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	area := c.TextArea.InputHandler()
	return func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
		if c.busy() {
			return
		}
		switch event.Key() {
		case tcell.KeyEnter:
			if event.Modifiers()&(tcell.ModAlt|tcell.ModShift) != 0 {
				area(newline, setFocus)
				return
			}
			c.submit()
			return
		case tcell.KeyCtrlJ:
			area(newline, setFocus)
			return
		case tcell.KeyUp:
			if c.GetText() == "" && len(c.history) > 0 {
				c.SetText(c.history[len(c.history)-1], true)
				return
			}
		}
		area(event, setFocus)
	}
}

// PasteHandler takes a pasted text, unless the agent answers.
func (c *Composer) PasteHandler() func(text string, setFocus func(p tview.Primitive)) {
	area := c.TextArea.PasteHandler()
	return func(text string, setFocus func(p tview.Primitive)) {
		if !c.busy() {
			area(text, setFocus)
		}
	}
}

// MouseHandler lets the text area take the clicks, giving the focus to the composer rather than to it.
func (c *Composer) MouseHandler() func(tview.MouseAction, *tcell.EventMouse, func(tview.Primitive)) (bool, tview.Primitive) {
	area := c.TextArea.MouseHandler()
	return func(action tview.MouseAction, event *tcell.EventMouse, setFocus func(p tview.Primitive)) (bool, tview.Primitive) {
		consumed, capture := area(action, event, func(tview.Primitive) { setFocus(c) })
		if capture == c.TextArea {
			capture = c
		}
		return consumed, capture
	}
}
