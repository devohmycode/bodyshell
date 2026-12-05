package ui

import (
	"os"
	"path/filepath"
	"strings"

	"bodyshell/internal/components"
)

// labelWidth is the column where the values of the Appearance and About pages start: 29 cells when the page is wide,
// else just after the longest label.
func labelWidth(w int, labels ...string) int {
	if w >= 80 {
		return 29
	}
	n := 0
	for _, l := range labels {
		n = max(n, components.Width(l))
	}
	return n + 3
}

// settingRow is a label and its value on one line, or the value under the label when they do not fit side by side.
func settingRow(c *Context, label, value string, labelW, w int, focused bool) []string {
	t := c.Theme
	style := t.Text
	if focused {
		style = t.Focus
	}
	if labelW+components.Width(value) <= w {
		return []string{style.Render(label) + strings.Repeat(" ", max(1, labelW-components.Width(label))) + value}
	}
	return []string{style.Render(label), "  " + value}
}

// textRow is a label and a plain text, the text wrapped in the column of the values.
func textRow(c *Context, label, value string, labelW, w int) []string {
	t := c.Theme
	if w-labelW < 20 {
		return append([]string{t.Text.Render(label)}, components.Style(components.Indent(components.Wrap(value, w-2), 2), t.Text)...)
	}
	var out []string
	for i, l := range components.Wrap(value, w-labelW) {
		head := strings.Repeat(" ", labelW)
		if i == 0 {
			head = t.Text.Render(label) + strings.Repeat(" ", max(1, labelW-components.Width(label)))
		}
		out = append(out, head+t.Text.Render(l))
	}
	return out
}

// hint is a muted explanation under a setting, indented by two cells.
func hint(c *Context, text string, w int) []string {
	return components.Style(components.Indent(components.Wrap(text, w-2), 2), c.Theme.Muted)
}

// displayPath writes a path with ~ for the home folder.
func displayPath(path string) string {
	home, err := os.UserHomeDir()
	if err == nil && home != "" && strings.HasPrefix(path, home+string(filepath.Separator)) {
		return "~" + path[len(home):]
	}
	return path
}
