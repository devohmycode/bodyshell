package components

import (
	"reflect"
	"testing"

	"github.com/gdamore/tcell/v2"
)

func TestASelectOpensItsListAndChangesWithTheArrows(t *testing.T) {
	th := dark()
	var got []int
	sel := NewSelect(th).SetOptions([]string{"System", "English", "Français"}).SetCurrent(0).SetChangedFunc(func(i int) { got = append(got, i) })
	s := newStage(t, 30, 5)
	s.focus(sel)
	s.draw(sel).want("[ System               ▾ ]")
	if fg, _, attributes := s.style(2, 0); fg != accent || attributes&tcell.AttrBold == 0 {
		t.Error("the focused dropdown is in the focus style")
	}
	if sel.Width() != 26 || sel.UsesUpDown() {
		t.Error("a closed dropdown is 26 cells wide and leaves ↑ ↓ to the page")
	}

	s.press(sel, "right", "left", "left")
	if want := []int{1, 0, 2}; !reflect.DeepEqual(got, want) {
		t.Fatalf("← → change the choice, round the options: %v, want %v", got, want)
	}
	s.press(sel, "x", "down") // a letter does not open the list; ↓ is the page's
	if sel.IsOpen() {
		t.Fatal("only Enter and Space open the list")
	}

	s.press(sel, "space")
	if !sel.IsOpen() || !sel.UsesUpDown() || !sel.HasFocus() {
		t.Fatal("Space opens the list, which takes ↑ ↓")
	}
	s.draw(sel).want("[ Français             ▾ ]", "  System", "  English", "  Français")
	if fg, bg, _ := s.style(2, 3); fg != background || bg != accent {
		t.Errorf("the row under the cursor is background on accent: %v on %v", fg, bg)
	}
	if _, bg, _ := s.style(2, 1); bg != surface {
		t.Errorf("the list stands on the surface colour, got %v", bg)
	}
	s.press(sel, "up", "enter")
	if sel.IsOpen() || sel.Current() != 1 || got[len(got)-1] != 1 {
		t.Fatalf("Enter takes the option under the cursor and closes the list: %d", sel.Current())
	}
	s.press(sel, "enter", "down", "esc")
	if sel.IsOpen() || sel.Current() != 1 {
		t.Fatal("Esc closes the list and keeps the choice")
	}
	s.press(sel, "enter")
	sel.Close(s.focus)
	if sel.IsOpen() || !sel.HasFocus() {
		t.Fatal("Close closes the list and keeps the focus on the dropdown")
	}

	// New names (another language) keep the choice and call nothing.
	calls := len(got)
	sel.SetOptions([]string{"Système", "English", "Français"})
	if sel.Current() != 1 || len(got) != calls {
		t.Error("SetOptions keeps the choice without calling the function")
	}

	*th = *ascii()
	s.press(sel, "enter").draw(sel).want("[ English              v ]", "  Système")
	if _, _, attributes := s.style(2, 2); attributes&tcell.AttrReverse == 0 {
		t.Error("without colours the row under the cursor is in reverse video")
	}
}
