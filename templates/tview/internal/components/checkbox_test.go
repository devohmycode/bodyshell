package components

import (
	"testing"

	"github.com/gdamore/tcell/v2"
)

func TestACheckboxIsTickedWithSpaceEnterOrAClick(t *testing.T) {
	th := dark()
	changes := 0
	box := NewCheckbox(th).SetText("Send me a weekly summary")
	box.SetChangedFunc(func(bool) { changes++ })
	if box.Width() != 28 {
		t.Fatalf("Width() = %d, want 28", box.Width())
	}
	s := newStage(t, 30, 1).draw(box).want("[ ] Send me a weekly summary")
	if fg, bg, _ := s.style(0, 0); fg != tcell.GetColor("#d5d7db") || bg != background {
		t.Errorf("a checkbox is in the text colour until it has the focus: %v on %v", fg, bg)
	}

	s.focus(box)
	s.press(box, "space").draw(box).want("[✓] Send me a weekly summary")
	if !box.IsChecked() {
		t.Fatal("Space ticks the box")
	}
	if fg, _, attributes := s.style(4, 0); fg != accent || attributes&tcell.AttrBold == 0 {
		t.Error("the focused checkbox is in the focus style, its label too")
	}
	s.press(box, "enter", "x")
	if box.IsChecked() {
		t.Fatal("Enter clears it; another key does nothing")
	}
	s.click(box, 6, 0)
	if !box.IsChecked() || changes != 3 {
		t.Fatalf("a click ticks it too: %v after %d changes", box.IsChecked(), changes)
	}

	*th = *ascii()
	s.draw(box).want("[x] Send me a weekly summary") // "[x]" would be a style tag for tview: it is escaped
	s.press(box, "space").draw(box).want("[ ] Send me a weekly summary")
	s.plainASCII()
}
