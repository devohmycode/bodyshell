package components

import "testing"

func TestTheCheckboxTicksWithSpaceAndEnter(t *testing.T) {
	var c Checkbox
	has(t, c.View(dark, "Weekly summary", false), "[ ] Weekly summary")
	if !c.HandleKey(press("space")) || !c.Checked {
		t.Fatal("Space ticks the box")
	}
	has(t, c.View(dark, "Weekly summary", true), "[✓] Weekly summary")
	has(t, c.View(ascii, "Weekly summary", true), "[x] Weekly summary")
	if !c.HandleKey(press("enter")) || c.Checked {
		t.Fatal("Enter clears it")
	}
	if c.HandleKey(press("down")) {
		t.Fatal("↓ is not the checkbox's")
	}
}
