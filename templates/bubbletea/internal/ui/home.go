package ui

import (
	"fmt"
	"strings"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
)

// home is the Home page: a welcome, cards about what the template holds, the first steps. It has no control.
type home struct{ basePage }

func (*home) Title() string { return i18n.Key("page.home") }

// homeCards are the cards of the Home page, the key of a title and the key of its text: two, so that the page
// fits in 80 × 24 without scrolling.
func homeCards() [][2]string {
	return [][2]string{
		{i18n.Key("home.card.shell"), i18n.Key("home.card.shell.text")},
		{i18n.Key("home.card.theme"), i18n.Key("home.card.theme.text")},
	}
}

func (*home) View(c *Context, w int) Body {
	t := c.Theme
	lines := []string{t.Bold.Render(c.Tf("home.title", AppName)), ""}
	lines = append(lines, components.Style(components.Wrap(c.T("home.intro"), w), t.Text)...)
	lines = append(lines, "")
	lines = append(lines, cards(c, w, homeCards())...)
	lines = append(lines, "", t.Bold.Render(c.T("home.start")))
	for i, step := range []string{c.T("home.step1"), c.T("home.step2")} {
		prefix := fmt.Sprintf("  %d. ", i+1)
		for j, l := range components.Wrap(step, w-len(prefix)) {
			if j > 0 {
				prefix = strings.Repeat(" ", len(prefix))
			}
			lines = append(lines, t.Text.Render(prefix+l))
		}
	}
	return Body{Lines: lines, FocusTop: -1, FocusBottom: -1}
}

// cards lays cards side by side, as many as the width holds, 27 cells wide each.
func cards(c *Context, w int, list [][2]string) []string {
	t := c.Theme
	cw := min(27, w)
	per := max(1, (w+1)/(cw+1))
	var out []string
	for i := 0; i < len(list); i += per {
		var boxes [][]string
		height := 0
		for _, card := range list[i:min(i+per, len(list))] {
			body := components.Indent(components.Wrap(c.T(card[1]), cw-4), 1)
			f := components.Frame{Title: c.T(card[0]), Border: t.Border, Header: t.Bold}
			box := f.Render(t.Sym, components.Style(body, t.Text), cw, 0)
			boxes = append(boxes, box)
			height = max(height, len(box))
		}
		for y := range height {
			parts := make([]string, len(boxes))
			for j, box := range boxes {
				line := ""
				if y < len(box) {
					line = box[y]
				}
				parts[j] = components.Pad(line, cw)
			}
			out = append(out, strings.Join(parts, " "))
		}
		if i+per < len(list) {
			out = append(out, "")
		}
	}
	return out
}
