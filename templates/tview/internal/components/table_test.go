package components

import (
	"testing"

	"github.com/gdamore/tcell/v2"
)

func tableData() ([]string, [][]string) {
	return []string{"Name", "Size", "Modified"}, [][]string{
		{"notes.md", "4 KB", "today"},
		{"report.pdf", "1.2 MB", "yesterday"},
		{"photo.png", "860 KB", "3 days ago"},
		{"[x] tags.txt", "2 KB", "5 days ago"},
	}
}

func TestATableKeepsItsHeaderAndMovesItsCursor(t *testing.T) {
	th := dark()
	header, rows := tableData()
	table := NewTable(th).SetData(header, rows)
	if table.Cursor() != 0 || !table.UsesUpDown() {
		t.Fatal("the cursor starts on the first row, and ↑ ↓ are the table's")
	}
	s := newStage(t, 44, 3).draw(table).want(
		" Name           Size     Modified",
		" notes.md       4 KB     today",
		" report.pdf     1.2 MB   yesterday",
	)
	if fg, _, attributes := s.style(1, 0); fg != muted || attributes&tcell.AttrBold == 0 {
		t.Errorf("the header is muted and bold: %v", fg)
	}
	if fg, bg, _ := s.style(1, 1); fg != tcell.GetColor("#d5d7db") || bg != surface {
		t.Errorf("the cursor's row of an inactive table is text on surface: %v on %v", fg, bg)
	}

	s.focus(table)
	s.press(table, "down", "j").draw(table)
	if table.Cursor() != 2 {
		t.Fatalf("↓ and j move the cursor, got %d", table.Cursor())
	}
	// The table scrolled under its header, which stays in place.
	s.want(" Name           Size     Modified", " report.pdf     1.2 MB   yesterday", " photo.png      860 KB   3 days ago")
	if fg, bg, _ := s.style(1, 2); fg != background || bg != accent {
		t.Errorf("the cursor's row of the focused table is background on accent: %v on %v", fg, bg)
	}
	s.press(table, "down", "down", "down").draw(table)
	if table.Cursor() != 3 {
		t.Fatalf("the cursor stops on the last row, got %d", table.Cursor())
	}
	s.contains(" [x] tags.txt") // a text that looks like a style tag is shown as it is
	s.press(table, "home", "k", "up")
	if table.Cursor() != 0 {
		t.Fatalf("Home goes to the first row, which the header is not, got %d", table.Cursor())
	}
	s.press(table, "end")
	if table.Cursor() != 3 {
		t.Fatalf("End goes to the last row, got %d", table.Cursor())
	}
	s.press(table, "home").draw(table).click(table, 3, 2)
	if table.Cursor() != 1 {
		t.Fatalf("a click takes the row under it, got %d", table.Cursor())
	}

	// Other texts (another language) keep the cursor.
	table.SetData([]string{"Nom", "Taille", "Modifié"}, rows)
	if table.Cursor() != 1 {
		t.Errorf("SetData keeps the cursor, got %d", table.Cursor())
	}
	s.draw(table).contains(" Nom ", " Modifié")

	*th = *ascii()
	table.SetData(header, rows)
	s.draw(table).want(" Name           Size     Modified", " notes.md       4 KB     today", " report.pdf     1.2 MB   yesterday")
	if _, _, attributes := s.style(1, 2); attributes&tcell.AttrReverse == 0 {
		t.Error("without colours the cursor's row is in reverse video")
	}
	if _, _, attributes := s.style(1, 1); attributes&tcell.AttrReverse != 0 {
		t.Error("the other rows are not")
	}
	s.plainASCII()
}
