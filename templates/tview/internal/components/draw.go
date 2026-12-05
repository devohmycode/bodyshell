// Package components holds the base components: tview's own primitives dressed in the app's theme (table, list,
// text field, checkbox, dropdown, button), and the primitives tview lacks, written the way tview writes its own
// (text, frame, scrolling column, choice, tabs, dialog, progress bar, spinner, notification).
//
// A component keeps a pointer to the theme of the moment and reads it when it draws itself, so that a change of
// theme, colour depth or symbols shows at the next draw. tview's own primitives keep their styles: Restyle gives
// them the theme again after a change.
package components

import (
	"strings"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/uniseg"
)

// Width is the number of cells a text takes on screen.
func Width(s string) int { return uniseg.StringWidth(s) }

// Print writes a text at a cell in a style, on one line and in at most width cells; it returns the cells it took.
// It writes the text as it is: unlike tview.Print, it reads no style tag, so that "[x]" stays "[x]".
func Print(screen tcell.Screen, x, y, width int, text string, style tcell.Style) int {
	used := 0
	g := uniseg.NewGraphemes(text)
	for g.Next() {
		w := g.Width()
		if w == 0 {
			continue
		}
		if used+w > width {
			break
		}
		r := g.Runes()
		screen.SetContent(x+used, y, r[0], r[1:], style)
		used += w
	}
	return used
}

// Fill paints a rectangle of cells with a style.
func Fill(screen tcell.Screen, x, y, width, height int, style tcell.Style) {
	for row := y; row < y+height; row++ {
		for col := x; col < x+width; col++ {
			screen.SetContent(col, row, ' ', nil, style)
		}
	}
}

// Cut shortens a text to at most width cells; a cut text ends with the ellipsis.
func Cut(s string, width int, ellipsis string) string {
	if Width(s) <= width {
		return s
	}
	room := width - Width(ellipsis)
	if room <= 0 {
		return head(ellipsis, width)
	}
	return head(s, room) + ellipsis
}

// CutLeft shortens a text to at most width cells keeping its end, which matters most in a path; a cut text starts
// with the ellipsis.
func CutLeft(s string, width int, ellipsis string) string {
	if Width(s) <= width {
		return s
	}
	room := width - Width(ellipsis)
	if room <= 0 {
		return head(ellipsis, width)
	}
	var clusters []string
	g := uniseg.NewGraphemes(s)
	for g.Next() {
		clusters = append(clusters, g.Str())
	}
	tail, used := "", 0
	for i := len(clusters) - 1; i >= 0; i-- {
		w := Width(clusters[i])
		if used+w > room {
			break
		}
		tail, used = clusters[i]+tail, used+w
	}
	return ellipsis + tail
}

// head is the start of a text that fits in width cells.
func head(s string, width int) string {
	var b strings.Builder
	used := 0
	g := uniseg.NewGraphemes(s)
	for g.Next() {
		if used+g.Width() > width {
			break
		}
		b.WriteString(g.Str())
		used += g.Width()
	}
	return b.String()
}

// Wrap breaks a text into lines of at most width cells, at its spaces; a word longer than a line is cut. A line
// break in the text starts a new line.
func Wrap(text string, width int) []string {
	if width <= 0 {
		return nil
	}
	var lines []string
	for _, paragraph := range strings.Split(text, "\n") {
		first := len(lines)
		line, used := "", 0
		for _, word := range strings.Fields(paragraph) {
			for Width(word) > width {
				if used > 0 {
					lines = append(lines, line)
					line, used = "", 0
				}
				start := head(word, width)
				if start == "" {
					break // a character wider than the line: nothing fits
				}
				lines = append(lines, start)
				word = word[len(start):]
			}
			if word == "" {
				continue
			}
			w := Width(word)
			if used > 0 && used+1+w > width {
				lines = append(lines, line)
				line, used = "", 0
			}
			if used > 0 {
				line += " "
				used++
			}
			line += word
			used += w
		}
		if used > 0 || len(lines) == first {
			lines = append(lines, line) // an empty paragraph keeps its blank line
		}
	}
	return lines
}
