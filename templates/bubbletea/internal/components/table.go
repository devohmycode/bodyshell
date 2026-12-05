package components

import (
	"charm.land/bubbles/v2/table"
	tea "charm.land/bubbletea/v2"
	"charm.land/lipgloss/v2"

	"bodyshell/internal/theme"
)

// Column is a column of a table: its title and its width in cells.
type Column = table.Column

// Row is a row of a table, one text per column.
type Row = table.Row

// Table is a table with a cursor row, on Bubbles' table: ↑ ↓ (or k j, Home, End, PgUp, PgDn) move the cursor. Its
// titles and cells are given when it is drawn, so that they follow the language.
type Table struct {
	model table.Model
}

// NewTable makes a table showing rows rows under its header.
func NewTable(rows int) Table {
	return Table{model: table.New(table.WithHeight(rows + 1))}
}

// Cursor is the row under the cursor.
func (t *Table) Cursor() int { return t.model.Cursor() }

// SetRows gives the table its rows; the cursor stays inside them.
func (t *Table) SetRows(cols []Column, rows []Row) {
	width := 0
	for _, c := range cols {
		width += c.Width + 2 // a cell has a space on each side
	}
	t.model.SetColumns(cols)
	t.model.SetRows(rows)
	t.model.SetWidth(width)
}

// HandleKey takes a key and reports whether it was the table's.
func (t *Table) HandleKey(k tea.KeyPressMsg) bool {
	switch k.String() {
	case "up", "k", "down", "j", "home", "end", "pgup", "pgdown":
		t.model.Focus()
		t.model, _ = t.model.Update(k)
		return true
	}
	return false
}

// View draws the table with the theme; the cursor row stands out more when the table has the focus.
func (t *Table) View(th theme.Theme, focused bool) string {
	selected := th.SelectedBlur
	if focused {
		selected = th.Selected
	}
	t.model.SetStyles(table.Styles{
		Header:   lipgloss.NewStyle().Inherit(th.Muted).Bold(true).Padding(0, 1),
		Cell:     lipgloss.NewStyle().Padding(0, 1),
		Selected: selected,
	})
	return t.model.View()
}
