package agent

import (
	"fmt"
	"strconv"
	"strings"
)

// CodeView draws a code block: the name of its language above it, then its lines with their numbers. A line too
// long for the width is cut with an ellipsis; while the code still comes (coming), its last line ends with ▍.
func CodeView(l Look, c Code, width int, coming bool) []Line {
	t := l.Theme
	var out []Line
	if c.Language != "" {
		out = append(out, line(l.cut(c.Language, width), t.Muted))
	}
	digits := len(strconv.Itoa(max(1, len(c.Lines))))
	room := max(1, width-digits-2)
	for i, text := range c.Lines {
		text = strings.ReplaceAll(text, "\t", "    ")
		if coming && i == len(c.Lines)-1 {
			text = l.cut(text, max(1, room-1)) + l.marks().coming
		} else {
			text = l.cut(text, room)
		}
		out = append(out, Line{
			{Text: fmt.Sprintf("%*d", digits, i+1), Style: t.Muted},
			{Text: "  ", Style: t.Text},
			{Text: text, Style: t.Text},
		})
	}
	if coming && len(c.Lines) == 0 {
		out = append(out, line(l.marks().coming, t.Text))
	}
	return out
}
