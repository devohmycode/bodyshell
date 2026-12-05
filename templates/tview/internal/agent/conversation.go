package agent

import (
	"slices"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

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

// ConversationLines draws every turn, a blank line between two turns, and says where each block stands in the
// lines. An empty conversation says what to do.
func ConversationLines(l Look, c Conversation, width int, sel Selection) ([]Line, map[Ref][2]int) {
	where := map[Ref][2]int{}
	if len(c.Turns) == 0 {
		return wrap(l.T("agent.empty"), width, l.Theme.Muted), where
	}
	var out []Line
	for i, turn := range c.Turns {
		if i > 0 {
			out = append(out, nil)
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

// ConversationView is the conversation on screen, a tview primitive: it draws the turns of the conversation it is
// given and scrolls them. It follows the latest line while the reader is at the bottom; scrolling up lets go of it,
// and a "↓ new" mark shows in the bottom right corner when something arrives meanwhile; End comes back to the latest
// line. With the focus, ↑ ↓ (or k j) move its cursor between the blocks that fold, Enter or Space folds or unfolds
// the one under it, PgUp and PgDn scroll and Home goes to the top. The wheel scrolls it; a click on the line of a
// block that folds folds or unfolds it, and a click on a choice of an approval answers.
type ConversationView struct {
	*tview.Box
	Follow bool // the view follows the latest line
	Top    int  // the first line in view, while it does not follow
	Unseen bool // something arrived below while the view did not follow
	Cursor Ref  // the block under the cursor, Turn -1 for none

	conv     *Conversation
	look     func() Look
	approval *Approval

	// The size of the last draw, for scrolling between two draws, and the lines it showed, for the clicks.
	width, height int
	shown         []Line
	shownTop      int
	where         map[Ref][2]int
}

// NewConversationView makes a view of the conversation conv points at, which follows the latest line. look gives
// the look of the moment; approval is the focus of the approvals, whose choice and focus the cards show.
func NewConversationView(conv *Conversation, look func() Look, approval *Approval) *ConversationView {
	return &ConversationView{
		Box: tview.NewBox(), Follow: true, Cursor: Ref{Turn: -1, Block: -1},
		conv: conv, look: look, approval: approval,
	}
}

// selection is the cursor's block while the view has the focus, and the approval's choice.
func (v *ConversationView) selection() Selection {
	sel := NoSelection
	if v.approval != nil {
		sel.Choice, sel.Focused = v.approval.Choice, v.approval.HasFocus()
	}
	if v.HasFocus() {
		sel.Block = v.Cursor
	}
	return sel
}

// layout draws the lines at the width of the last draw.
func (v *ConversationView) layout() ([]Line, map[Ref][2]int) {
	return ConversationLines(v.look(), *v.conv, max(1, v.width), v.selection())
}

// top is the first line in view.
func (v *ConversationView) top(total int) int {
	if v.Follow {
		return max(0, total-v.height)
	}
	return max(0, min(v.Top, total-v.height))
}

// Scroll moves the view by delta lines; reaching the bottom follows the latest line again.
func (v *ConversationView) Scroll(delta int) {
	lines, _ := v.layout()
	total := len(lines)
	v.Top = max(0, min(v.top(total)+delta, total-v.height))
	v.settle(total)
}

// Page scrolls by the height of the view, less a line, up when dir is negative.
func (v *ConversationView) Page(dir int) { v.Scroll(dir * max(1, v.height-1)) }

// End comes back to the latest line and follows it again.
func (v *ConversationView) End() { v.Follow, v.Unseen = true, false }

// Show scrolls as little as needed to bring the lines of span (from, to) into view, its first line first.
func (v *ConversationView) Show(span [2]int) {
	lines, _ := v.layout()
	total := len(lines)
	top := v.top(total)
	if span[1] > top+v.height {
		top = span[1] - v.height
	}
	if span[0] < top {
		top = span[0]
	}
	v.Top = max(0, min(top, total-v.height))
	v.settle(total)
}

// Arrived records that something came: the mark shows unless the view follows.
func (v *ConversationView) Arrived() {
	if !v.Follow {
		v.Unseen = true
	}
}

func (v *ConversationView) settle(total int) {
	v.Follow = v.Top >= total-v.height
	if v.Follow {
		v.Unseen = false
	}
}

// MoveCursor goes to the previous (dir -1) or next (dir 1) block that folds, and brings it into view.
func (v *ConversationView) MoveCursor(dir int) {
	refs := v.conv.Foldables()
	if len(refs) == 0 {
		return
	}
	i := slices.Index(refs, v.Cursor)
	if i < 0 {
		i = len(refs)
	}
	v.Cursor = refs[max(0, min(len(refs)-1, i+dir))]
	v.showCursor()
}

// Toggle folds or unfolds the block under the cursor.
func (v *ConversationView) Toggle() {
	*v.conv = v.conv.Toggle(v.Cursor)
	v.showCursor()
}

func (v *ConversationView) showCursor() {
	if v.height <= 0 {
		return
	}
	if _, where := v.layout(); len(where) > 0 {
		if span, ok := where[v.Cursor]; ok {
			v.Show(span)
		}
	}
}

// Focus gives the view the focus, its cursor on the last block that folds when it stood on none.
func (v *ConversationView) Focus(delegate func(p tview.Primitive)) {
	if refs := v.conv.Foldables(); !slices.Contains(refs, v.Cursor) {
		v.Cursor = Ref{Turn: -1, Block: -1}
		if len(refs) > 0 {
			v.Cursor = refs[len(refs)-1]
		}
	}
	v.Box.Focus(delegate)
}

// UsesUpDown tells the shell that ↑ ↓ move the cursor here.
func (v *ConversationView) UsesUpDown() bool { return true }

// Draw draws the lines in view, and the "↓ new" mark when something arrived below while the view did not follow.
func (v *ConversationView) Draw(screen tcell.Screen) {
	x, y, w, h := v.GetRect()
	if w <= 0 || h <= 0 {
		return
	}
	l := v.look()
	components.Fill(screen, x, y, w, h, l.Theme.Text)
	v.width, v.height = w, h
	lines, where := v.layout()
	top := v.top(len(lines))
	v.shown, v.shownTop, v.where = lines, top, where
	for i := range h {
		if n := top + i; n < len(lines) {
			lines[n].Draw(screen, x, y+i, w)
		}
	}
	if v.Unseen && !v.Follow {
		mark := l.marks().below + " " + l.T("agent.new")
		if mw := components.Width(mark); mw < w {
			components.Fill(screen, x+w-mw-1, y+h-1, mw+1, 1, l.Theme.Text)
			components.Print(screen, x+w-mw, y+h-1, mw, mark, l.Theme.Accent.Bold(true))
		}
	}
}

// InputHandler takes ↑ ↓, k j, Enter, Space, PgUp, PgDn, Home and End.
func (v *ConversationView) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	return v.WrapInputHandler(func(event *tcell.EventKey, _ func(p tview.Primitive)) {
		switch event.Key() {
		case tcell.KeyUp:
			v.MoveCursor(-1)
		case tcell.KeyDown:
			v.MoveCursor(1)
		case tcell.KeyEnter:
			v.Toggle()
		case tcell.KeyPgUp:
			v.Page(-1)
		case tcell.KeyPgDn:
			v.Page(1)
		case tcell.KeyHome:
			v.Scroll(-len(v.shown))
		case tcell.KeyEnd:
			v.End()
		case tcell.KeyRune:
			switch event.Rune() {
			case 'k':
				v.MoveCursor(-1)
			case 'j':
				v.MoveCursor(1)
			case ' ':
				v.Toggle()
			}
		}
	})
}

// MouseHandler scrolls with the wheel; a click folds or unfolds the block whose line it falls on, answers with the
// choice of an approval it falls on, and gives the view the focus otherwise.
func (v *ConversationView) MouseHandler() func(tview.MouseAction, *tcell.EventMouse, func(tview.Primitive)) (bool, tview.Primitive) {
	return v.WrapMouseHandler(func(
		action tview.MouseAction, event *tcell.EventMouse, setFocus func(p tview.Primitive),
	) (consumed bool, capture tview.Primitive) {
		px, py := event.Position()
		if !v.InRect(px, py) {
			return false, nil
		}
		switch action {
		case tview.MouseScrollUp:
			v.Scroll(-3)
			return true, nil
		case tview.MouseScrollDown:
			v.Scroll(3)
			return true, nil
		case tview.MouseLeftDown:
			return true, nil
		case tview.MouseLeftClick:
			x, y, _, _ := v.GetRect()
			n := v.shownTop + py - y
			if n < 0 || n >= len(v.shown) {
				setFocus(v)
				return true, nil
			}
			if s, ok := v.shown[n].At(px - x); ok && s.Answer != NoAnswer && v.approval != nil {
				v.approval.Answer(s.Answer)
				return true, nil
			}
			for ref, span := range v.where {
				if span[0] == n && v.foldable(ref) {
					v.Cursor = ref
					setFocus(v)
					v.Toggle()
					return true, nil
				}
			}
			setFocus(v)
			return true, nil
		}
		return false, nil
	})
}

// foldable tells whether a block folds.
func (v *ConversationView) foldable(r Ref) bool { return slices.Contains(v.conv.Foldables(), r) }
