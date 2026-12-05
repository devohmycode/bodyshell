package components

import (
	"strings"
	"testing"
)

func TestTheFrameDrawsItsTitleAndSides(t *testing.T) {
	f := Frame{Title: "Pages", Lead: true, Border: dark.Border, Header: dark.Muted}
	lines := f.Render(dark.Sym, []string{" ▸ Home"}, 20, 4)
	want := []string{"┌─ Pages ──────────┐", "│ ▸ Home           │", "│                  │", "└──────────────────┘"}
	for i, w := range want {
		if got := plain(lines[i]); got != w {
			t.Errorf("line %d: %q, want %q", i, got, w)
		}
	}
	lines = Frame{Title: "App shell"}.Render(ascii.Sym, nil, 16, 0)
	if got := plain(lines[0]); got != "+ App shell ---+" {
		t.Errorf("ASCII frame: %q", got)
	}
}

func TestTextHelpersCountCells(t *testing.T) {
	if got := Pad("abc", 5); got != "abc  " {
		t.Errorf("Pad: %q", got)
	}
	if got := Pad("abcdef", 3); got != "abc" {
		t.Errorf("Pad cuts: %q", got)
	}
	if got := Cut("Appearance", 6, "…"); got != "Appea…" {
		t.Errorf("Cut: %q", got)
	}
	if got := CutLeft("/home/me/.config/app/settings.toml", 16, "…"); got != "…/settings.toml" && Width(got) != 16 {
		t.Errorf("CutLeft: %q", got)
	}
	for _, l := range Wrap("A terminal starting point: a header, a navigation pane", 20) {
		if Width(l) > 20 {
			t.Errorf("Wrap: %q is too long", l)
		}
	}
}

func TestTheDialogAsksAndAnswers(t *testing.T) {
	d := Dialog{Title: "Delete the draft?", Text: []string{"This cannot be undone."}, Buttons: []string{"Cancel", "Delete"}, Danger: true}
	if d.Open() {
		t.Fatal("a dialog starts closed")
	}
	d.Show(0)
	view := d.View(dark, 60, 20)
	has(t, view, "┌ Delete the draft? ", "This cannot be undone.", "[ Cancel ]", "[ Delete ]")
	widthAtMost(t, view, 60)
	if r := d.HandleKey(press("right")); r.Done || d.Focused() != 1 {
		t.Fatal("→ moves to the next button")
	}
	if r := d.HandleKey(press("tab")); r.Done || d.Focused() != 0 {
		t.Fatal("Tab goes round the buttons")
	}
	d.HandleKey(press("left"))
	if r := d.HandleKey(press("enter")); !r.Done || r.Button != 1 || d.Open() {
		t.Fatalf("Enter presses the focused button: %+v", r)
	}
	d.Show(0)
	if r := d.HandleKey(press("esc")); !r.Done || r.Button != -1 {
		t.Fatalf("Esc closes without a choice: %+v", r)
	}
}

func TestTheDialogFitsTheScreen(t *testing.T) {
	d := Dialog{Title: "Keys", Buttons: []string{"Close"}}
	for range 30 {
		d.Rows = append(d.Rows, [2]string{"Ctrl+B", "fold or unfold the navigation pane, a long text that wraps"})
	}
	d.Show(0)
	view := d.View(ascii, 40, 12)
	if n := len(strings.Split(view, "\n")); n > 12 {
		t.Errorf("%d lines, 12 at most", n)
	}
	widthAtMost(t, view, 40)
	has(t, view, "+ Keys ", "...")
}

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
