package agent

import (
	"fmt"
	"strconv"
	"strings"
)

// DiffView draws a change to a file: its path (with "+2 -1" when counts is true), then its lines with their
// numbers, "+" before an added line and "-" before a removed one, so that it reads the same without colours. A line
// too long for the width is cut with an ellipsis.
func DiffView(l Look, d Diff, width int, counts bool) []string {
	t := l.Theme
	head := l.cut(d.Path, width)
	out := []string{t.Text.Render(head)}
	if counts {
		added, removed := d.Counts()
		label := fmt.Sprintf("+%d -%d", added, removed)
		out[0] = t.Text.Render(l.cut(d.Path, max(1, width-len(label)-2))) + "  " + l.Counts(added, removed)
	}
	digits := 1
	for _, line := range d.Lines {
		digits = max(digits, len(strconv.Itoa(line.Number)))
	}
	room := max(1, width-digits-3)
	for _, line := range d.Lines {
		text := l.cut(strings.ReplaceAll(line.Text, "\t", "    "), room)
		num := fmt.Sprintf("%*d", digits, line.Number)
		switch line.Kind {
		case Added:
			out = append(out, t.Success.Render(num+" + "+text))
		case Removed:
			out = append(out, t.Danger.Render(num+" - "+text))
		default:
			out = append(out, t.Muted.Render(num)+"   "+t.Text.Render(text))
		}
	}
	return out
}
