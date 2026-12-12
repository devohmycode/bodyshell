package components

import "testing"

func TestANotificationShowsThenGoesAway(t *testing.T) {
	var n Toast
	if n.View(dark, 40) != "" {
		t.Fatal("nothing before Show")
	}
	if cmd := n.Show("Saved.", Success); cmd == nil {
		t.Fatal("Show returns the command that ends the notification")
	}
	has(t, n.View(dark, 40), "Saved.")
	n.Show("Saved again.", Info)
	n.Update(ToastExpiredMsg{ID: 1})
	if !n.Visible() {
		t.Fatal("the end of an older notification leaves the new one")
	}
	n.Update(ToastExpiredMsg{ID: 2})
	if n.Visible() || n.View(dark, 40) != "" {
		t.Fatal("the notification goes away when its time is up")
	}
}
