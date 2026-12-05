package components

import (
	"strings"
	"testing"
)

func TestTheTableShowsItsRowsAndMovesItsCursor(t *testing.T) {
	tb := NewTable(2)
	tb.SetRows([]Column{{Title: "Name", Width: 10}, {Title: "Size", Width: 6}}, []Row{
		{"notes.md", "4 KB"}, {"report.pdf", "1 MB"}, {"photo.png", "860 KB"},
	})
	view := tb.View(dark, true)
	has(t, view, "Name", "Size", "notes.md", "report.pdf")
	if strings.Contains(plain(view), "photo.png") {
		t.Error("two rows show under the header")
	}
	if n := len(strings.Split(view, "\n")); n != 3 {
		t.Errorf("header and two rows, got %d lines:\n%s", n, plain(view))
	}
	for _, k := range []string{"down", "j"} {
		if !tb.HandleKey(press(k)) {
			t.Fatalf("%s is the table's", k)
		}
	}
	if tb.Cursor() != 2 {
		t.Fatalf("cursor on row 2, got %d", tb.Cursor())
	}
	has(t, tb.View(dark, false), "photo.png")
	tb.HandleKey(press("home"))
	if tb.Cursor() != 0 {
		t.Fatal("Home goes to the first row")
	}
	if tb.HandleKey(press("enter")) {
		t.Fatal("Enter is not the table's")
	}
}
