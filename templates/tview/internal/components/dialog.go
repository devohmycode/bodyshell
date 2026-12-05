package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Dialog asks something in a box drawn over the screen: a title, paragraphs or rows of a key and its action, and
// buttons. ← → or Tab move between the buttons, Enter or Space presses one, Esc closes it without a choice; a
// click presses a button too. tview's Modal centres its text and takes a third of the screen; this one sizes
// itself on its text, as the dialogs of the other terminal templates do.
//
// Show it as a page laid over the others (tview.Pages), resized to the whole screen: it draws only its box, in
// the middle, and keeps the clicks from what lies under it.
type Dialog struct {
	*tview.Box
	th      *theme.Theme
	frame   Frame
	box     *tview.Box
	text    []string
	rows    [][2]string
	buttons []*Button
	initial int
	limit   int
	done    func(button int)
}

// NewDialog makes a dialog at most limit cells wide.
func NewDialog(th *theme.Theme, limit int) *Dialog {
	d := &Dialog{Box: tview.NewBox(), th: th, box: tview.NewBox(), limit: limit}
	d.frame = Frame{Header: theme.RoleTitle, Surface: true, PadSide: 1, Focused: func() bool { return true }}
	d.frame.Attach(d.box, th)
	return d
}

// SetTitle sets the title, written in the top border.
func (d *Dialog) SetTitle(title string) *Dialog {
	d.frame.Title = title
	return d
}

// SetText sets the paragraphs, wrapped to the dialog's width.
func (d *Dialog) SetText(paragraphs ...string) *Dialog {
	d.text = paragraphs
	return d
}

// SetRows sets rows of a key and what it does, as the help shows them.
func (d *Dialog) SetRows(rows [][2]string) *Dialog {
	d.rows = rows
	return d
}

// SetButtons sets the buttons, from left to right. With danger, the last one deletes something and is drawn in the
// danger colour. The focus starts on the button at index initial.
func (d *Dialog) SetButtons(labels []string, initial int, danger bool) *Dialog {
	d.buttons = d.buttons[:0]
	for i, label := range labels {
		b := NewButton(d.th, label).OnSurface()
		if danger && i == len(labels)-1 {
			b.Danger()
		}
		b.SetSelectedFunc(func() { d.close(i) })
		d.buttons = append(d.buttons, b)
	}
	d.initial = max(0, min(initial, len(labels)-1))
	return d
}

// SetLabels renames the buttons, when the language changes.
func (d *Dialog) SetLabels(labels []string) *Dialog {
	for i, b := range d.buttons {
		if i < len(labels) {
			b.SetText(labels[i])
		}
	}
	return d
}

// SetDoneFunc sets the function called when the dialog closes, with the index of the button pressed, or -1 for
// Esc.
func (d *Dialog) SetDoneFunc(done func(button int)) *Dialog {
	d.done = done
	return d
}

func (d *Dialog) close(button int) {
	if d.done != nil {
		d.done(button)
	}
}

// Focused is the index of the button that has the focus, -1 when none has.
func (d *Dialog) Focused() int {
	for i, b := range d.buttons {
		if b.HasFocus() {
			return i
		}
	}
	return -1
}

// Focus gives the focus to the first button to press.
func (d *Dialog) Focus(delegate func(p tview.Primitive)) {
	if len(d.buttons) == 0 {
		d.Box.Focus(delegate)
		return
	}
	delegate(d.buttons[d.initial])
}

// HasFocus tells whether the dialog has the focus.
func (d *Dialog) HasFocus() bool { return d.Focused() >= 0 || d.Box.HasFocus() }

// Blur takes the focus away from the dialog and its buttons.
func (d *Dialog) Blur() {
	for _, b := range d.buttons {
		if b.HasFocus() {
			b.Blur()
		}
	}
	d.Box.Blur()
}

// InputHandler takes the keys of the dialog.
func (d *Dialog) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	return d.WrapInputHandler(func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
		move := func(step int) {
			if n := len(d.buttons); n > 0 {
				setFocus(d.buttons[(max(d.Focused(), 0)+step+n)%n])
			}
		}
		switch event.Key() {
		case tcell.KeyLeft, tcell.KeyBacktab:
			move(-1)
		case tcell.KeyRight, tcell.KeyTab:
			move(1)
		case tcell.KeyEnter:
			d.close(d.Focused())
		case tcell.KeyEscape:
			d.close(-1)
		case tcell.KeyRune:
			switch event.Rune() {
			case 'h':
				move(-1)
			case 'l':
				move(1)
			case ' ':
				d.close(d.Focused())
			}
		}
	})
}

// MouseHandler gives the clicks to the buttons and keeps the others from what lies under the dialog.
func (d *Dialog) MouseHandler() mouseHandler {
	return d.WrapMouseHandler(func(
		action tview.MouseAction, event *tcell.EventMouse, setFocus func(p tview.Primitive),
	) (consumed bool, capture tview.Primitive) {
		for _, b := range d.buttons {
			if consumed, capture = b.MouseHandler()(action, event, setFocus); consumed {
				return
			}
		}
		return action != tview.MouseMove, nil
	})
}

// dialogLine is a line of the inside of a dialog: a key, in the focus style, and a text.
type dialogLine struct {
	key, text string
}

// Draw draws the dialog in the middle of its box, which is the whole screen.
func (d *Dialog) Draw(screen tcell.Screen) {
	x, y, w, h := d.GetRect()
	th := *d.th
	keyWidth := 0
	for _, r := range d.rows {
		keyWidth = max(keyWidth, Width(r[0])+2)
	}
	buttonsWidth := 0
	for i, b := range d.buttons {
		if i > 0 {
			buttonsWidth += 2
		}
		buttonsWidth += b.Width()
	}
	want := max(Width(d.frame.Title)+6, buttonsWidth+4)
	for _, p := range d.text {
		want = max(want, Width(p)+4)
	}
	for _, r := range d.rows {
		want = max(want, keyWidth+Width(r[1])+4)
	}
	width := max(12, min(want, w-4, d.limit))
	inner := width - 4 // inside the borders, with a space on each side

	lines := []dialogLine{{}}
	for _, p := range d.text {
		for _, l := range Wrap(p, inner) {
			lines = append(lines, dialogLine{text: l})
		}
	}
	for _, r := range d.rows {
		for i, l := range Wrap(r[1], max(1, inner-keyWidth)) {
			key := ""
			if i == 0 {
				key = r[0]
			}
			lines = append(lines, dialogLine{key: key, text: l})
		}
	}
	foot := 0
	if len(d.buttons) > 0 {
		foot = 2 // a blank line, then the buttons
	}
	// A screen too short for every line: the last one that fits says that more follow.
	cut := false
	if room := h - 4 - foot; room > 0 && len(lines) > room {
		lines, cut = lines[:room], true
	}
	height := len(lines) + foot + 2
	d.box.SetRect(x+(w-width)/2, y+(h-height)/2, width, height)
	d.box.Draw(screen)

	ix, iy, iw, _ := d.box.GetInnerRect()
	for i, l := range lines {
		if cut && i == len(lines)-1 {
			Print(screen, ix, iy+i, iw, th.Sym.Ellipsis, th.OnSurface(th.Muted))
			break
		}
		Print(screen, ix, iy+i, keyWidth, l.key, th.OnSurface(th.Focus))
		Print(screen, ix+keyWidth, iy+i, iw-keyWidth, l.text, th.OnSurface(th.Text))
	}
	col := ix + iw - buttonsWidth
	for _, b := range d.buttons {
		b.SetRect(col, iy+len(lines)+1, b.Width(), 1)
		b.Draw(screen)
		col += b.Width() + 2
	}
}
