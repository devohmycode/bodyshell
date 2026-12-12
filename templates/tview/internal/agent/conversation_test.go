package agent

import (
	"strings"
	"testing"
	"time"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// sixTurns is a conversation of six messages, two lines each.
func sixTurns() Conversation {
	var c Conversation
	for i := range 6 {
		c = Apply(c, Message{Who: You, Text: strings.Repeat("word ", i+1)}, t0)
	}
	return c
}

func TestConversationFollowsLetsGoAndComesBack(t *testing.T) {
	conv := sixTurns()
	lines, where := ConversationLines(unicode, conv, 40, NoSelection)
	if len(lines) != 6*2+5 || where[Ref{5, 0}] != [2]int{5*2 + 5 + 1, len(lines)} {
		t.Fatalf("six turns of two lines and five blank lines: %d %v", len(lines), where[Ref{5, 0}])
	}
	look := unicode
	v := NewConversationView(&conv, func() Look { return look }, nil)
	c := newCanvas(t, 40, 4)
	if got := c.draw(v).rows(); got[3] != "  word word word word word word" {
		t.Fatalf("it follows the latest line: %q", got)
	}
	v.Scroll(-5)
	if v.Follow {
		t.Fatal("scrolling up lets go")
	}
	v.Arrived()
	if got := c.draw(v).rows(); !strings.HasSuffix(got[3], "↓ new") {
		t.Fatalf("something arrived: %q", got[3])
	}
	look = ascii
	if got := c.draw(v).rows(); !strings.HasSuffix(got[3], "v new") {
		t.Fatalf("ascii mark: %q", got[3])
	}
	look = unicode
	v.Scroll(100)
	if !v.Follow || v.Unseen {
		t.Fatal("back at the bottom it follows again")
	}
	v.Scroll(-3)
	v.End()
	if !v.Follow || v.Unseen {
		t.Fatal("End follows again")
	}
	v.Show(where[Ref{0, 0}])
	if v.Follow || v.Top != where[Ref{0, 0}][0] {
		t.Fatalf("showing a block above lets go: %+v", v)
	}
	for range 5 {
		v.Page(1)
	}
	if !v.Follow {
		t.Fatal("PgDn down to the bottom follows again")
	}

	empty := Conversation{}
	got := newCanvas(t, 40, 3).draw(NewConversationView(&empty, func() Look { return unicode }, nil)).rows()
	if strings.Join(got, "\n") != "Write a message below and press Enter: a\ndemo agent answers it with a sample\nexchange." {
		t.Fatalf("an empty conversation says what to do: %q", got)
	}
}

func TestTheConversationFoldsWithTheKeysAndTheMouse(t *testing.T) {
	conv := Conversation{}
	for _, e := range []Event{Message{Who: Assistant}, Reasoning{Text: "Hm."}, ReasoningEnd{}, Text{Piece: "Then."},
		ToolStart{ID: "c1", Name: "read_file", Summary: "a.rs"},
		ToolEnd{ID: "c1", Mark: MarkDone, Result: Result{Text: "fn main() {}"}, Took: time.Second}, Done{}} {
		conv = Apply(conv, e, t0)
	}
	var answered []Answer
	approval := NewApproval(func(a Answer) { answered = append(answered, a) })
	v := NewConversationView(&conv, func() Look { return unicode }, approval)
	c := newCanvas(t, 40, 8)
	v.Focus(func(tview.Primitive) {})
	if v.Cursor != (Ref{0, 2}) {
		t.Fatalf("the focus puts the cursor on the last block that folds: %+v", v.Cursor)
	}
	keyOn(v, tcell.KeyEnter, 0, tcell.ModNone)
	c.draw(v)
	if rows := c.rows(); rows[3] != row("  ✓ read_file  a.rs", "1.0 s", 40) || rows[4] != "      fn main() {}" {
		t.Fatalf("Enter unfolds the call:\n%s", strings.Join(rows, "\n"))
	}
	if _, bg, _ := c.style(2, 3).Decompose(); bg != unicode.Theme.Color(theme.Accent) {
		t.Error("the line under the cursor is drawn as the focused row")
	}
	keyOn(v, tcell.KeyRune, 'k', tcell.ModNone)
	keyOn(v, tcell.KeyRune, ' ', tcell.ModNone)
	if rows := c.draw(v).rows(); rows[1] != "  ▾ Thought for 1 s" || rows[2] != "    Hm." {
		t.Fatalf("k and Space unfold the reasoning:\n%s", strings.Join(rows, "\n"))
	}
	keyOn(v, tcell.KeyUp, 0, tcell.ModNone)
	if v.Cursor != (Ref{0, 0}) {
		t.Fatal("the cursor stops on the first block that folds")
	}

	// A click on the line of a block folds it; the wheel scrolls.
	click := func(x, y int) {
		h := v.MouseHandler()
		h(tview.MouseLeftDown, tcell.NewEventMouse(x, y, tcell.ButtonPrimary, tcell.ModNone), func(tview.Primitive) {})
		h(tview.MouseLeftClick, tcell.NewEventMouse(x, y, tcell.ButtonPrimary, tcell.ModNone), func(tview.Primitive) {})
	}
	click(10, 1)
	if conv.Turns[0].Blocks[0].Open {
		t.Fatal("a click on the reasoning's line folds it")
	}
	c.draw(v)
	if consumed, _ := v.MouseHandler()(tview.MouseScrollUp, tcell.NewEventMouse(5, 5, tcell.ButtonNone, tcell.ModNone), nil); !consumed {
		t.Fatal("the wheel scrolls the conversation")
	}

	// A click on a choice of an approval answers.
	conv = Apply(Apply(conv, ToolStart{ID: "c2", Name: "edit_file"}, t0), Ask{ID: "c2", Tool: "edit_file", Touches: "a.rs  +1 -1"}, t0)
	v.End()
	rows := c.draw(v).rows()
	for y, r := range rows {
		if x := strings.Index(r, "[ Deny ]"); x >= 0 {
			click(len([]rune(r[:x]))+2, y)
		}
	}
	if len(answered) != 1 || answered[0] != Deny {
		t.Fatalf("a click on Deny answers Deny: %v\n%s", answered, strings.Join(rows, "\n"))
	}
}
