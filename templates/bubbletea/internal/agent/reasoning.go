package agent

// ReasoningView draws the model's reasoning: "Thinking… 3 s" while it thinks, then folded as "▸ Thought for 4 s";
// unfolded ("▾"), its text below, two columns in. All of it is muted. Selected draws the line as the cursor's row.
func ReasoningView(l Look, b Block, width int, selected bool) []string {
	t := l.Theme
	if !b.Ended {
		return []string{t.Muted.Render(l.cut(l.Tf("agent.thinking", seconds(l.Now.Sub(b.Since), false)), width))}
	}
	head := l.cut(l.fold(b.Open)+" "+l.Tf("agent.thought", seconds(b.Took, true)), width)
	out := []string{t.Muted.Render(head)}
	if selected {
		out[0] = l.selected(head, width)
	}
	if b.Open && b.Text != "" {
		out = append(out, indent(wrap(b.Text, width-2, t.Muted), 2)...)
	}
	return out
}
