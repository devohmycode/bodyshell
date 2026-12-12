package components

import "testing"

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
