package agent

import (
	"testing"
	"time"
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
}
