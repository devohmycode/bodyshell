package agent

import (
	"testing"
	"time"
)

func TestMessage(t *testing.T) {
	turn := Turn{Who: Assistant, Blocks: []Block{
		{Kind: ReasoningBlock, Ended: true, Took: 4 * time.Second},
		{Kind: TextBlock, Text: "I'll rename the module."},
		{Kind: NoteBlock, Note: NoteStopped},
	}}
	lines, spans := MessageView(unicode, turn, 40, MessageOptions{Selected: -1})
	same(t, "assistant", lines, "Assistant", "  ▸ Thought for 4 s", "  I'll rename the module.", "  Stopped.")
	if spans[1] != [2]int{2, 3} {
		t.Errorf("where the text block stands: %v", spans)
	}
	you := Turn{Who: You, Blocks: []Block{{Kind: TextBlock, Text: "Show me."}}}
	same(t, "you, ascii", func() []string { l, _ := MessageView(ascii, you, 40, MessageOptions{Selected: -1}); return l }(), "You", "  Show me.")
	failed := Turn{Who: Assistant, Blocks: []Block{{Kind: TextBlock, Text: "Hm"}, {Kind: NoteBlock, Note: NoteError, Text: "gone"}}}
	same(t, "error, still coming", func() []string {
		l, _ := MessageView(unicode, failed, 40, MessageOptions{Selected: -1, Coming: true})
		return l
	}(), "Assistant", "  Hm", "  Error: gone")
}
