package agent

import (
	"fmt"
	"strconv"
	"strings"
)

// CodeView draws a code block: the name of its language above it, then its lines with their numbers. A line too
// long for the width is cut with an ellipsis; while the code still comes (coming), its last line ends with ▍.
func CodeView(l Look, c Code, width int, coming bool) []string {
	t := l.Theme
	var out []string
	if c.Language != "" {
		out = append(out, t.Muted.Render(l.cut(c.Language, width)))
	}
	digits := len(strconv.Itoa(max(1, len(c.Lines))))
	room := max(1, width-digits-2)
	for i, line := range c.Lines {
		line = strings.ReplaceAll(line, "\t", "    ")
		end := ""
		if coming && i == len(c.Lines)-1 {
			line, end = l.cut(line, max(1, room-1)), l.marks().coming
		} else {
			line = l.cut(line, room)
		}
		out = append(out, t.Muted.Render(fmt.Sprintf("%*d", digits, i+1))+"  "+t.Text.Render(line+end))
	}
	if coming && len(c.Lines) == 0 {
		out = append(out, t.Text.Render(l.marks().coming))
	}
	return out
}
