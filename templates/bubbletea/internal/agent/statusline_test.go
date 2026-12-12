package agent

import (
	"strings"
	"testing"
)

func TestStatusLine(t *testing.T) {
	c := Conversation{Used: 12_400, Limit: 200_000, State: StateWaitingApproval}
	same(t, "unicode", []string{StatusLine(unicode, "demo-model", c, 60)}, "demo-model · 12.4k / 200k (6%) · waiting for approval")
	same(t, "ascii", []string{StatusLine(ascii, "demo-model", c, 60)}, "demo-model - 12.4k / 200k (6%) - waiting for approval")
	c.State = StateWriting
	same(t, "writing, ascii", []string{StatusLine(ascii, "demo-model", c, 60)}, "demo-model - 12.4k / 200k (6%) - writing...")
	c.Used = 190_000
	if got := StatusLine(unicode, "demo-model", c, 60); !strings.Contains(got, unicode.Theme.Danger.Render("190k / 200k (95%)")) {
		t.Errorf("the meter turns to danger from 95 %%: %q", got)
	}
	c.Used = 160_000
	if got := StatusLine(unicode, "demo-model", c, 60); !strings.Contains(got, unicode.Theme.Warning.Render("160k / 200k (80%)")) {
		t.Errorf("the meter turns to warning from 80 %%: %q", got)
	}
	same(t, "no limit yet", []string{StatusLine(unicode, "demo-model", Conversation{}, 60)}, "demo-model · ready")
	fits(t, "narrow", []string{StatusLine(unicode, "demo-model", c, 20)}, 20)
}
