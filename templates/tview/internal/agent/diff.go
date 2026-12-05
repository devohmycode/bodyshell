package agent

import (
	"fmt"
	"strconv"
	"strings"
)

// DiffView draws a change to a file: its path (with "+2 -1" when counts is true), then its lines with their
// numbers, "+" before an added line and "-" before a removed one, so that it reads the same without colours. A line
// too long for the width is cut with an ellipsis.
func DiffView(l Look, d Diff, width int, counts bool) []Line {
	t := l.Theme
	head := line(l.cut(d.Path, width), t.Text)
	if counts {
		added, removed := d.Counts()
		label := fmt.Sprintf("+%d -%d", added, removed)
		head = append(line(l.cut(d.Path, max(1, width-len(label)-2)), t.Text), Span{Text: "  ", Style: t.Text})
		head = append(head, l.Counts(added, removed)...)
	}
	out := []Line{head}
	digits := 1
	for _, dl := range d.Lines {
		digits = max(digits, len(strconv.Itoa(dl.Number)))
	}
	room := max(1, width-digits-3)
	for _, dl := range d.Lines {
		text := l.cut(strings.ReplaceAll(dl.Text, "\t", "    "), room)
		num := fmt.Sprintf("%*d", digits, dl.Number)
		switch dl.Kind {
		case Added:
			out = append(out, line(num+" + "+text, t.Success))
		case Removed:
			out = append(out, line(num+" - "+text, t.Danger))
		default:
			out = append(out, Line{{Text: num, Style: t.Muted}, {Text: "   " + text, Style: t.Text}})
		}
	}
	return out
}
