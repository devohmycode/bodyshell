package agent

import (
	"strings"
	"testing"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

func TestComposer(t *testing.T) {
	state := StateReady
	var sent []string
	look := unicode
	c := NewComposer(func() Look { return look }, func() State { return state }, func(text string) { sent = append(sent, text) })
	cv := newCanvas(t, 30, 1)
	if got := cv.draw(c).rows()[0]; got != "> Write a message" {
		t.Fatalf("the prompt and the placeholder: %q", got)
	}
	if fg, _, _ := cv.style(0, 0).Decompose(); fg != unicode.Theme.Color(theme.Accent) {
		t.Errorf("the prompt is in the accent colour, got %v", fg)
	}
	if fg, _, _ := cv.style(2, 0).Decompose(); fg != unicode.Theme.Color(theme.TextMuted) {
		t.Errorf("the placeholder is muted, got %v", fg)
	}
	if !c.TakesText() || !c.UsesUpDown() {
		t.Fatal("the composer takes letters, digits and ?, and ↑ ↓")
	}
	for _, r := range "q?2" {
		keyOn(c, tcell.KeyRune, r, tcell.ModNone)
	}
	if c.GetText() != "q?2" {
		t.Fatalf("letters, digits and ? are text: %q", c.GetText())
	}
	for range 7 {
		keyOn(c, tcell.KeyCtrlJ, 0, tcell.ModCtrl)
		keyOn(c, tcell.KeyRune, 'x', tcell.ModNone)
	}
	if n := strings.Count(c.GetText(), "\n"); n != 7 {
		t.Fatalf("Ctrl+J adds a line: %d", n)
	}
	keyOn(c, tcell.KeyEnter, 0, tcell.ModAlt)
	if n := strings.Count(c.GetText(), "\n"); n != 8 {
		t.Fatalf("Alt+Enter adds a line: %d", n)
	}
	if h := c.Height(30); h != composerLines {
		t.Fatalf("the composer grows to five lines, then scrolls: %d", h)
	}
	keyOn(c, tcell.KeyEnter, 0, tcell.ModNone)
	if len(sent) != 1 || !strings.HasPrefix(sent[0], "q?2\nx") || c.GetText() != "" || c.Height(30) != 1 {
		t.Fatalf("Enter sends the message and empties the composer: %q, left %q", sent, c.GetText())
	}
	keyOn(c, tcell.KeyUp, 0, tcell.ModNone)
	if c.GetText() != sent[0] {
		t.Fatalf("↑ in an empty composer brings back the last message: %q", c.GetText())
	}
	c.SetText("", false)

	state = StateWaitingApproval
	look = ascii
	if got := cv.draw(c).rows()[0]; got != "> Waiting for your answer..." {
		t.Fatalf("while the agent waits, the composer says why: %q", got)
	}
	keyOn(c, tcell.KeyRune, 'z', tcell.ModNone)
	c.PasteHandler()("pasted", func(tview.Primitive) {})
	if c.GetText() != "" || c.TakesText() {
		t.Fatalf("no text while the agent answers: %q", c.GetText())
	}
	state = StateWriting
	if got := cv.draw(c).rows()[0]; got != ">" {
		t.Fatalf("while it writes, the composer is empty: %q", got)
	}
	if c.Height(30) != 1 {
		t.Fatal("an empty composer is one line")
	}
}
