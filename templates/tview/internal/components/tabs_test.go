package components

import (
	"testing"

	"github.com/gdamore/tcell/v2"
)

func TestTabsOpenWithTheArrowsAndShowTheirText(t *testing.T) {
	th := dark()
	tabs := NewTabs(th).SetTabs(
		[]string{"Overview", "Details", "Activity"},
		[]string{"Three tabs; the arrows open the others.", "A tab holds what you like: text, a list, a form.", "Nothing happened today."},
	)
	if tabs.Height(60) != 2 || tabs.Height(30) != 3 {
		t.Fatalf("heights: %d at 60, %d at 30", tabs.Height(60), tabs.Height(30))
	}
	s := newStage(t, 60, 2).draw(tabs).want(" Overview │ Details │ Activity", " Three tabs; the arrows open the others.")
	if _, _, attributes := s.style(1, 0); attributes&tcell.AttrUnderline == 0 || attributes&tcell.AttrBold == 0 {
		t.Error("the open tab is underlined and bold")
	}
	if fg, _, attributes := s.style(12, 0); fg != muted || attributes&tcell.AttrUnderline != 0 {
		t.Error("the other tabs are muted")
	}

	s.focus(tabs)
	s.press(tabs, "right").draw(tabs).want(" Overview │ Details │ Activity", " A tab holds what you like: text, a list, a form.")
	if tabs.Active() != 1 {
		t.Fatalf("→ opens the next tab, got %d", tabs.Active())
	}
	if fg, _, attributes := s.style(12, 0); fg != accent || attributes&tcell.AttrUnderline == 0 {
		t.Error("the open tab takes the focus style with the focus")
	}
	s.press(tabs, "right", "right")
	if tabs.Active() != 0 {
		t.Fatalf("→ goes round the row, got %d", tabs.Active())
	}
	s.press(tabs, "left")
	if tabs.Active() != 2 {
		t.Fatalf("← too, got %d", tabs.Active())
	}
	s.draw(tabs).want(" Overview │ Details │ Activity", " Nothing happened today.")
	s.click(tabs, 13, 0)
	if tabs.Active() != 1 {
		t.Fatalf("a click opens the tab under it, got %d", tabs.Active())
	}

	// Other names (another language) keep the open tab.
	tabs.SetTabs([]string{"Aperçu", "Détails", "Activité"}, []string{"Un", "Deux", "Trois"})
	s.draw(tabs).want(" Aperçu │ Détails │ Activité", " Deux")

	*th = *ascii()
	tabs.SetTabs([]string{"Overview", "Details"}, []string{"One", "Two"})
	s.draw(tabs).want(" Overview | Details", " Two")
	s.plainASCII()
}
