package components

import (
	"reflect"
	"testing"
)

func TestAChoiceMovesWithTheArrowsAndTheMouse(t *testing.T) {
	th := dark()
	var got []int
	choice := NewChoice(th, 3).SetOptions([]string{"System", "Dark", "Light"}).SetChangedFunc(func(i int) { got = append(got, i) })
	if choice.Width() != 33 {
		t.Fatalf("Width() = %d, want 33", choice.Width())
	}
	s := newStage(t, 40, 1).draw(choice).want("(•) System   ( ) Dark   ( ) Light")
	if fg, _, _ := s.style(13, 0); fg != muted {
		t.Error("the options not taken are muted")
	}
	s.focus(choice)
	s.press(choice, "right", "right", "right", "left", "enter", "space")
	if want := []int{1, 2, 0, 2, 0, 1}; !reflect.DeepEqual(got, want) {
		t.Fatalf("← → go round the options, Enter and Space to the next one: %v, want %v", got, want)
	}
	s.draw(choice).want("( ) System   (•) Dark   ( ) Light")
	if fg, _, _ := s.style(13, 0); fg != accent {
		t.Error("the option taken is in the focus style while the choice has the focus")
	}
	s.click(choice, 26, 0)
	if choice.Current() != 2 {
		t.Errorf("a click takes the option under it, got %d", choice.Current())
	}
	choice.SetCurrent(0) // by the app: no call
	if len(got) != 7 {
		t.Errorf("SetCurrent does not call the function, %d calls", len(got))
	}

	*th = *ascii()
	s.draw(choice).want("(*) System   ( ) Dark   ( ) Light")
	s.plainASCII()
}
