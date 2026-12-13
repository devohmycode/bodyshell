package agent

import (
	"testing"
	"time"

	"github.com/gdamore/tcell/v2"
)

func TestReasoning(t *testing.T) {
	b := Block{Kind: ReasoningBlock, Text: "The field is read in two places.", Since: t0.Add(-3 * time.Second)}
	same(t, "while it thinks", ReasoningView(unicode, b, 40, false), "Thinking… 3 s")
	same(t, "ascii", ReasoningView(ascii, b, 40, false), "Thinking... 3 s")
	b.Ended, b.Took = true, 4*time.Second
	same(t, "folded", ReasoningView(unicode, b, 40, false), "▸ Thought for 4 s")
	b.Open = true
	same(t, "unfolded", ReasoningView(unicode, b, 40, false), "▾ Thought for 4 s", "  The field is read in two places.")
	same(t, "ascii unfolded", ReasoningView(ascii, b, 40, true), "v Thought for 4 s", "  The field is read in two places.")
	c := paint(t, ReasoningView(ascii, b, 40, true))
	if _, _, attributes := c.style(0, 0).Decompose(); attributes&tcell.AttrReverse == 0 {
		t.Error("the line under the cursor is in reverse video without colours")
	}
}

func TestTheReasoningInFrench(t *testing.T) {
	reasoning := Block{Kind: ReasoningBlock, Ended: true, Took: 4 * time.Second}
	if got := ReasoningView(french, reasoning, 40, false)[0].String(); got != "▸ A réfléchi 4 s" {
		t.Errorf("reasoning: %q", got)
	}
}
