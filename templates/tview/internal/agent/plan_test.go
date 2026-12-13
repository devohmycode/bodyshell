package agent

import (
	"testing"

	"bodyshell/internal/theme"
)

func TestPlan(t *testing.T) {
	tasks := []Task{{"Read the module", MarkDone}, {"Rename it", MarkRunning}, {"Run the tests", MarkWaiting},
		{"Ask", MarkFailed}, {"Skip", MarkCancelled}}
	same(t, "unicode", PlanView(unicode, tasks, 40),
		"Plan 1/5", "  ✓ Read the module", "  ● Rename it", "  ○ Run the tests", "  ✗ Ask", "  – Skip")
	same(t, "ascii", PlanView(ascii, tasks, 40),
		"Plan 1/5", "  + Read the module", "  * Rename it", "  o Run the tests", "  x Ask", "  - Skip")
	c := paint(t, PlanView(unicode, tasks, 40))
	for row, colour := range map[int]string{1: theme.Success, 2: theme.Accent, 3: theme.TextMuted, 4: theme.Danger, 5: theme.TextMuted} {
		if fg, _, _ := c.style(2, row).Decompose(); fg != unicode.Theme.Color(colour) {
			t.Errorf("the mark of row %d is %v, want %s", row, fg, colour)
		}
	}
	same(t, "a long task wraps under its text", PlanView(unicode, []Task{{"Rename the module and its tests", MarkWaiting}}, 20),
		"Plan 0/1", "  ○ Rename the", "    module and its", "    tests")
}
