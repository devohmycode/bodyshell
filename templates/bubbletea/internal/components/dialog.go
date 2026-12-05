package components

import (
	"strings"

	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/theme"
)

// Dialog asks something in a box drawn over the screen: a title, paragraphs or rows of a key and its action, and
// buttons. ← → or Tab move between the buttons, Enter or Space presses one, Esc closes it without a choice.
type Dialog struct {
	Title   string
	Text    []string    // paragraphs, wrapped to the dialog's width
	Rows    [][2]string // a key and what it does, as the help shows them
	Buttons []string
	Danger  bool // the last button deletes something: it is drawn in the danger colour

	focused int
	open    bool
}

// Closed is what HandleKey reports: whether the dialog closed, and the button pressed (-1 for Esc).
type Closed struct {
	Done   bool
	Button int
}

// Show opens the dialog with the focus on a button.
func (d *Dialog) Show(focused int) {
	d.open = true
	d.focused = max(0, min(focused, len(d.Buttons)-1))
}

// Open tells whether the dialog is on screen.
func (d *Dialog) Open() bool { return d.open }

// Focused is the button with the focus.
func (d *Dialog) Focused() int { return d.focused }

// HandleKey takes a key while the dialog is open.
func (d *Dialog) HandleKey(k tea.KeyPressMsg) Closed {
	if !d.open {
		return Closed{}
	}
	switch k.String() {
	case "left", "shift+tab", "h":
		d.focused = (d.focused + len(d.Buttons) - 1) % max(1, len(d.Buttons))
	case "right", "tab", "l":
		d.focused = (d.focused + 1) % max(1, len(d.Buttons))
	case "enter", "space":
		d.open = false
		if len(d.Buttons) == 0 {
			return Closed{Done: true, Button: -1}
		}
		return Closed{Done: true, Button: d.focused}
	case "esc":
		d.open = false
		return Closed{Done: true, Button: -1}
	}
	return Closed{}
}

// View draws the dialog at most maxWidth cells wide and maxHeight lines tall.
func (d *Dialog) View(t theme.Theme, maxWidth, maxHeight int) string {
	on := t.OnSurface
	keyW := 0
	for _, r := range d.Rows {
		keyW = max(keyW, Width(r[0])+2)
	}
	buttons := d.buttons(t)
	want := Width(d.Title) + 6
	for _, p := range d.Text {
		want = max(want, Width(p)+4)
	}
	for _, r := range d.Rows {
		want = max(want, keyW+Width(r[1])+4)
	}
	want = max(want, Width(buttons)+4)
	width := max(12, min(want, maxWidth))
	text := width - 4 // inside the borders, one space each side

	fill := on(t.Text)
	line := func(s string) string { return fill.Render(" ") + PadWith(s, text, fill) + fill.Render(" ") }
	body := []string{line("")}
	for _, p := range d.Text {
		for _, l := range Wrap(p, text) {
			body = append(body, line(on(t.Text).Render(l)))
		}
	}
	for _, r := range d.Rows {
		for i, l := range Wrap(r[1], max(1, text-keyW)) {
			key := ""
			if i == 0 {
				key = r[0]
			}
			body = append(body, line(on(t.Focus).Render(Pad(key, keyW))+on(t.Text).Render(l)))
		}
	}
	if buttons != "" {
		body = append(body, line(""), line(strings.Repeat(" ", max(0, text-Width(buttons)))+buttons))
	}
	if limit := maxHeight - 2; limit > 0 && len(body) > limit {
		body = append(body[:limit-1], line(on(t.Muted).Render(t.Sym.Ellipsis)))
	}
	f := Frame{Title: d.Title, Border: on(t.BorderFocus), Header: on(t.Bold), Fill: fill}
	return strings.Join(f.Render(t.Sym, body, width, 0), "\n")
}

func (d *Dialog) buttons(t theme.Theme) string {
	parts := make([]string, 0, len(d.Buttons))
	for i, b := range d.Buttons {
		label := "[ " + b + " ]"
		switch {
		case i == d.focused:
			parts = append(parts, t.Selected.Render(label))
		case d.Danger && i == len(d.Buttons)-1:
			parts = append(parts, t.OnSurface(t.Danger).Render(label))
		default:
			parts = append(parts, t.OnSurface(t.Text).Render(label))
		}
	}
	return strings.Join(parts, t.OnSurface(t.Text).Render("  "))
}
