package agent

import (
	"fmt"
	"strings"
	"time"

	"charm.land/lipgloss/v2"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/theme"
)

// Look is what the components draw with: the theme (palette and symbols), the texts of the interface's language,
// and the time, for what is still going on ("Thinking… 3 s").
type Look struct {
	Theme theme.Theme
	Cat   i18n.Catalog
	Now   time.Time
}

// T is the text of a key, with "…" written "..." in ASCII.
func (l Look) T(key string) string { return l.plain(l.Cat.T(key)) }

// Tf is the text of a key with values, with "…" written "..." in ASCII.
func (l Look) Tf(key string, args ...any) string { return l.plain(l.Cat.Tf(key, args...)) }

func (l Look) plain(s string) string {
	if l.Theme.Sym.ASCII {
		return strings.ReplaceAll(s, "…", "...")
	}
	return s
}

// The marks of the page that the shell's symbols do not have.
type marks struct {
	waiting, running, done, failed, cancelled string
	coming, below                             string
}

var (
	unicodeMarks = marks{waiting: "○", running: "●", done: "✓", failed: "✗", cancelled: "–", coming: "▍", below: "↓"}
	asciiMarks   = marks{waiting: "o", running: "*", done: "+", failed: "x", cancelled: "-", coming: "_", below: "v"}
)

func (l Look) marks() marks {
	if l.Theme.Sym.ASCII {
		return asciiMarks
	}
	return unicodeMarks
}

// Mark is the mark of a task or a tool call in its state, in its colour.
func (l Look) Mark(m Mark) string {
	mk, t := l.marks(), l.Theme
	switch m {
	case MarkRunning:
		return t.Accent.Render(mk.running)
	case MarkDone:
		return t.Success.Render(mk.done)
	case MarkFailed:
		return t.Danger.Render(mk.failed)
	case MarkCancelled:
		return t.Muted.Render(mk.cancelled)
	default:
		return t.Muted.Render(mk.waiting)
	}
}

// fold is the mark of a block that folds: ▸ folded, ▾ unfolded.
func (l Look) fold(open bool) string {
	if open {
		return l.Theme.Sym.DropDown
	}
	return l.Theme.Sym.Pointer
}

// cut shortens a plain line to the width, with an ellipsis: lines that cannot wrap never scroll sideways.
func (l Look) cut(s string, w int) string { return components.Cut(s, w, l.Theme.Sym.Ellipsis) }

// Counts writes the counts of changed lines, "+2 -1", the added in success and the removed in danger.
func (l Look) Counts(added, removed int) string {
	return l.Theme.Success.Render(fmt.Sprintf("+%d", added)) + " " + l.Theme.Danger.Render(fmt.Sprintf("-%d", removed))
}

// countsIn colours the counts written in a plain text ("src/settings.rs  +1 -1").
func (l Look) countsIn(s string) string {
	words := strings.Split(s, " ")
	for i, w := range words {
		switch {
		case isCount(w, '+'):
			words[i] = l.Theme.Success.Render(w)
		case isCount(w, '-'):
			words[i] = l.Theme.Danger.Render(w)
		default:
			words[i] = l.Theme.Text.Render(w)
		}
	}
	return strings.Join(words, " ")
}

func isCount(w string, sign byte) bool {
	if len(w) < 2 || w[0] != sign {
		return false
	}
	for _, r := range w[1:] {
		if r < '0' || r > '9' {
			return false
		}
	}
	return true
}

// Duration writes how long something took: "0.2 s", "12 s", "2 min 5 s".
func Duration(d time.Duration) string {
	s := d.Seconds()
	switch {
	case s < 10:
		return fmt.Sprintf("%.1f s", s)
	case s < 60:
		return fmt.Sprintf("%d s", int(s))
	default:
		return fmt.Sprintf("%d min %d s", int(s)/60, int(s)%60)
	}
}

// seconds is a duration in whole seconds, at least 1 once something has ended.
func seconds(d time.Duration, atLeastOne bool) int {
	n := int(d.Round(time.Second) / time.Second)
	if atLeastOne && n < 1 {
		return 1
	}
	return n
}

// Tokens writes a number of tokens: "950", "12.4k", "200k".
func Tokens(n int) string {
	if n < 1000 {
		return fmt.Sprintf("%d", n)
	}
	s := fmt.Sprintf("%.1f", float64(n)/1000)
	return strings.TrimSuffix(s, ".0") + "k"
}

// indent puts n spaces before each line.
func indent(lines []string, n int) []string { return components.Indent(lines, n) }

// wrap breaks a plain text at the width and draws each line with a style.
func wrap(s string, w int, style lipgloss.Style) []string {
	return components.Style(components.Wrap(s, max(1, w)), style)
}

// selected draws a line as the focused row of a list: background on accent, or reverse video.
func (l Look) selected(plainText string, w int) string {
	return l.Theme.Selected.Render(components.Pad(plainText, w))
}
