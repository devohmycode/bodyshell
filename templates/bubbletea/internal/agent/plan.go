package agent

import (
	"strings"

	"bodyshell/internal/components"
)

// PlanView draws the agent's task list: "Plan 1/3", the tasks done over all of them, then each task with the mark
// of its state, two columns in.
func PlanView(l Look, tasks []Task, width int) []string {
	t := l.Theme
	done := 0
	for _, task := range tasks {
		if task.Mark == MarkDone {
			done++
		}
	}
	out := []string{t.Text.Render(l.cut(l.Tf("agent.plan", done, len(tasks)), width))}
	for _, task := range tasks {
		for i, line := range components.Wrap(task.Text, max(1, width-4)) {
			head := "  " + l.Mark(task.Mark) + " "
			if i > 0 {
				head = strings.Repeat(" ", 4)
			}
			out = append(out, head+t.Text.Render(line))
		}
	}
	return out
}
