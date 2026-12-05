package agent

import (
	"strings"

	"bodyshell/internal/components"
)

// PlanView draws the agent's task list: "Plan 1/3", the tasks done over all of them, then each task with the mark
// of its state, two columns in.
func PlanView(l Look, tasks []Task, width int) []Line {
	t := l.Theme
	done := 0
	for _, task := range tasks {
		if task.Mark == MarkDone {
			done++
		}
	}
	out := []Line{line(l.cut(l.Tf("agent.plan", done, len(tasks)), width), t.Text)}
	for _, task := range tasks {
		for i, text := range components.Wrap(task.Text, max(1, width-4)) {
			head := Line{{Text: "  ", Style: t.Text}, l.Mark(task.Mark), {Text: " ", Style: t.Text}}
			if i > 0 {
				head = Line{{Text: strings.Repeat(" ", 4), Style: t.Text}}
			}
			out = append(out, append(head, Span{Text: text, Style: t.Text}))
		}
	}
	return out
}
