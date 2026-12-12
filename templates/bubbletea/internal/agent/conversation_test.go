package agent

import (
	"strings"
	"testing"
)

func TestConversationFollowsLetsGoAndComesBack(t *testing.T) {
	var c Conversation
	for i := range 6 {
		c = Apply(c, Message{Who: You, Text: strings.Repeat("word ", i+1)}, t0)
	}
	v := NewConversationView()
	lines, where := v.Lines(unicode, c, 40, NoSelection)
	if len(lines) != 6*2+5 || where[Ref{5, 0}] != [2]int{lines5(lines), len(lines)} {
		t.Fatalf("six turns of two lines and five blank lines: %d %v", len(lines), where[Ref{5, 0}])
	}
	win := plain(v.Window(unicode, lines, 40, 4))
	if win[3] != "  word word word word word word" {
		t.Fatalf("it follows the latest line: %q", win)
	}
	v.Scroll(-5, len(lines), 4)
	if v.Follow {
		t.Fatal("scrolling up lets go")
	}
	v.Arrived()
	win = plain(v.Window(unicode, lines, 40, 4))
	if !strings.HasSuffix(win[3], "↓ new") {
		t.Fatalf("something arrived: %q", win[3])
	}
	if got := plain(v.Window(ascii, lines, 40, 4))[3]; !strings.HasSuffix(got, "v new") {
		t.Fatalf("ascii mark: %q", got)
	}
	v.Scroll(100, len(lines), 4)
	if !v.Follow || v.Unseen {
		t.Fatal("back at the bottom it follows again")
	}
	v.Scroll(-3, len(lines), 4)
	v.End()
	if !v.Follow || v.Unseen {
		t.Fatal("End follows again")
	}
	v.Show(where[Ref{0, 0}], len(lines), 4)
	if v.Follow || v.Top != where[Ref{0, 0}][0] {
		t.Fatalf("showing a block above lets go: %+v", v)
	}
	same(t, "empty", NewConversationView().Window(unicode, func() []string {
		l, _ := NewConversationView().Lines(unicode, Conversation{}, 40, NoSelection)
		return l
	}(), 40, 3), "Write a message below and press Enter: a", "demo agent answers it with a sample", "exchange.")
}

// lines5 is where the sixth turn's text starts: five turns of two lines, five blank lines, the speaker's line.
func lines5([]string) int { return 5*2 + 5 + 1 }
