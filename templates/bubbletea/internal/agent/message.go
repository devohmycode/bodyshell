package agent

// MessageOptions say how a turn is drawn beyond its data.
type MessageOptions struct {
	Coming   bool // the turn is still being written: its last text shows the ▍ mark
	Selected int  // the block under the conversation's cursor, -1 for none
	Choice   int  // the choice under the cursor of an approval
	Focused  bool // an approval of the turn has the focus
}

// MessageView draws one turn: who speaks on a line of its own ("You" in the accent, "Assistant" in bold), then its
// blocks in the order they came, two columns in. It also returns where each block starts and ends in the lines it
// draws, so that the conversation can keep a block in view.
func MessageView(l Look, turn Turn, width int, o MessageOptions) ([]string, [][2]int) {
	t := l.Theme
	who := t.Accent.Render(l.cut(l.T("agent.you"), width))
	if turn.Who == Assistant {
		who = t.Bold.Render(l.cut(l.T("agent.assistant"), width))
	}
	out := []string{who}
	spans := make([][2]int, len(turn.Blocks))
	inner := width - 2
	for i, b := range turn.Blocks {
		start := len(out)
		var lines []string
		switch b.Kind {
		case TextBlock:
			lines = StreamingView(l, b.Text, inner, o.Coming && i == len(turn.Blocks)-1)
		case ReasoningBlock:
			lines = ReasoningView(l, b, inner, i == o.Selected)
		case PlanBlock:
			lines = PlanView(l, b.Tasks, inner)
		case ToolBlock:
			lines = ToolCallView(l, b.Tool, b.Open, inner, i == o.Selected, o.Choice, o.Focused)
		case NoteBlock:
			if b.Note == NoteError {
				lines = wrap(l.Tf("agent.error", b.Text), inner, t.Danger)
			} else {
				lines = wrap(l.T("agent.stopped"), inner, t.Muted)
			}
		}
		out = append(out, indent(lines, 2)...)
		spans[i] = [2]int{start, len(out)}
	}
	return out, spans
}
