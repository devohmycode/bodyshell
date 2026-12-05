package components

import (
	"strings"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Choice is a choice among a few options shown side by side as radio buttons, "( ) System   (•) Dark   ( ) Light":
// ← → move to the previous or the next option, round the row, and Enter or Space to the next one. A click takes
// the option under the pointer. tview has no radio button; this is written as tview writes its own primitives.
type Choice struct {
	*tview.Box
	th      *theme.Theme
	options []string
	current int
	gap     int
	changed func(index int)
}

// NewChoice makes a choice without options; gap is the number of cells between two options.
func NewChoice(th *theme.Theme, gap int) *Choice {
	return &Choice{Box: tview.NewBox(), th: th, gap: gap}
}

// SetOptions sets the names of the options.
func (c *Choice) SetOptions(options []string) *Choice {
	c.options = options
	return c
}

// SetCurrent marks an option as the current one, without calling the function set with SetChangedFunc.
func (c *Choice) SetCurrent(index int) *Choice {
	c.current = index
	return c
}

// Current is the index of the current option.
func (c *Choice) Current() int { return c.current }

// SetChangedFunc sets the function called when the user takes another option.
func (c *Choice) SetChangedFunc(changed func(index int)) *Choice {
	c.changed = changed
	return c
}

func (c *Choice) text(i int) string {
	mark := c.th.Sym.RadioOff
	if i == c.current {
		mark = c.th.Sym.RadioOn
	}
	return mark + " " + c.options[i]
}

// Width is the width of the options side by side.
func (c *Choice) Width() int {
	n := 0
	for i := range c.options {
		n += Width(c.text(i))
	}
	return n + c.gap*max(0, len(c.options)-1)
}

// Draw draws the options: the current one in the text colour (the focus style while the choice has the focus),
// the others muted.
func (c *Choice) Draw(screen tcell.Screen) {
	x, y, w, h := c.GetRect()
	if w <= 0 || h <= 0 {
		return
	}
	th := *c.th
	Fill(screen, x, y, w, h, plain(th.Text))
	col := x
	for i := range c.options {
		style := th.Muted
		if i == c.current {
			style = th.Text
			if c.HasFocus() {
				style = th.Focus
			}
		}
		col += Print(screen, col, y, x+w-col, c.text(i), style)
		col += Print(screen, col, y, x+w-col, strings.Repeat(" ", c.gap), plain(th.Text))
	}
}

// take makes an option the current one and tells the owner.
func (c *Choice) take(index int) {
	if len(c.options) == 0 {
		return
	}
	index = (index + len(c.options)) % len(c.options)
	if index == c.current {
		return
	}
	c.current = index
	if c.changed != nil {
		c.changed(index)
	}
}

// InputHandler takes ← →, Enter and Space.
func (c *Choice) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	return c.WrapInputHandler(func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
		switch event.Key() {
		case tcell.KeyLeft:
			c.take(c.current - 1)
		case tcell.KeyRight, tcell.KeyEnter:
			c.take(c.current + 1)
		case tcell.KeyRune:
			if event.Rune() == ' ' {
				c.take(c.current + 1)
			}
		}
	})
}

// MouseHandler gives the focus to the choice and takes the option under a click.
func (c *Choice) MouseHandler() mouseHandler {
	return c.WrapMouseHandler(func(
		action tview.MouseAction, event *tcell.EventMouse, setFocus func(p tview.Primitive),
	) (consumed bool, capture tview.Primitive) {
		px, py := event.Position()
		if !c.InRect(px, py) {
			return false, nil
		}
		switch action {
		case tview.MouseLeftDown:
			setFocus(c)
			return true, nil
		case tview.MouseLeftClick:
			x, _, _, _ := c.GetRect()
			col := x
			for i := range c.options {
				end := col + Width(c.text(i))
				if px >= col && px < end {
					c.take(i)
					break
				}
				col = end + c.gap
			}
			return true, nil
		}
		return false, nil
	})
}
