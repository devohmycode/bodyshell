package components

import (
	"strings"
	"testing"
)

func TestTheDialogAsksAndAnswers(t *testing.T) {
	d := Dialog{Title: "Delete the draft?", Text: []string{"This cannot be undone."}, Buttons: []string{"Cancel", "Delete"}, Danger: true}
	if d.Open() {
		t.Fatal("a dialog starts closed")
	}
	d.Show(0)
	view := d.View(dark, 60, 20)
	has(t, view, "┌ Delete the draft? ", "This cannot be undone.", "[ Cancel ]", "[ Delete ]")
	widthAtMost(t, view, 60)
	if r := d.HandleKey(press("right")); r.Done || d.Focused() != 1 {
		t.Fatal("→ moves to the next button")
	}
	if r := d.HandleKey(press("tab")); r.Done || d.Focused() != 0 {
		t.Fatal("Tab goes round the buttons")
	}
	d.HandleKey(press("left"))
	if r := d.HandleKey(press("enter")); !r.Done || r.Button != 1 || d.Open() {
		t.Fatalf("Enter presses the focused button: %+v", r)
	}
	d.Show(0)
	if r := d.HandleKey(press("esc")); !r.Done || r.Button != -1 {
		t.Fatalf("Esc closes without a choice: %+v", r)
	}
}

func TestTheDialogFitsTheScreen(t *testing.T) {
	d := Dialog{Title: "Keys", Buttons: []string{"Close"}}
	for range 30 {
		d.Rows = append(d.Rows, [2]string{"Ctrl+B", "fold or unfold the navigation pane, a long text that wraps"})
	}
	d.Show(0)
	view := d.View(ascii, 40, 12)
	if n := len(strings.Split(view, "\n")); n > 12 {
		t.Errorf("%d lines, 12 at most", n)
	}
	widthAtMost(t, view, 40)
	has(t, view, "+ Keys ", "...")
}
