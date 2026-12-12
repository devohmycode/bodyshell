package components

import (
	"strings"
	"testing"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"
)

func TestADialogAsksAndItsButtonsAnswer(t *testing.T) {
	th := dark()
	answer := -2
	dialog := NewDialog(th, 56).SetTitle("Delete the draft?").SetText("The draft will be deleted. This cannot be undone.").
		SetButtons([]string{"Cancel", "Delete"}, 0, true).SetDoneFunc(func(button int) { answer = button })
	s := newStage(t, 80, 24)
	s.focus(dialog)
	if dialog.Focused() != 0 || !dialog.HasFocus() {
		t.Fatal("the focus starts on the first button")
	}
	s.draw(dialog)
	rows := s.lines()[9:15]
	want := []string{
		"┌ Delete the draft? ────────────────────────────────┐",
		"│                                                   │",
		"│ The draft will be deleted. This cannot be undone. │",
		"│                                                   │",
		"│                            [ Cancel ]  [ Delete ] │",
		"└───────────────────────────────────────────────────┘",
	}
	for i, row := range want {
		if got := strings.TrimSpace(rows[i]); got != row {
			t.Errorf("row %d of the dialog is %q, want %q", i, got, row)
		}
		if got := len([]rune(rows[i])) - len([]rune(strings.TrimLeft(rows[i], " "))); got != 13 {
			t.Errorf("the dialog stands in the middle, row %d starts at %d", i, got)
		}
	}
	x := strings.Index(rows[4], "[ Delete ]")
	x = len([]rune(rows[4][:x]))
	if fg, bg, _ := s.style(x, 13); fg != tcell.GetColor("#ee8077") || bg != surface {
		t.Errorf("the button that deletes is in the danger colour on the surface: %v on %v", fg, bg)
	}
	if fg, _, _ := s.style(13, 9); fg != accent {
		t.Error("the border of a dialog is in the accent colour")
	}

	s.press(dialog, "right")
	if dialog.Focused() != 1 {
		t.Fatal("→ moves to the next button")
	}
	s.press(dialog, "tab", "shift+tab", "l", "h", "left")
	if dialog.Focused() != 0 {
		t.Fatalf("Tab, Shift+Tab, l, h and ← go round the buttons, got %d", dialog.Focused())
	}
	s.press(dialog, "right", "enter")
	if answer != 1 {
		t.Fatalf("Enter presses the button that has the focus, got %d", answer)
	}
	s.press(dialog, "left", "space")
	if answer != 0 {
		t.Fatalf("Space presses it too, got %d", answer)
	}
	s.press(dialog, "esc")
	if answer != -1 {
		t.Fatalf("Esc closes without a choice, got %d", answer)
	}
	s.draw(dialog).click(dialog, x+2, 13)
	if answer != 1 {
		t.Fatalf("a click presses a button, got %d", answer)
	}
	if !s.mouse(dialog, tview.MouseLeftDown, 1, 1) {
		t.Error("a dialog keeps the clicks from what lies under it")
	}
}

func TestADialogShowsRowsOfKeysAndFitsASmallScreen(t *testing.T) {
	th := dark()
	help := NewDialog(th, 76).SetTitle("Keys").SetButtons([]string{"Close"}, 0, false).SetRows([][2]string{
		{"↑↓, k j", "move in a list or between settings"},
		{"Enter, Space", "open the page, press the button, tick the box"},
		{"q, Ctrl+C", "quit (q only outside a text field)"},
	})
	s := newStage(t, 60, 12)
	s.focus(help)
	s.draw(help).contains(
		"┌ Keys ", "│ ↑↓, k j       move in a list or between settings",
		"│ Enter, Space  open the page, press the button, tick", "│               the box", "[ Close ] │",
	)
	// Too short for every row: the rows are cut, the button stays.
	newStage(t, 60, 8).draw(help).contains("┌ Keys ", "│ …", "[ Close ] │").lacks("q, Ctrl+C")

	*th = *ascii()
	help.SetRows([][2]string{{"Up/Down, k j", "move in a list or between settings"}, {"q, Ctrl+C", "quit"}})
	s.draw(help).contains("+ Keys -", "| Up/Down, k j  move in a list", "| q, Ctrl+C     quit", "[ Close ] |")
	s.plainASCII()
}
