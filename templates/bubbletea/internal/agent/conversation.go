package agent

import (
	"github.com/charmbracelet/x/ansi"

	"bodyshell/internal/components"
)

// Selection is where the focus stands in the conversation: the block under the cursor (Turn -1 for none), and the
// cursor of an approval waiting for an answer.
type Selection struct {
	Block   Ref
	Choice  int
	Focused bool
}

// NoSelection selects nothing.
var NoSelection = Selection{Block: Ref{Turn: -1, Block: -1}}

// ConversationView draws the turns and scrolls them. It follows the latest line while the reader is at the
// bottom; scrolling up lets go of it, and a "↓ new" mark shows in the bottom right corner when something arrives
// meanwhile; End comes back to the latest line.
type ConversationView struct {
	Follow bool // the view follows the latest line
	Top    int  // the first line in view, while it does not follow
	Unseen bool // something arrived below while the view did not follow
}

// NewConversationView makes a view that follows the latest line.
func NewConversationView() ConversationView { return ConversationView{Follow: true} }

// Lines draws every turn, a blank line between two turns, and says where each block stands in the lines.
func (v ConversationView) Lines(l Look, c Conversation, width int, sel Selection) ([]string, map[Ref][2]int) {
	t := l.Theme
	where := map[Ref][2]int{}
	if len(c.Turns) == 0 {
		return wrap(l.T("agent.empty"), width, t.Muted), where
	}
	var out []string
	for i, turn := range c.Turns {
		if i > 0 {
			out = append(out, "")
		}
		o := MessageOptions{Coming: i == len(c.Turns)-1 && c.State == StateWriting, Selected: -1, Choice: sel.Choice, Focused: sel.Focused}
		if sel.Block.Turn == i {
			o.Selected = sel.Block.Block
		}
		lines, spans := MessageView(l, turn, width, o)
		for j, s := range spans {
			where[Ref{i, j}] = [2]int{len(out) + s[0], len(out) + s[1]}
		}
		out = append(out, lines...)
	}
	return out, where
}

// top is the first line in view.
func (v ConversationView) top(total, height int) int {
	if v.Follow {
		return max(0, total-height)
	}
	return max(0, min(v.Top, total-height))
}

// Window is the part of the lines in view, height rows width cells wide, with the "↓ new" mark when something
// arrived below while the view did not follow.
func (v ConversationView) Window(l Look, lines []string, width, height int) []string {
	out := make([]string, height)
	top := v.top(len(lines), height)
	for i := range out {
		if n := top + i; n < len(lines) {
			out[i] = components.Pad(lines[n], width)
		} else {
			out[i] = components.Pad("", width)
		}
	}
	if v.Unseen && !v.Follow && height > 0 {
		mark := l.marks().below + " " + l.T("agent.new")
		w := components.Width(mark)
		if w < width {
			last := out[height-1]
			out[height-1] = ansi.Truncate(last, width-w-1, "") + ansi.ResetStyle + " " + l.Theme.Accent.Bold(true).Render(mark)
		}
	}
	return out
}

// Scroll moves the view by delta lines; reaching the bottom follows the latest line again.
func (v *ConversationView) Scroll(delta, total, height int) {
	v.Top = max(0, min(v.top(total, height)+delta, total-height))
	v.settle(total, height)
}

// End comes back to the latest line and follows it again.
func (v *ConversationView) End() { v.Follow, v.Unseen = true, false }

// Show scrolls as little as needed to bring the lines of span (from, to) into view, its first line first.
func (v *ConversationView) Show(span [2]int, total, height int) {
	top := v.top(total, height)
	if span[1] > top+height {
		top = span[1] - height
	}
	if span[0] < top {
		top = span[0]
	}
	v.Top = max(0, min(top, total-height))
	v.settle(total, height)
}

// Arrived records that something came: the mark shows unless the view follows.
func (v *ConversationView) Arrived() {
	if !v.Follow {
		v.Unseen = true
	}
}

func (v *ConversationView) settle(total, height int) {
	v.Follow = v.Top >= total-height
	if v.Follow {
		v.Unseen = false
	}
}
