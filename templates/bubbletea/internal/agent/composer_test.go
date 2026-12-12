package agent

import (
	"strings"
	"testing"

	tea "charm.land/bubbletea/v2"
)

func TestComposer(t *testing.T) {
	c := NewComposer()
	same(t, "placeholder", c.View(unicode, 30, "Write a message"), "> Write a message")
	c.Focus()
	for _, r := range "q?2" {
		c.Update(tea.KeyPressMsg{Code: r, Text: string(r)})
	}
	if c.Value() != "q?2" {
		t.Fatalf("letters, digits and ? are text: %q", c.Value())
	}
	for range 7 {
		c.Update(tea.KeyPressMsg{Code: 'j', Mod: tea.ModCtrl})
		c.Update(tea.KeyPressMsg{Code: 'x', Text: "x"})
	}
	if n := strings.Count(c.Value(), "\n"); n != 7 {
		t.Fatalf("Ctrl+J adds a line: %d", n)
	}
	got := c.View(ascii, 30, "")
	if len(got) != composerLines {
		t.Fatalf("the composer grows to five lines, then scrolls: %d", len(got))
	}
	fits(t, "composer", got, 30)
	c.Reset()
	if got := c.View(unicode, 30, ""); len(got) != 1 || !strings.HasPrefix(plain(got)[0], ">") {
		t.Fatalf("an empty composer is one line: %q", plain(got))
	}
	c.Update(tea.KeyPressMsg{Code: 'b', Mod: tea.ModCtrl})
	c.Update(tea.KeyPressMsg{Code: tea.KeyEnter})
	if c.Value() != "" {
		t.Fatalf("Enter and Ctrl+B are left to the page and the shell: %q", c.Value())
	}
}
