package components

import "testing"

func TestTabsGoRoundWithTheArrows(t *testing.T) {
	tb := Tabs{Count: 3}
	labels := []string{"Overview", "Details", "Activity"}
	has(t, tb.View(dark, labels, true), " Overview │ Details │ Activity ")
	has(t, tb.View(ascii, labels, false), " Overview | Details | Activity ")
	tb.HandleKey(press("right"))
	if tb.Active != 1 {
		t.Fatal("→ opens the next tab")
	}
	tb.HandleKey(press("left"))
	tb.HandleKey(press("left"))
	if tb.Active != 2 {
		t.Fatalf("← goes round to the last tab, got %d", tb.Active)
	}
	if tb.HandleKey(press("enter")) {
		t.Fatal("Enter is not the tabs'")
	}
}
