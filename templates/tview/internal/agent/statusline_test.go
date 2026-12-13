package agent

import (
	"strings"
	"testing"

	"github.com/gdamore/tcell/v2"

	"bodyshell/internal/theme"
)

func TestStatusLine(t *testing.T) {
	c := Conversation{Used: 12_400, Limit: 200_000, State: StateWaitingApproval}
	same(t, "unicode", []Line{StatusLine(unicode, "demo-model", c, 60)}, "demo-model · 12.4k / 200k (6%) · waiting for approval")
	same(t, "ascii", []Line{StatusLine(ascii, "demo-model", c, 60)}, "demo-model - 12.4k / 200k (6%) - waiting for approval")
	c.State = StateWriting
	same(t, "writing, ascii", []Line{StatusLine(ascii, "demo-model", c, 60)}, "demo-model - 12.4k / 200k (6%) - writing...")
	meter := func(used int) tcell.Color {
		c.Used = used
		r := paint(t, []Line{StatusLine(unicode, "demo-model", c, 60)})
		text := r.rows()[0]
		fg, _, _ := r.style(len([]rune(text[:strings.Index(text, "/")]))-2, 0).Decompose()
		return fg
	}
	if fg := meter(190_000); fg != unicode.Theme.Color(theme.Danger) {
		t.Errorf("the meter turns to danger from 95 %%: %v", fg)
	}
	if fg := meter(160_000); fg != unicode.Theme.Color(theme.Warning) {
		t.Errorf("the meter turns to warning from 80 %%: %v", fg)
	}
	if fg := meter(12_400); fg != unicode.Theme.Color(theme.TextMuted) {
		t.Errorf("the meter is muted below 80 %%: %v", fg)
	}
	same(t, "no limit yet", []Line{StatusLine(unicode, "demo-model", Conversation{}, 60)}, "demo-model · ready")
	fits(t, "narrow", []Line{StatusLine(unicode, "demo-model", c, 20)}, 20)
	for s, want := range map[State]string{StateThinking: "thinking…", StateRunningTool: "running a tool…", StateStopped: "stopped", StateError: "error"} {
		if got := StatusLine(unicode, "demo-model", Conversation{State: s}, 60).String(); !strings.HasSuffix(got, want) {
			t.Errorf("state %v: %q", s, got)
		}
	}
}

func TestTheStatusLineInFrench(t *testing.T) {
	if got := StatusLine(french, "demo-model", Conversation{State: StateWaitingApproval}, 60).String(); got != "demo-model · en attente d'accord" {
		t.Errorf("status line: %q", got)
	}
}
