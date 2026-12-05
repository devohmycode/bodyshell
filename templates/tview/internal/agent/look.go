package agent

import (
	"fmt"
	"strings"
	"time"

	"github.com/gdamore/tcell/v2"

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

// Span is a piece of a line in one style. A piece that stands for a choice of an approval names it: a click on it
// gives that answer.
type Span struct {
	Text   string
	Style  tcell.Style
	Answer Answer
}

// Line is one line of a component, made of pieces in several styles. The components return their lines; the
// conversation lays them out, scrolls them and draws them with Draw.
type Line []Span

// String is the line's text, without its styles.
func (ln Line) String() string {
	var b strings.Builder
	for _, s := range ln {
		b.WriteString(s.Text)
	}
	return b.String()
}

// Width is the number of cells the line takes.
func (ln Line) Width() int { return components.Width(ln.String()) }

// Draw writes the line at a cell, in at most width cells, and returns the cells it took. It writes the text as it
// is, as components.Print does: a "[x]" stays "[x]".
func (ln Line) Draw(screen tcell.Screen, x, y, width int) int {
	used := 0
	for _, s := range ln {
		if used >= width {
			break
		}
		used += components.Print(screen, x+used, y, width-used, s.Text, s.Style)
	}
	return used
}

// At is the piece of the line under a cell, counted from its start; false past its end.
func (ln Line) At(col int) (Span, bool) {
	used := 0
	for _, s := range ln {
		w := components.Width(s.Text)
		if col >= used && col < used+w {
			return s, true
		}
		used += w
	}
	return Span{}, false
}

// line is a line of one piece.
func line(text string, style tcell.Style) Line { return Line{{Text: text, Style: style}} }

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
func (l Look) Mark(m Mark) Span {
	mk, t := l.marks(), l.Theme
	switch m {
	case MarkRunning:
		return Span{Text: mk.running, Style: t.Accent}
	case MarkDone:
		return Span{Text: mk.done, Style: t.Success}
	case MarkFailed:
		return Span{Text: mk.failed, Style: t.Danger}
	case MarkCancelled:
		return Span{Text: mk.cancelled, Style: t.Muted}
	default:
		return Span{Text: mk.waiting, Style: t.Muted}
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
func (l Look) cut(s string, w int) string { return components.Cut(s, max(0, w), l.Theme.Sym.Ellipsis) }

// Counts writes the counts of changed lines, "+2 -1", the added in success and the removed in danger.
func (l Look) Counts(added, removed int) []Span {
	return []Span{
		{Text: fmt.Sprintf("+%d", added), Style: l.Theme.Success},
		{Text: " ", Style: l.Theme.Text},
		{Text: fmt.Sprintf("-%d", removed), Style: l.Theme.Danger},
	}
}

// countsIn colours the counts written in a plain text ("src/settings.rs  +1 -1").
func (l Look) countsIn(s string) Line {
	var out Line
	for i, w := range strings.Split(s, " ") {
		if i > 0 {
			out = append(out, Span{Text: " ", Style: l.Theme.Text})
		}
		style := l.Theme.Text
		switch {
		case isCount(w, '+'):
			style = l.Theme.Success
		case isCount(w, '-'):
			style = l.Theme.Danger
		}
		out = append(out, Span{Text: w, Style: style})
	}
	return out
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

// indent puts n blank cells before each line.
func (l Look) indent(lines []Line, n int) []Line {
	pad := Span{Text: strings.Repeat(" ", n), Style: l.Theme.Text}
	out := make([]Line, len(lines))
	for i, ln := range lines {
		out[i] = append(Line{pad}, ln...)
	}
	return out
}

// wrap breaks a plain text at the width and gives each line a style.
func wrap(s string, w int, style tcell.Style) []Line {
	var out []Line
	for _, text := range components.Wrap(s, max(1, w)) {
		out = append(out, line(text, style))
	}
	return out
}

// selected draws a line as the focused row of a list: background on accent, or reverse video.
func (l Look) selected(plainText string, w int) Line {
	return line(plainText+strings.Repeat(" ", max(0, w-components.Width(plainText))), l.Theme.Selected)
}
