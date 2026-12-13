package components

import (
	"testing"

	"github.com/gdamore/tcell/v2"
)

func TestAButtonIsPressedWithEnterSpaceOrAClick(t *testing.T) {
	th := dark()
	pressed := 0
	button := NewButton(th, "Restore the defaults")
	button.SetSelectedFunc(func() { pressed++ })
	if button.Width() != 24 {
		t.Fatalf("Width() = %d, want 24", button.Width())
	}
	s := newStage(t, 24, 1).draw(button).want("[ Restore the defaults ]")
	if fg, bg, _ := s.style(2, 0); fg != tcell.GetColor("#d5d7db") || bg != background {
		t.Errorf("a button is in the text colour until it has the focus: %v on %v", fg, bg)
	}
	s.focus(button)
	s.draw(button)
	for _, x := range []int{0, 2, 23} {
		if fg, bg, _ := s.style(x, 0); fg != background || bg != accent {
			t.Errorf("the focused button is background on accent, cell %d is %v on %v", x, fg, bg)
		}
	}
	s.press(button, "enter", "space", "x").click(button, 3, 0)
	if pressed != 3 {
		t.Errorf("Enter, Space and a click press the button: %d", pressed)
	}

	*th = *ascii()
	s.draw(button).want("[ Restore the defaults ]")
	if _, _, attributes := s.style(0, 0); attributes&tcell.AttrReverse == 0 {
		t.Error("without colours the focused button is in reverse video")
	}
	s.plainASCII()
}
