package agent

import (
	"strings"
	"testing"
)

func TestApproval(t *testing.T) {
	call := ToolCall{ID: "c2", Name: "edit_file", Touches: "src/settings.rs  +1 -1", Asked: true, Mark: MarkRunning}
	same(t, "unicode", ApprovalView(unicode, call, 52, 0, true),
		"┌ Allow edit_file? ───────────────────── low risk ─┐",
		"│ src/settings.rs  +1 -1                           │",
		"│ [ Allow once ]  [ Always allow ]  [ Deny ]       │",
		"└──────────────────────────────────────────────────┘")
	call.Risk = RiskHigh
	same(t, "ascii, high risk", ApprovalView(ascii, call, 52, 2, false),
		"+ Allow edit_file? "+strings.Repeat("-", 20)+" high risk -+",
		"| src/settings.rs  +1 -1                           |",
		"| [ Allow once ]  [ Always allow ]  [ Deny ]       |",
		"+--------------------------------------------------+")
	narrow := ApprovalView(unicode, call, 30, 1, true)
	fits(t, "narrow card", narrow, 30)
	if len(narrow) < 5 {
		t.Errorf("the choices wrap when the card is narrow: %q", plain(narrow))
	}
	focused := ApprovalView(unicode, call, 52, 1, true)[2]
	if !strings.Contains(focused, unicode.Theme.Selected.Render("[ Always allow ]")) {
		t.Error("the choice under the cursor is drawn as the focused row")
	}
}
