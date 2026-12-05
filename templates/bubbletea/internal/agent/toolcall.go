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
func ToolCallView(l Look, call ToolCall, open bool, width int, selected bool, choice int, focused bool) []string {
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

	plain := markChar(l, call.Mark) + " " + name
	styled := l.Mark(call.Mark) + " " + t.Bold.Render(name)
	if summary != "" {
		plain += "  " + summary
		styled += "  " + t.Text.Render(summary)
	}
	if counts != "" {
		added, removed := call.Result.Diff.Counts()
		plain += "  " + counts
		styled += "  " + l.Counts(added, removed)
	}
	gap := strings.Repeat(" ", max(1, width-components.Width(plain)-components.Width(right)))
	out := []string{styled + gap + t.Muted.Render(right)}
	if selected {
		out[0] = l.selected(plain+gap+right, width)
	}
	if !open {
		return out
	}

	var body []string
	for _, line := range lines(call.Args) {
		body = append(body, t.Muted.Render(l.cut(line, width-4)))
	}
	switch r := call.Result; {
	case r.Diff != nil:
		body = append(body, DiffView(l, *r.Diff, width-4, false)...)
	case r.Code != nil:
		body = append(body, CodeView(l, *r.Code, width-4, false)...)
	default:
		for _, line := range lines(r.Text) {
			body = append(body, t.Text.Render(l.cut(line, width-4)))
		}
	}
	if len(body) > toolLines {
		more := len(body) - toolLines
		body = append(body[:toolLines], t.Muted.Render(l.cut(l.Tf("agent.more", more), width-4)))
	}
	return append(out, indent(body, 4)...)
}

// lines splits a text into its lines, none for an empty text.
func lines(s string) []string {
	if s == "" {
		return nil
	}
	return strings.Split(strings.TrimRight(strings.ReplaceAll(s, "\t", "    "), "\n"), "\n")
}

// markChar is the mark of a state without its colour.
func markChar(l Look, m Mark) string {
	mk := l.marks()
	switch m {
	case MarkRunning:
		return mk.running
	case MarkDone:
		return mk.done
	case MarkFailed:
		return mk.failed
	case MarkCancelled:
		return mk.cancelled
	default:
		return mk.waiting
	}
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
