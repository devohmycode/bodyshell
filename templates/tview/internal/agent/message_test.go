package agent

import (
	"testing"
	"time"

	"github.com/gdamore/tcell/v2"

	"bodyshell/internal/theme"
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
	if _, _, attributes := paint(t, lines).style(0, 0).Decompose(); attributes&tcell.AttrBold == 0 {
		t.Error("Assistant is in bold")
	}
	you := Turn{Who: You, Blocks: []Block{{Kind: TextBlock, Text: "Show me."}}}
	youLines, _ := MessageView(ascii, you, 40, MessageOptions{Selected: -1})
	same(t, "you, ascii", youLines, "You", "  Show me.")
	youLines, _ = MessageView(unicode, you, 40, MessageOptions{Selected: -1})
	if fg, _, _ := paint(t, youLines).style(0, 0).Decompose(); fg != unicode.Theme.Color(theme.Accent) {
		t.Errorf("You is in the accent colour, got %v", fg)
	}
	failed := Turn{Who: Assistant, Blocks: []Block{{Kind: TextBlock, Text: "Hm"}, {Kind: NoteBlock, Note: NoteError, Text: "gone"}}}
	failedLines, _ := MessageView(unicode, failed, 40, MessageOptions{Selected: -1, Coming: true})
	same(t, "error, still coming", failedLines, "Assistant", "  Hm", "  Error: gone")
}

func TestAMessageInFrench(t *testing.T) {
	turn := Turn{Who: You, Blocks: []Block{{Kind: NoteBlock, Note: NoteStopped}}}
	if lines, _ := MessageView(french, turn, 40, MessageOptions{Selected: -1}); lines[0].String() != "Vous" || lines[1].String() != "  Arrêté." {
		t.Errorf("message: %q", plainText(lines))
	}
}
