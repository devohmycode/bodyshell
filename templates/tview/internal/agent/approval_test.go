package agent

import (
	"strings"
	"testing"

	"github.com/gdamore/tcell/v2"

	"bodyshell/internal/theme"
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
		t.Errorf("the choices wrap when the card is narrow: %q", plainText(narrow))
	}

	c := paint(t, ApprovalView(unicode, call, 52, 1, true))
	if fg, _, _ := c.style(0, 0).Decompose(); fg != unicode.Theme.Color(theme.Warning) {
		t.Errorf("the border is in the warning colour, got %v", fg)
	}
	x := strings.Index(c.rows()[0], "high risk")
	if fg, _, _ := c.style(len([]rune(c.rows()[0][:x])), 0).Decompose(); fg != unicode.Theme.Color(theme.Danger) {
		t.Errorf("a high risk is in the danger colour, got %v", fg)
	}
	x = len([]rune(c.rows()[2][:strings.Index(c.rows()[2], "[ Always allow ]")]))
	if fg, bg, _ := c.style(x, 2).Decompose(); fg != unicode.Theme.Color(theme.Background) || bg != unicode.Theme.Color(theme.Accent) {
		t.Error("the choice under the cursor of a focused card is drawn as the focused row")
	}
	if _, bg, _ := paint(t, ApprovalView(unicode, call, 52, 1, false)).style(x, 2).Decompose(); bg != unicode.Theme.Color(theme.Surface) {
		t.Error("the choice under the cursor of a card without the focus is drawn as an inactive row")
	}
	answers := map[Answer]bool{}
	for _, s := range ApprovalView(unicode, call, 52, 0, true)[2] {
		if s.Answer != NoAnswer {
			answers[s.Answer] = strings.HasPrefix(s.Text, "[ ")
		}
	}
	if len(answers) != 3 || !answers[AllowOnce] || !answers[AllowAlways] || !answers[Deny] {
		t.Errorf("each choice names its answer, for a click: %v", answers)
	}
}

func TestTheApprovalTakesItsKeys(t *testing.T) {
	var got []Answer
	a := NewApproval(func(answer Answer) { got = append(got, answer) })
	keyOn(a, tcell.KeyRight, 0, tcell.ModNone)
	keyOn(a, tcell.KeyRight, 0, tcell.ModNone)
	keyOn(a, tcell.KeyRight, 0, tcell.ModNone)
	if a.Choice != 2 {
		t.Fatalf("→ moves to the last choice and stays: %d", a.Choice)
	}
	keyOn(a, tcell.KeyLeft, 0, tcell.ModNone)
	keyOn(a, tcell.KeyEnter, 0, tcell.ModNone)
	keyOn(a, tcell.KeyRune, 'h', tcell.ModNone)
	keyOn(a, tcell.KeyRune, ' ', tcell.ModNone)
	for _, r := range "yanz" {
		keyOn(a, tcell.KeyRune, r, tcell.ModNone)
	}
	want := []Answer{AllowAlways, AllowOnce, AllowOnce, AllowAlways, Deny}
	if len(got) != len(want) {
		t.Fatalf("got %v, want %v", got, want)
	}
	for i := range want {
		if got[i] != want[i] {
			t.Fatalf("got %v, want %v", got, want)
		}
	}
	if !a.UsesUpDown() {
		t.Error("↑ ↓ stay on the card")
	}
}

func TestTheApprovalInFrench(t *testing.T) {
	call := ToolCall{Name: "edit_file", Touches: "a.rs", Asked: true, Mark: MarkRunning}
	text := strings.Join(plainText(ApprovalView(french, call, 70, 0, true)), "\n")
	for _, want := range []string{"Autoriser edit_file ?", "risque faible", "[ Autoriser une fois ]", "[ Toujours autoriser ]", "[ Refuser ]"} {
		if !strings.Contains(text, want) {
			t.Errorf("the approval in French lacks %q:\n%s", want, text)
		}
	}
}
