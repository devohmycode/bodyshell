package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Sized is a primitive whose height follows the width it is given: a wrapped text, a row of cards.
type Sized interface {
	Height(width int) int
}

// Wide is a primitive with a width of its own, narrower than the column it stands in: a button.
type Wide interface {
	Width() int
}

// Scroll is a column of primitives, taller than its box when it has to be: the content of a page. tview lays
// primitives out but does not scroll them; Scroll draws the lines in view through a screen that cuts what falls
// outside its box, and keeps the control that has the focus in view. The mouse wheel scrolls it, and so do ↑ ↓,
// Home and End while none of its controls has the focus.
type Scroll struct {
	*tview.Box
	th     *theme.Theme
	items  []scrollItem
	group  int
	offset int             // the first line of the content in view
	total  int             // the height of the content at the last draw
	rows   int             // the height of the box at the last draw
	shown  tview.Primitive // the item that had the focus at the last draw
}

type scrollItem struct {
	p           tview.Primitive // nil for a blank line
	lines       int             // its height, when p is not Sized
	group       int
	top, bottom int // its lines in the content at the last draw, bottom excluded
}

// NewScroll makes an empty column.
func NewScroll(th *theme.Theme) *Scroll {
	return &Scroll{Box: tview.NewBox(), th: th}
}

// Add puts a primitive under the ones already there. It takes the height its Height method gives at the column's
// width, or one line.
func (s *Scroll) Add(p tview.Primitive) *Scroll { return s.AddLines(p, 1) }

// AddLines puts a primitive that takes a set number of lines: a list, a table.
func (s *Scroll) AddLines(p tview.Primitive, lines int) *Scroll {
	s.items = append(s.items, scrollItem{p: p, lines: lines, group: s.group})
	return s
}

// Space leaves a blank line.
func (s *Scroll) Space() *Scroll {
	s.items = append(s.items, scrollItem{lines: 1, group: s.group})
	return s
}

// Group starts a group: what is added until the next call belongs together, and the column shows the whole group
// of the control that takes the focus (a setting with its hint, a component with its heading).
func (s *Scroll) Group() *Scroll {
	s.group++
	return s
}

// Lines tells where the column stands: the first line in view, the height of the content and the height of the
// box, as of the last draw.
func (s *Scroll) Lines() (offset, total, rows int) { return s.offset, s.total, s.rows }

// Thumb gives the rows of the box that stand for the lines in view, for the mark of a Frame; none when the whole
// content is in view.
func (s *Scroll) Thumb() (first, last int) {
	if s.rows <= 0 || s.total <= s.rows {
		return 0, 0
	}
	size := max(1, s.rows*s.rows/s.total)
	first = s.offset * (s.rows - size) / (s.total - s.rows)
	return first, first + size
}

// ScrollTo shows the content from a line; a line past the end shows its end.
func (s *Scroll) ScrollTo(line int) { s.offset = line }

// Page moves the content by the height of the box, up when dir is negative.
func (s *Scroll) Page(dir int) { s.offset += dir * max(1, s.rows) }

func (s *Scroll) focused() tview.Primitive {
	for _, it := range s.items {
		if it.p != nil && it.p.HasFocus() {
			return it.p
		}
	}
	return nil
}

// measure gives each item its lines in the content at a width.
func (s *Scroll) measure(width int) {
	top := 0
	for i := range s.items {
		it := &s.items[i]
		h := it.lines
		if sized, ok := it.p.(Sized); ok {
			h = sized.Height(width)
		}
		it.top, it.bottom = top, top+h
		top += h
	}
	s.total = top
}

// reveal scrolls as little as needed to show the group of an item, or the item alone when its group is taller than
// the box.
func (s *Scroll) reveal(p tview.Primitive) {
	top, bottom, group := -1, -1, -1
	for _, it := range s.items {
		if it.p == p {
			top, bottom, group = it.top, it.bottom, it.group
		}
	}
	if group < 0 {
		return
	}
	gtop, gbottom := top, bottom
	for _, it := range s.items {
		if it.group == group && it.bottom > it.top {
			gtop, gbottom = min(gtop, it.top), max(gbottom, it.bottom)
		}
	}
	if gbottom-gtop <= s.rows {
		top, bottom = gtop, gbottom
	}
	if bottom > s.offset+s.rows {
		s.offset = bottom - s.rows
	}
	if top < s.offset {
		s.offset = top
	}
}

// Draw draws the lines of the column that are in view.
func (s *Scroll) Draw(screen tcell.Screen) {
	x, y, w, h := s.GetRect()
	if w <= 0 || h <= 0 {
		return
	}
	Fill(screen, x, y, w, h, plain(s.th.Text))
	s.rows = h
	s.measure(w)
	focused := s.focused()
	if focused != nil && focused != s.shown {
		s.reveal(focused)
	}
	s.shown = focused
	s.offset = max(0, min(s.offset, s.total-h))

	view := clip{Screen: screen, x: x, y: y, w: w, h: h}
	inView := false
	for _, it := range s.items {
		if it.p == nil {
			continue
		}
		width := w
		if wide, ok := it.p.(Wide); ok && wide.Width() > 0 {
			width = min(w, wide.Width())
		}
		it.p.SetRect(x, y+it.top-s.offset, width, it.bottom-it.top)
		if it.bottom <= s.offset || it.top >= s.offset+h || it.bottom == it.top {
			continue
		}
		if it.p == focused {
			inView = true // drawn last, so that a list it opens lies over what follows
			continue
		}
		it.p.Draw(view)
	}
	if inView {
		focused.Draw(view)
	} else if focused != nil {
		screen.HideCursor() // the cursor of a field that scrolled out of view
	}
}

// Focus gives the focus to the column itself: ↑ ↓ then scroll it.
func (s *Scroll) Focus(delegate func(p tview.Primitive)) { s.Box.Focus(delegate) }

// HasFocus tells whether the column or one of its primitives has the focus.
func (s *Scroll) HasFocus() bool { return s.focused() != nil || s.Box.HasFocus() }

// InputHandler gives the keys to the primitive that has the focus; without one, they scroll the column.
func (s *Scroll) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	return s.WrapInputHandler(func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
		if p := s.focused(); p != nil {
			if handler := p.InputHandler(); handler != nil {
				handler(event, setFocus)
			}
			return
		}
		switch event.Key() {
		case tcell.KeyUp:
			s.offset--
		case tcell.KeyDown:
			s.offset++
		case tcell.KeyHome:
			s.offset = 0
		case tcell.KeyEnd:
			s.offset = s.total
		}
	})
}

// PasteHandler gives a pasted text to the primitive that has the focus.
func (s *Scroll) PasteHandler() func(text string, setFocus func(p tview.Primitive)) {
	return s.WrapPasteHandler(func(text string, setFocus func(p tview.Primitive)) {
		if p := s.focused(); p != nil {
			if handler := p.PasteHandler(); handler != nil {
				handler(text, setFocus)
			}
		}
	})
}

// MouseHandler scrolls the column with the wheel and gives the clicks to the primitives in view.
func (s *Scroll) MouseHandler() mouseHandler {
	return s.WrapMouseHandler(func(
		action tview.MouseAction, event *tcell.EventMouse, setFocus func(p tview.Primitive),
	) (consumed bool, capture tview.Primitive) {
		if !s.InRect(event.Position()) {
			return false, nil
		}
		switch action {
		case tview.MouseScrollUp:
			s.offset -= 3
			return true, nil
		case tview.MouseScrollDown:
			s.offset += 3
			return true, nil
		}
		for _, it := range s.items {
			if it.p == nil || it.bottom <= s.offset || it.top >= s.offset+s.rows {
				continue
			}
			if handler := it.p.MouseHandler(); handler != nil {
				if consumed, capture = handler(action, event, setFocus); consumed {
					return
				}
			}
		}
		return false, nil
	})
}

// clip is a screen that draws inside a rectangle only, and gives the far corner of that rectangle as its size, so
// that a primitive scrolled partly out of a Scroll is cut at its edge and a dropdown opens inside it.
type clip struct {
	tcell.Screen
	x, y, w, h int
}

func (c clip) in(x, y int) bool { return x >= c.x && x < c.x+c.w && y >= c.y && y < c.y+c.h }

// SetContent writes a cell when it lies inside the rectangle.
func (c clip) SetContent(x, y int, primary rune, combining []rune, style tcell.Style) {
	if c.in(x, y) {
		c.Screen.SetContent(x, y, primary, combining, style)
	}
}

// ShowCursor shows the cursor inside the rectangle and hides it outside.
func (c clip) ShowCursor(x, y int) {
	if c.in(x, y) {
		c.Screen.ShowCursor(x, y)
	} else {
		c.Screen.HideCursor()
	}
}

// Size is the far corner of the rectangle: nothing is drawn beyond it.
func (c clip) Size() (width, height int) { return c.x + c.w, c.y + c.h }
