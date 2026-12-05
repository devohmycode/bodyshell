package agent

import (
	"strings"

	"bodyshell/internal/components"
)

// StreamingView draws text that arrives in pieces, wrapped at the width, with the ▍ mark after its last character
// while it still comes (coming). A block fenced by ``` lines, the language after the first fence, is drawn as a code
// block, two columns in; nothing else of Markdown is read.
func StreamingView(l Look, text string, width int, coming bool) []Line {
	t := l.Theme
	segs := segments(text)
	var out []Line
	for i, s := range segs {
		last := i == len(segs)-1
		if s.code {
			out = append(out, l.indent(CodeView(l, Code{Language: s.lang, Lines: s.lines}, width-2, coming && last), 2)...)
			continue
		}
		for j, text := range s.lines {
			wrapped := components.Wrap(text, max(1, width))
			end := ""
			if coming && last && j == len(s.lines)-1 {
				// Room for the mark at the end of the last line.
				wrapped, end = components.Wrap(text, max(1, width-1)), l.marks().coming
			}
			for k, w := range wrapped {
				if k == len(wrapped)-1 {
					w += end
				}
				out = append(out, line(w, t.Text))
			}
		}
	}
	if coming && len(out) == 0 {
		out = append(out, line(l.marks().coming, t.Text))
	}
	return out
}

// segment is a run of plain lines, or a fenced block of code.
type segment struct {
	code  bool
	lang  string
	lines []string
}

// segments splits a text into plain runs and fenced code blocks. A trailing line break adds no empty line, and a
// block whose closing fence has not come yet is still a block.
func segments(text string) []segment {
	if text == "" {
		return nil
	}
	lines := strings.Split(strings.ReplaceAll(text, "\t", "    "), "\n")
	if lines[len(lines)-1] == "" {
		lines = lines[:len(lines)-1]
	}
	var segs []segment
	cur := segment{}
	flush := func() {
		if cur.code || len(cur.lines) > 0 {
			segs = append(segs, cur)
		}
	}
	for _, line := range lines {
		fence := strings.HasPrefix(strings.TrimSpace(line), "```")
		switch {
		case fence && !cur.code:
			flush()
			cur = segment{code: true, lang: strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(line), "```"))}
		case fence && cur.code:
			flush()
			cur = segment{}
		default:
			cur.lines = append(cur.lines, line)
		}
	}
	flush()
	return segs
}
