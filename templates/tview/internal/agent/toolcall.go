package agent

import (
	"fmt"
	"strings"

	"bodyshell/internal/components"
)

// The most lines an unfolded tool call shows of its arguments and result.
const toolLines = 12

// ToolCallView draws a tool call on one line: the mark of its state, the tool's name, a summary of its arguments
// ("+1 -1" after it when the result is a diff), and on the right the answer to its approval and its duration.
// Unfolded (open), its arguments and its result follow four columns in, twelve lines at most, then "… 8 more
// lines". While the call waits for an answer, the approval card stands in its place. Selected draws the line as
// the cursor's row; choice and focused are the approval's.
func ToolCallView(l Look, call ToolCall, open bool, width int, selected bool, choice int, focused bool) []Line {
	if call.Pending() {
		return ApprovalView(l, call, width-2, choice, focused)
	}
	t := l.Theme
	took := call.Took
	if call.Mark == MarkRunning {
		took = l.Now.Sub(call.Since)
	}
	right := Duration(took)
	if note := l.answerNote(call.Answer); note != "" {
		right = note + " " + t.Sym.Dot + " " + right
	}
	counts := ""
	if call.Result.Diff != nil {
		added, removed := call.Result.Diff.Counts()
		counts = fmt.Sprintf("+%d -%d", added, removed)
	}
	name := l.cut(call.Name, max(1, width-2))
	room := width - 2 - components.Width(name) - 2 - components.Width(right) - 2
	if counts != "" {
		room -= len(counts) + 2
	}
	summary := ""
	if room > 0 {
		summary = l.cut(call.Summary, room)
	}
	if components.Width(name)+2+components.Width(right)+1 > width {
		right = ""
	}

	mark := l.Mark(call.Mark)
	head := Line{mark, {Text: " ", Style: t.Text}, {Text: name, Style: t.Bold}}
	if summary != "" {
		head = append(head, Span{Text: "  ", Style: t.Text}, Span{Text: summary, Style: t.Text})
	}
	if counts != "" {
		added, removed := call.Result.Diff.Counts()
		head = append(head, Span{Text: "  ", Style: t.Text})
		head = append(head, l.Counts(added, removed)...)
	}
	gap := strings.Repeat(" ", max(1, width-head.Width()-components.Width(right)))
	head = append(head, Span{Text: gap, Style: t.Text}, Span{Text: right, Style: t.Muted})
	out := []Line{head}
	if selected {
		out[0] = l.selected(head.String(), width)
	}
	if !open {
		return out
	}

	var body []Line
	for _, text := range lines(call.Args) {
		body = append(body, line(l.cut(text, width-4), t.Muted))
	}
	switch r := call.Result; {
	case r.Diff != nil:
		body = append(body, DiffView(l, *r.Diff, width-4, false)...)
	case r.Code != nil:
		body = append(body, CodeView(l, *r.Code, width-4, false)...)
	default:
		for _, text := range lines(r.Text) {
			body = append(body, line(l.cut(text, width-4), t.Text))
		}
	}
	if len(body) > toolLines {
		more := len(body) - toolLines
		body = append(body[:toolLines], line(l.cut(l.Tf("agent.more", more), width-4), t.Muted))
	}
	return append(out, l.indent(body, 4)...)
}

// lines splits a text into its lines, none for an empty text.
func lines(s string) []string {
	if s == "" {
		return nil
	}
	return strings.Split(strings.TrimRight(strings.ReplaceAll(s, "\t", "    "), "\n"), "\n")
}

// answerNote is what an answered approval leaves on the tool's line.
func (l Look) answerNote(a Answer) string {
	switch a {
	case AllowOnce:
		return l.T("agent.allowed_once")
	case AllowAlways:
		return l.T("agent.always_allowed")
	case Deny:
		return l.T("agent.denied")
	}
	return ""
}
