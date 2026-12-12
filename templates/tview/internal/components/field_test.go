package components

import (
	"testing"

	"github.com/gdamore/tcell/v2"

	"bodyshell/internal/theme"
)

func TestAFieldPutsItsControlBesideOrUnderItsLabel(t *testing.T) {
	th := dark()
	choice := NewChoice(th, 3).SetOptions([]string{"System", "Dark", "Light"})
	field := NewField(th, choice, func(width int) int {
		if width >= 80 {
			return 29
		}
		return 11
	}).SetLabel("Theme")
	if field.Height(90) != 1 || field.Height(50) != 1 || field.Height(30) != 2 {
		t.Fatalf("heights: %d, %d, %d", field.Height(90), field.Height(50), field.Height(30))
	}
	newStage(t, 90, 1).draw(field).want("Theme                        (•) System   ( ) Dark   ( ) Light")
	newStage(t, 50, 1).draw(field).want("Theme      (•) System   ( ) Dark   ( ) Light")
	s := newStage(t, 36, 2).draw(field).want("Theme", "  (•) System   ( ) Dark   ( ) Light")

	// The label takes the focus style with its control, and the keys go to the control.
	s.focus(field)
	if !choice.HasFocus() || !field.HasFocus() {
		t.Fatal("the focus of a field is its control's")
	}
	s.press(field, "right").draw(field).want("Theme", "  ( ) System   (•) Dark   ( ) Light")
	if fg, _, attributes := s.style(0, 0); fg != accent || attributes&tcell.AttrBold == 0 {
		t.Error("the label of the focused setting is in the focus style")
	}

	// A text beside its label wraps in the column of the values.
	value := NewText(th, theme.RoleText, "This app: MIT (LICENSE). The libraries keep their own licences.")
	text := NewField(th, value, func(int) int { return 11 }).SetLabel("Licences")
	if text.Height(40) != 3 {
		t.Fatalf("a wrapped value: %d lines", text.Height(40))
	}
	newStage(t, 40, 3).draw(text).want(
		"Licences   This app: MIT (LICENSE). The",
		"           libraries keep their own",
		"           licences.",
	)
}
