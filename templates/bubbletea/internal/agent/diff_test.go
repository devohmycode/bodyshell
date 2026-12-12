package agent

import "testing"

func TestDiff(t *testing.T) {
	d := Diff{Path: "src/settings.rs", Lines: []DiffLine{
		{Kept, 12, "pub struct Settings {"}, {Removed, 13, "    pub theme: String,"},
		{Added, 13, "    pub theme: Theme,"}, {Kept, 14, "    pub language: String,"},
	}}
	want := []string{"src/settings.rs  +1 -1", "12   pub struct Settings {", "13 -     pub theme: String,",
		"13 +     pub theme: Theme,", "14       pub language: String,"}
	same(t, "unicode", DiffView(unicode, d, 60, true), want...)
	same(t, "ascii", DiffView(ascii, d, 60, true), want...)
	same(t, "without the counts", DiffView(unicode, d, 60, false)[:1], "src/settings.rs")
	if a, r := d.Counts(); a != 1 || r != 1 {
		t.Errorf("counts %d %d", a, r)
	}
	fits(t, "narrow diff", DiffView(unicode, d, 16, true), 16)
}
