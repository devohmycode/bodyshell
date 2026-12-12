package agent

import "testing"

func TestPlan(t *testing.T) {
	tasks := []Task{{"Read the module", MarkDone}, {"Rename it", MarkRunning}, {"Run the tests", MarkWaiting},
		{"Ask", MarkFailed}, {"Skip", MarkCancelled}}
	same(t, "unicode", PlanView(unicode, tasks, 40),
		"Plan 1/5", "  ✓ Read the module", "  ● Rename it", "  ○ Run the tests", "  ✗ Ask", "  – Skip")
	same(t, "ascii", PlanView(ascii, tasks, 40),
		"Plan 1/5", "  + Read the module", "  * Rename it", "  o Run the tests", "  x Ask", "  - Skip")
}
