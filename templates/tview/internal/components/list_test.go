package components

import (
	"testing"

	"github.com/gdamore/tcell/v2"
)

func TestAListMovesItsCursorAndChoosesAnItem(t *testing.T) {
	th := dark()
	chosen := -1
	list := NewList(th).SetItems([]string{"Inbox", "Drafts", "Sent"}).SetChosenFunc(func(i int) { chosen = i })
	if list.Chosen() != -1 || !list.UsesUpDown() {
		t.Fatal("nothing is chosen at first, and ↑ ↓ are the list's")
	}
	s := newStage(t, 24, 3).draw(list).want(" ▸ Inbox", "   Drafts", "   Sent")
	if fg, bg, _ := s.style(3, 0); fg != tcell.GetColor("#d5d7db") || bg != surface {
		t.Errorf("the cursor's row of an inactive list is text on surface: %v on %v", fg, bg)
	}
	if _, bg, _ := s.style(23, 0); bg != surface {
		t.Error("the cursor's row is drawn across the whole list")
	}

	s.focus(list)
	s.press(list, "down").draw(list).want("   Inbox", " ▸ Drafts", "   Sent")
	if fg, bg, _ := s.style(3, 1); fg != background || bg != accent {
		t.Errorf("the cursor's row of the focused list is background on accent: %v on %v", fg, bg)
	}
	s.press(list, "down", "down", "enter") // the cursor stops on the last item
	if chosen != 2 || list.Chosen() != 2 {
		t.Fatalf("Enter chooses the item under the cursor, got %d", chosen)
	}
	s.press(list, "home", "space")
	if chosen != 0 {
		t.Fatalf("Home goes to the first item and Space chooses it, got %d", chosen)
	}
	s.press(list, "up", "end", "left", "right", "tab")
	if list.GetCurrentItem() != 2 {
		t.Fatalf("End goes to the last item; ← → and Tab move nothing, got %d", list.GetCurrentItem())
	}
	s.draw(list).click(list, 4, 1)
	if chosen != 1 || list.GetCurrentItem() != 1 {
		t.Fatalf("a click chooses the item under it, got %d", chosen)
	}

	// Other names (another language) keep the cursor.
	list.SetItems([]string{"Boîte de réception", "Brouillons", "Envoyés"})
	s.draw(list).want("   Boîte de réception", " ▸ Brouillons", "   Envoyés")

	list.SetItems([]string{"Inbox", "Drafts", "Sent"})
	*th = *ascii()
	s.draw(list).want("   Inbox", " > Drafts", "   Sent")
	if _, _, attributes := s.style(3, 1); attributes&tcell.AttrReverse == 0 {
		t.Error("without colours the cursor's row is in reverse video")
	}
	s.plainASCII()
}
