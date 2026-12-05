package components

import (
	"testing"

	"github.com/gdamore/tcell/v2"
)

func TestATextFieldTakesTextAndShowsItsPlaceholder(t *testing.T) {
	th := dark()
	changed := ""
	field := NewTextField(th, 20, 8)
	field.SetPlaceholder("Type a name").SetChangedFunc(func(text string) { changed = text })
	if !field.TakesText() || field.Width() != 20 {
		t.Fatal("a text field takes text and has its own width")
	}
	s := newStage(t, 24, 1).draw(field).want("Type a name")
	if fg, bg, _ := s.style(0, 0); fg != muted || bg != surface {
		t.Errorf("the placeholder is muted, on the surface colour: %v on %v", fg, bg)
	}
	if _, bg, _ := s.style(19, 0); bg != surface {
		t.Error("the field is 20 cells of the surface colour")
	}
	if _, bg, _ := s.style(20, 0); bg != background {
		t.Error("the field ends after 20 cells")
	}
	if _, _, visible := s.screen.GetCursor(); visible {
		t.Error("no cursor without the focus")
	}

	s.focus(field)
	s.press(field, "A", "d", "a", "space", "q", "?", "2").draw(field).want("Ada q?2")
	if field.GetText() != "Ada q?2" || changed != "Ada q?2" {
		t.Fatalf("letters, digits and marks are text: %q, %q", field.GetText(), changed)
	}
	if fg, _, _ := s.style(0, 0); fg != tcell.GetColor("#d5d7db") {
		t.Errorf("the text is in the text colour, got %v", fg)
	}
	if x, y, visible := s.screen.GetCursor(); !visible || x != 7 || y != 0 {
		t.Errorf("the cursor stands after the text: %d,%d %v", x, y, visible)
	}
	s.press(field, "x", "y") // no more than 8 characters
	if field.GetText() != "Ada q?2x" {
		t.Fatalf("the field takes at most 8 characters, got %q", field.GetText())
	}
	s.press(field, "backspace", "backspace", "backspace", "backspace", "backspace")
	if field.GetText() != "Ada" {
		t.Fatalf("Backspace deletes, got %q", field.GetText())
	}
	s.press(field, "home", "X", "end", "Z")
	if field.GetText() != "XAdaZ" {
		t.Fatalf("Home and End move the cursor, got %q", field.GetText())
	}
	field.PasteHandler()("!", s.focus)
	if field.GetText() != "XAdaZ!" {
		t.Fatalf("a pasted text goes in, got %q", field.GetText())
	}

	// Without colours the field shows as an underline.
	*th = *ascii()
	field.SetText("")
	s.draw(field).want("Type a name")
	if _, _, attributes := s.style(15, 0); attributes&tcell.AttrUnderline == 0 {
		t.Error("without colours the field is underlined")
	}
	s.plainASCII()
}
