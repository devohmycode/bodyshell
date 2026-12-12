package components

import (
	"reflect"
	"testing"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

func TestWrapBreaksAtSpacesAndCutsLongWords(t *testing.T) {
	cases := []struct {
		text  string
		width int
		want  []string
	}{
		{"Header, pane, status bar, three pages.", 23, []string{"Header, pane, status", "bar, three pages."}},
		{"one two", 20, []string{"one two"}},
		{"abcdefgh", 3, []string{"abc", "def", "gh"}},
		{"ab abcdef", 4, []string{"ab", "abcd", "ef"}},
		{"first\n\nthird", 10, []string{"first", "", "third"}},
		{"", 10, []string{""}},
		{"été à Noël", 5, []string{"été à", "Noël"}},
		{"anything", 0, nil},
	}
	for _, c := range cases {
		if got := Wrap(c.text, c.width); !reflect.DeepEqual(got, c.want) {
			t.Errorf("Wrap(%q, %d) = %q, want %q", c.text, c.width, got, c.want)
		}
	}
}

func TestCutKeepsTheStartOrTheEnd(t *testing.T) {
	if got := Cut("Appearance", 6, "…"); got != "Appea…" {
		t.Errorf("Cut = %q", got)
	}
	if got := Cut("Home", 6, "…"); got != "Home" {
		t.Errorf("a text that fits is left alone, got %q", got)
	}
	if got := CutLeft("~/.config/notebooks/settings.toml", 14, "..."); got != "...ttings.toml" {
		t.Errorf("CutLeft = %q", got)
	}
	if Width("été ▸ ✓") != 7 {
		t.Errorf("Width counts cells, got %d", Width("été ▸ ✓"))
	}
}

func TestPrintWritesTextAsItIsAndStopsAtTheWidth(t *testing.T) {
	s := newStage(t, 12, 1)
	style := tcell.StyleDefault.Foreground(accent).Bold(true)
	if n := Print(s.screen, 1, 0, 5, "[x] ticked", style); n != 5 {
		t.Errorf("Print took %d cells, want 5", n)
	}
	s.screen.Show()
	s.want(" [x] t") // tview.Print would have read "[x]" as a style tag
	if fg, _, attributes := s.style(1, 0); fg != accent || attributes&tcell.AttrBold == 0 {
		t.Error("the text is in the style given")
	}
}

func TestATextWrapsToItsWidthInItsRole(t *testing.T) {
	th := dark()
	text := NewText(th, theme.RoleMuted, "Light or dark colours; System follows the terminal's own background.").SetIndent(2)
	if got := text.Height(40); got != 2 {
		t.Fatalf("Height(40) = %d, want 2", got)
	}
	s := newStage(t, 40, 3).draw(text)
	s.want("  Light or dark colours; System follows", "  the terminal's own background.", "")
	if fg, bg, _ := s.style(2, 0); fg != muted || bg != background {
		t.Errorf("a muted text on the background: %v on %v", fg, bg)
	}
	if NewText(th, theme.RoleText, "").Height(40) != 0 {
		t.Error("an empty text takes no line")
	}
	if s.mouse(text, tview.MouseLeftDown, 3, 0) || text.HasFocus() {
		t.Error("a text never takes the focus")
	}

	step := NewText(th, theme.RoleText, "Add your pages next to the ones of the template.").SetPrefix("  2. ")
	newStage(t, 30, 2).draw(step).want("  2. Add your pages next to", "     the ones of the template.")

	path := NewText(th, theme.RoleText, "~/.config/notebooks/settings.toml").CutLeft()
	newStage(t, 20, 2).draw(path).want("…books/settings.toml", "")

	// The theme of the moment is read at each draw.
	*th = theme.New(false, theme.TrueColor, theme.SymbolsFor(false))
	s.draw(text)
	if fg, bg, _ := s.style(2, 0); fg != tcell.GetColor("#5b636e") || bg != tcell.GetColor("#f4f5f7") {
		t.Errorf("the text follows the theme: %v on %v", fg, bg)
	}
}

func TestATextFollowsTheFocusOfItsControl(t *testing.T) {
	th := dark()
	focused := false
	heading := NewText(th, theme.RoleTitle, "Checkbox").FocusWith(func() bool { return focused })
	s := newStage(t, 20, 1).draw(heading)
	if fg, _, _ := s.style(0, 0); fg == accent {
		t.Error("a heading is not in the accent colour before its control has the focus")
	}
	focused = true
	s.draw(heading)
	if fg, _, attributes := s.style(0, 0); fg != accent || attributes&tcell.AttrBold == 0 {
		t.Error("the heading takes the focus style with its control")
	}
}

func TestALineHasALeftAndARightSide(t *testing.T) {
	th := dark()
	line := NewLine(th).Set(
		[]Span{{" ", theme.RoleText}, {"N", theme.RoleFocus}, {" Notebooks", theme.RoleTitle}},
		[]Span{{"dark · English ", theme.RoleMuted}},
	)
	s := newStage(t, 40, 1).draw(line)
	if got := s.lines()[0]; got != " N Notebooks             dark · English " {
		t.Errorf("line: %q", got)
	}
	if fg, _, _ := s.style(1, 0); fg != accent {
		t.Error("each piece has its own role")
	}
	if fg, _, _ := s.style(30, 0); fg != muted {
		t.Error("the right side is muted")
	}
	newStage(t, 20, 1).draw(line).want(" N Notebooks") // the right side is left out when both do not fit
}

func TestARuleFollowsTheSymbols(t *testing.T) {
	newStage(t, 6, 1).draw(NewRule(dark())).want("──────")
	newStage(t, 6, 1).draw(NewRule(ascii())).want("------")
}

func TestAFrameDrawsItsTitleInItsBorder(t *testing.T) {
	th := dark()
	box := tview.NewBox()
	focused := false
	frame := Frame{Title: "Pages", Lead: true, Header: theme.RoleMuted, PadTop: 1, Focused: func() bool { return focused }}
	frame.Attach(box, th)
	s := newStage(t, 20, 4).draw(box)
	s.want("┌─ Pages ──────────┐", "│                  │", "│                  │", "└──────────────────┘")
	if x, y, w, h := box.GetInnerRect(); x != 1 || y != 2 || w != 18 || h != 1 {
		t.Errorf("the inside is %d,%d %d×%d, want 1,2 18×1", x, y, w, h)
	}
	if fg, _, _ := s.style(0, 0); fg != tcell.GetColor("#3b4049") {
		t.Errorf("the border is in the border colour, got %v", fg)
	}
	focused = true
	s.draw(box)
	if fg, _, _ := s.style(0, 0); fg != accent {
		t.Error("the border of the area that has the focus is in the accent colour")
	}

	// Without the lead, as cards and dialogs are; a title too long is cut.
	frame.Lead, frame.Title = false, "A very long title for such a box"
	s.draw(box).want("┌ A very long tit… ┐")

	// A mark on the right border says where a scrolled content stands.
	frame.Thumb = func() (int, int) { return 0, 1 }
	s.draw(box)
	if got := []rune(s.lines()[2])[19]; got != '┃' {
		t.Errorf("the mark stands on the first row of the inside, got %q", got)
	}

	*th = *ascii()
	frame.Title, frame.Lead = "Pages", true
	s.draw(box).want("+- Pages ----------+", "|                  |", "|                  #", "+------------------+")
	s.plainASCII()
}

func TestCardsStandSideBySideEachAsTallAsItsText(t *testing.T) {
	th := dark()
	cards := NewCards(th, 2)
	cards.Card(0).Set("App shell", "Header, pane, status bar, three pages.")
	cards.Card(1).Set("Adjustable theme", "Light or dark, colour fallbacks, English and French.")
	if got := cards.Height(56); got != 5 {
		t.Fatalf("Height(56) = %d, want 5", got)
	}
	s := newStage(t, 56, 5).draw(cards)
	s.want(
		"┌ App shell ──────────────┐ ┌ Adjustable theme ───────┐",
		"│ Header, pane, status    │ │ Light or dark, colour   │",
		"│ bar, three pages.       │ │ fallbacks, English and  │",
		"└─────────────────────────┘ │ French.                 │",
		"                            └─────────────────────────┘",
	)
	if _, bg, _ := s.style(2, 1); bg != surface {
		t.Errorf("a card stands on the surface colour, got %v", bg)
	}
	// Too narrow for two: one under the other, a blank line between them.
	if got := cards.Height(40); got != 4+1+5 {
		t.Errorf("Height(40) = %d, want 10", got)
	}
	newStage(t, 40, 10).draw(cards).contains("┌ App shell ──────────────┐", "┌ Adjustable theme ───────┐")
}
