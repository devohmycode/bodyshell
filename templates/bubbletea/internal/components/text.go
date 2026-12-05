// Package components holds the base components of the interface. Each one keeps its own state, takes the keys
// its owner gives it and draws itself with the theme; none reads the keyboard by itself.
//
// The shell uses the frame, the dialog and the notification. The other base components (list, table, text field,
// checkbox, tabs, progress bar, spinner) come with the gallery module and its Components page.
package components

import (
	"strings"

	"charm.land/lipgloss/v2"
	"github.com/charmbracelet/x/ansi"
)

// Width is the number of cells a styled text takes.
func Width(s string) int { return ansi.StringWidth(s) }

// Pad cuts or fills a styled line to exactly w cells.
func Pad(s string, w int) string { return PadWith(s, w, lipgloss.Style{}) }

// PadWith cuts or fills a styled line to exactly w cells, the filling drawn with a style (a background).
func PadWith(s string, w int, fill lipgloss.Style) string {
	if w <= 0 {
		return ""
	}
	n := ansi.StringWidth(s)
	if n > w {
		return ansi.Truncate(s, w, "")
	}
	if n == w {
		return s
	}
	return s + fill.Render(strings.Repeat(" ", w-n))
}

// Cut shortens a plain text to w cells, ending it with the ellipsis when it is too long.
func Cut(s string, w int, ellipsis string) string {
	if w <= 0 {
		return ""
	}
	if ansi.StringWidth(s) <= w {
		return s
	}
	if ansi.StringWidth(ellipsis) >= w {
		return ansi.Truncate(s, w, "")
	}
	return ansi.Truncate(s, w, ellipsis)
}

// CutLeft shortens a plain text to w cells from the left, as for a path: "…/folder/file".
func CutLeft(s string, w int, ellipsis string) string {
	n := ansi.StringWidth(s)
	if w <= 0 || n <= w {
		return s
	}
	e := ansi.StringWidth(ellipsis)
	if e >= w {
		return ansi.TruncateLeft(s, n-w, "")
	}
	return ellipsis + ansi.TruncateLeft(s, n-w+e, "")
}

// Wrap breaks a plain text into lines of at most w cells, between words where it can.
func Wrap(s string, w int) []string {
	if w < 1 {
		w = 1
	}
	lines := strings.Split(ansi.Wrap(s, w, ""), "\n")
	for i, l := range lines {
		lines[i] = strings.TrimRight(l, " ")
	}
	return lines
}

// Indent puts n spaces before each line.
func Indent(lines []string, n int) []string {
	pad := strings.Repeat(" ", n)
	out := make([]string, len(lines))
	for i, l := range lines {
		out[i] = pad + l
	}
	return out
}

// Style draws each line with a style.
func Style(lines []string, s lipgloss.Style) []string {
	out := make([]string, len(lines))
	for i, l := range lines {
		out[i] = s.Render(l)
	}
	return out
}
