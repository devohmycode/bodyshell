package components

import (
	"strings"
	"testing"
)

func TestTheListMovesAndChooses(t *testing.T) {
	l := NewList([]string{"Inbox", "Drafts", "Sent"}, 3)
	view := l.View(dark, 20, true, strings.ToUpper)
	has(t, view, "▸ INBOX", "DRAFTS", "SENT")
	widthAtMost(t, view, 20)
	if n := len(strings.Split(view, "\n")); n != 3 {
		t.Errorf("%d rows, want 3:\n%s", n, plain(view))
	}
	l.HandleKey(press("down"))
	l.HandleKey(press("j"))
	l.HandleKey(press("down"))
	if l.Index() != 2 {
		t.Fatalf("the cursor stops on the last item, got %d", l.Index())
	}
	l.HandleKey(press("k"))
	if chosen, ok := l.HandleKey(press("enter")); !chosen || !ok || l.Chosen() != 1 {
		t.Fatalf("Enter chooses the item under the cursor, got %d", l.Chosen())
	}
	has(t, l.View(ascii, 20, false, strings.ToUpper), "> DRAFTS")
	if _, ok := l.HandleKey(press("x")); ok {
		t.Fatal("other keys are not the list's")
	}
	if !strings.Contains(l.View(dark, 20, true, strings.ToUpper), dark.Selected.Render(Pad(" ▸ DRAFTS", 20))) {
		t.Error("the cursor row of the focused list is drawn background on accent")
	}
}
