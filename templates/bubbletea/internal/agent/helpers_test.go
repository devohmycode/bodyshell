package agent

import (
	"strings"
	"testing"
	"time"

	"github.com/charmbracelet/x/ansi"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/theme"
)

// unicode and ascii are the two ways of drawing, in English, at t0.
var (
	unicode = Look{Theme: theme.New(true, theme.TrueColor, theme.SymbolsFor(false)), Cat: i18n.For(i18n.EN), Now: t0}
	ascii   = Look{Theme: theme.New(true, theme.TrueColor, theme.SymbolsFor(true)), Cat: i18n.For(i18n.EN), Now: t0}
)

func plain(lines []string) []string {
	out := make([]string, len(lines))
	for i, l := range lines {
		out[i] = strings.TrimRight(ansi.Strip(l), " ")
	}
	return out
}

// same fails unless the lines, without colours and trailing spaces, are the ones wanted.
func same(t *testing.T, what string, got []string, want ...string) {
	t.Helper()
	p := plain(got)
	if strings.Join(p, "\n") != strings.Join(want, "\n") {
		t.Errorf("%s:\n got %q\nwant %q", what, p, want)
	}
}

func fits(t *testing.T, what string, lines []string, width int) {
	t.Helper()
	for _, l := range lines {
		if w := components.Width(l); w > width {
			t.Errorf("%s: a line is %d cells wide, %d at most: %q", what, w, width, ansi.Strip(l))
		}
	}
}

// row is a line with a left part and a right part, width cells wide.
func row(left, right string, width int) string {
	return left + strings.Repeat(" ", width-components.Width(left)-components.Width(right)) + right
}

func TestNumbers(t *testing.T) {
	for n, want := range map[int]string{950: "950", 12_400: "12.4k", 200_000: "200k", 18_250: "18.2k"} {
		if got := Tokens(n); got != want {
			t.Errorf("Tokens(%d) = %q, want %q", n, got, want)
		}
	}
	for d, want := range map[time.Duration]string{200 * time.Millisecond: "0.2 s", 3400 * time.Millisecond: "3.4 s",
		12 * time.Second: "12 s", 125 * time.Second: "2 min 5 s"} {
		if got := Duration(d); got != want {
			t.Errorf("Duration(%v) = %q, want %q", d, got, want)
		}
	}
}
