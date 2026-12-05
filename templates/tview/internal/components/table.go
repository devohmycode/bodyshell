package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Table is tview's Table in the app's look: a header that stays in place and rows with a cursor. ↑ ↓ (or k j,
// Home, End) move the cursor; a click takes a row. The cursor's row is drawn on the accent colour while the table
// has the focus, on the surface colour otherwise.
type Table struct {
	*tview.Table
	th     *theme.Theme
	header []string
	rows   [][]string
}

// NewTable makes an empty table.
func NewTable(th *theme.Theme) *Table {
	t := &Table{Table: tview.NewTable(), th: th}
	t.SetFixed(1, 0).SetSelectable(true, false).SetEvaluateAllRows(true)
	t.Select(1, 0)
	return t
}

// SetData sets the titles of the columns and the rows, one text per column; the cursor stays inside the rows.
func (t *Table) SetData(header []string, rows [][]string) *Table {
	t.header, t.rows = header, rows
	row, _ := t.GetSelection()
	t.Clear()
	t.fill()
	t.Select(max(1, min(row, len(rows))), 0)
	return t
}

// Cursor is the row under the cursor, counted from 0 under the header.
func (t *Table) Cursor() int {
	row, _ := t.GetSelection()
	return row - 1
}

// UsesUpDown tells that ↑ ↓ move in the table, rather than between the controls of the page.
func (t *Table) UsesUpDown() bool { return true }

// cell makes a cell in a style. tview reads style tags in a cell's text and falls back on the cell's colours when
// its style is the default one, so the text is escaped and the colours are set as well.
func cell(text string, style tcell.Style) *tview.TableCell {
	fg, bg, attributes := style.Decompose()
	return &tview.TableCell{
		Text: tview.Escape(" " + text + " "), Style: style, Color: fg, BackgroundColor: bg, Attributes: attributes,
	}
}

// fill writes the cells with the theme of the moment.
func (t *Table) fill() {
	th := *t.th
	for column, title := range t.header {
		c := cell(title, th.Muted.Bold(true))
		c.NotSelectable = true
		t.SetCell(0, column, c)
	}
	for row, texts := range t.rows {
		for column, text := range texts {
			t.SetCell(row+1, column, cell(text, th.Text))
		}
	}
}

// Draw gives the table the theme of the moment, then lets tview draw it.
func (t *Table) Draw(screen tcell.Screen) {
	th := *t.th
	t.SetBackgroundColor(th.Color(theme.Background))
	t.SetBordersColor(th.Color(theme.Border)) // the colour of the cells between two columns
	if t.HasFocus() {
		t.SetSelectedStyle(th.Selected)
	} else {
		t.SetSelectedStyle(th.SelectedBlur)
	}
	t.fill()
	t.Table.Draw(screen)
}
