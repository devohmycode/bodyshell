package components

import (
	"strings"

	"charm.land/lipgloss/v2"

	"bodyshell/internal/theme"
)

// Frame draws a box around lines: the navigation pane, the content area, cards, dialogs. Its corners and sides
// follow the symbols, so that ASCII draws it with + - |.
type Frame struct {
	Title  string         // written in the top border, "" for none
	Lead   bool           // "┌─ Title ──┐" rather than "┌ Title ───┐"
	Border lipgloss.Style // the border's colour
	Header lipgloss.Style // the title's style
	Fill   lipgloss.Style // the inside's background, for dialogs and notifications

	// Thumb marks rows of the inside, from Thumb[0] to Thumb[1] excluded, on the right border: where a scrolled
	// content stands. Thumb[1] <= Thumb[0] draws none.
	Thumb [2]int
}

// Render draws the frame width cells wide around body. With height > 0 the frame is that many lines tall, the body
// cut or filled to fit.
func (f Frame) Render(sym theme.Symbols, body []string, width, height int) []string {
	inner := width - 2
	if inner < 0 {
		return nil
	}
	rows := body
	if height > 0 {
		rows = make([]string, max(0, height-2))
		copy(rows, body)
	}
	out := make([]string, 0, len(rows)+2)
	out = append(out, f.top(sym, inner))
	thumb := lipgloss.NewStyle().Inherit(f.Border).Bold(true)
	for i, r := range rows {
		right := f.Border.Render(sym.Vertical)
		if i >= f.Thumb[0] && i < f.Thumb[1] {
			right = thumb.Render(thumbChar(sym))
		}
		out = append(out, f.Border.Render(sym.Vertical)+PadWith(r, inner, f.Fill)+right)
	}
	out = append(out, f.Border.Render(sym.BottomLeft+strings.Repeat(sym.Horizontal, inner)+sym.BottomRight))
	return out
}

func thumbChar(sym theme.Symbols) string {
	if sym.ASCII {
		return "#"
	}
	return "┃"
}

func (f Frame) top(sym theme.Symbols, inner int) string {
	if f.Title == "" || inner < 4 {
		return f.Border.Render(sym.TopLeft + strings.Repeat(sym.Horizontal, inner) + sym.TopRight)
	}
	lead := ""
	if f.Lead {
		lead = sym.Horizontal
	}
	room := inner - Width(lead) - 2
	title := Cut(f.Title, room, sym.Ellipsis)
	rest := inner - Width(lead) - 2 - Width(title)
	return f.Border.Render(sym.TopLeft+lead+" ") + f.Header.Render(title) +
		f.Border.Render(" "+strings.Repeat(sym.Horizontal, rest)+sym.TopRight)
}
