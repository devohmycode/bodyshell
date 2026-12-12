package agent

import (
	"strings"
	"testing"

	"bodyshell/internal/theme"
)

func TestCodeBlock(t *testing.T) {
	code := Code{Language: "rust", Lines: []string{"pub enum Theme {", "    System,", "}"}}
	same(t, "unicode", CodeView(unicode, code, 40, false), "rust", "1  pub enum Theme {", "2      System,", "3  }")
	same(t, "ascii while it comes", CodeView(ascii, code, 40, true), "rust", "1  pub enum Theme {", "2      System,", "3  }_")
	long := Code{Lines: []string{strings.Repeat("x", 60)}}
	got := CodeView(unicode, long, 20, false)
	same(t, "a long line is cut", got, "1  "+strings.Repeat("x", 16)+"…")
	fits(t, "code", got, 20)
	if got := plainText(CodeView(ascii, long, 20, false)); !strings.HasSuffix(got[0], "...") {
		t.Errorf("ASCII cuts with ...: %q", got[0])
	}
	c := paint(t, CodeView(unicode, code, 40, false))
	if fg, _, _ := c.style(0, 1).Decompose(); fg != unicode.Theme.Color(theme.TextMuted) {
		t.Errorf("the line numbers are muted, got %v", fg)
	}
}
