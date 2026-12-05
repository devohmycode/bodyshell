package components

import (
	"reflect"
	"strings"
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

// column makes a Scroll of n one-line texts "line 1" … "line n".
func column(th *theme.Theme, n int) *Scroll {
	s := NewScroll(th)
	for i := range n {
		s.Add(NewText(th, theme.RoleText, "line "+string(rune('a'+i))))
	}
	return s
}

func TestAScrollShowsTheLinesInViewAndScrollsWithTheKeys(t *testing.T) {
	th := dark()
	scroll := column(th, 8)
	s := newStage(t, 10, 3)
	s.focus(scroll)
	s.draw(scroll).want("line a", "line b", "line c")
	if first, last := scroll.Thumb(); first != 0 || last != 1 {
		t.Errorf("the mark stands at the top, got %d to %d", first, last)
	}
	s.press(scroll, "down", "down").draw(scroll).want("line c", "line d", "line e")
	s.press(scroll, "up").draw(scroll).want("line b", "line c", "line d")
	s.press(scroll, "end").draw(scroll).want("line f", "line g", "line h")
	if first, last := scroll.Thumb(); last != 3 || first != 2 {
		t.Errorf("the mark stands at the bottom, got %d to %d", first, last)
	}
	s.press(scroll, "down").draw(scroll).want("line f", "line g", "line h") // no further than the end
	s.press(scroll, "home").draw(scroll).want("line a")
	scroll.Page(1)
	s.draw(scroll).want("line d", "line e", "line f")
	scroll.Page(-1)
	scroll.Page(-1)
	s.draw(scroll).want("line a")

	// The wheel scrolls three lines at a time, inside the column only.
	if !s.mouse(scroll, tview.MouseScrollDown, 2, 1) {
		t.Fatal("the wheel scrolls the column")
	}
	s.draw(scroll).want("line d")
	if s.mouse(scroll, tview.MouseScrollDown, 2, 9) {
		t.Error("the wheel outside the column is not its own")
	}
	if offset, total, rows := scroll.Lines(); offset != 3 || total != 8 || rows != 3 {
		t.Errorf("Lines() = %d, %d, %d", offset, total, rows)
	}

	// A content that fits has no mark and does not scroll.
	short := column(th, 2)
	s.focus(short)
	s.press(short, "down").draw(short).want("line a", "line b", "")
	if first, last := short.Thumb(); first != last {
		t.Error("no mark when everything is in view")
	}
}

func TestAScrollCutsWhatFallsOutsideItsBox(t *testing.T) {
	th := dark()
	scroll := NewScroll(th)
	card := NewCard(th).Set("Card", "one two three four five six seven eight nine ten")
	scroll.Add(NewText(th, theme.RoleText, "above")).Add(card).Add(NewText(th, theme.RoleText, "below"))
	// The box is shorter than the card: only part of it shows, and nothing is drawn outside the box.
	s := newStage(t, 16, 6)
	s.screen.Clear()
	scroll.SetRect(1, 1, 14, 3)
	scroll.ScrollTo(2)
	scroll.Draw(s.screen)
	s.screen.Show()
	s.want("", " │ one two    │", " │ three four │", " │ five six   │", "", "")
}

func TestAScrollKeepsTheFocusedControlInViewWithItsGroup(t *testing.T) {
	th := dark()
	scroll := NewScroll(th)
	var buttons []*Button
	for _, name := range []string{"one", "two", "three"} {
		b := NewButton(th, name)
		buttons = append(buttons, b)
		scroll.Group().Space().Group().Add(NewText(th, theme.RoleTitle, "Heading "+name)).Add(b).
			Add(NewText(th, theme.RoleMuted, "note "+name))
	}
	// The whole group shows when the box holds it: heading, control and note.
	s := newStage(t, 20, 4)
	s.focus(buttons[0])
	s.draw(scroll).want("", "Heading one", "[ one ]", "note one")
	s.focus(buttons[2])
	s.draw(scroll).want("", "Heading three", "[ three ]", "note three")
	s.focus(buttons[1])
	s.draw(scroll).want("Heading two", "[ two ]", "note two", "")
	if !scroll.HasFocus() {
		t.Error("a column has the focus when one of its controls has it")
	}

	// A box shorter than the group: as little as shows the control.
	s.resize(20, 2)
	scroll.ScrollTo(0)
	s.focus(buttons[2])
	s.draw(scroll).want("Heading three", "[ three ]")

	// Scrolling by hand is not undone while the focus stays where it is.
	s.resize(20, 4)
	scroll.ScrollTo(0)
	s.draw(scroll).want("", "Heading one", "[ one ]", "note one")

	// The keys go to the control that has the focus, not to the column.
	pressed := false
	buttons[2].SetSelectedFunc(func() { pressed = true })
	s.press(scroll, "enter", "down")
	if !pressed {
		t.Error("Enter reaches the focused button through the column")
	}
	s.draw(scroll)
	if offset, _, _ := scroll.Lines(); offset != 0 {
		t.Error("↓ does not scroll the column while a control has the focus")
	}

	// A click reaches the control under it.
	pressed = false
	s.click(scroll, 2, 2)
	if !buttons[0].HasFocus() || buttons[2].HasFocus() || pressed {
		t.Error("a click gives the focus to the control under it")
	}
}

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

func TestAChoiceMovesWithTheArrowsAndTheMouse(t *testing.T) {
	th := dark()
	var got []int
	choice := NewChoice(th, 3).SetOptions([]string{"System", "Dark", "Light"}).SetChangedFunc(func(i int) { got = append(got, i) })
	if choice.Width() != 33 {
		t.Fatalf("Width() = %d, want 33", choice.Width())
	}
	s := newStage(t, 40, 1).draw(choice).want("(•) System   ( ) Dark   ( ) Light")
	if fg, _, _ := s.style(13, 0); fg != muted {
		t.Error("the options not taken are muted")
	}
	s.focus(choice)
	s.press(choice, "right", "right", "right", "left", "enter", "space")
	if want := []int{1, 2, 0, 2, 0, 1}; !reflect.DeepEqual(got, want) {
		t.Fatalf("← → go round the options, Enter and Space to the next one: %v, want %v", got, want)
	}
	s.draw(choice).want("( ) System   (•) Dark   ( ) Light")
	if fg, _, _ := s.style(13, 0); fg != accent {
		t.Error("the option taken is in the focus style while the choice has the focus")
	}
	s.click(choice, 26, 0)
	if choice.Current() != 2 {
		t.Errorf("a click takes the option under it, got %d", choice.Current())
	}
	choice.SetCurrent(0) // by the app: no call
	if len(got) != 7 {
		t.Errorf("SetCurrent does not call the function, %d calls", len(got))
	}

	*th = *ascii()
	s.draw(choice).want("(*) System   ( ) Dark   ( ) Light")
	s.plainASCII()
}

func TestASelectOpensItsListAndChangesWithTheArrows(t *testing.T) {
	th := dark()
	var got []int
	sel := NewSelect(th).SetOptions([]string{"System", "English", "Français"}).SetCurrent(0).SetChangedFunc(func(i int) { got = append(got, i) })
	s := newStage(t, 30, 5)
	s.focus(sel)
	s.draw(sel).want("[ System               ▾ ]")
	if fg, _, attributes := s.style(2, 0); fg != accent || attributes&tcell.AttrBold == 0 {
		t.Error("the focused dropdown is in the focus style")
	}
	if sel.Width() != 26 || sel.UsesUpDown() {
		t.Error("a closed dropdown is 26 cells wide and leaves ↑ ↓ to the page")
	}

	s.press(sel, "right", "left", "left")
	if want := []int{1, 0, 2}; !reflect.DeepEqual(got, want) {
		t.Fatalf("← → change the choice, round the options: %v, want %v", got, want)
	}
	s.press(sel, "x", "down") // a letter does not open the list; ↓ is the page's
	if sel.IsOpen() {
		t.Fatal("only Enter and Space open the list")
	}

	s.press(sel, "space")
	if !sel.IsOpen() || !sel.UsesUpDown() || !sel.HasFocus() {
		t.Fatal("Space opens the list, which takes ↑ ↓")
	}
	s.draw(sel).want("[ Français             ▾ ]", "  System", "  English", "  Français")
	if fg, bg, _ := s.style(2, 3); fg != background || bg != accent {
		t.Errorf("the row under the cursor is background on accent: %v on %v", fg, bg)
	}
	if _, bg, _ := s.style(2, 1); bg != surface {
		t.Errorf("the list stands on the surface colour, got %v", bg)
	}
	s.press(sel, "up", "enter")
	if sel.IsOpen() || sel.Current() != 1 || got[len(got)-1] != 1 {
		t.Fatalf("Enter takes the option under the cursor and closes the list: %d", sel.Current())
	}
	s.press(sel, "enter", "down", "esc")
	if sel.IsOpen() || sel.Current() != 1 {
		t.Fatal("Esc closes the list and keeps the choice")
	}
	s.press(sel, "enter")
	sel.Close(s.focus)
	if sel.IsOpen() || !sel.HasFocus() {
		t.Fatal("Close closes the list and keeps the focus on the dropdown")
	}

	// New names (another language) keep the choice and call nothing.
	calls := len(got)
	sel.SetOptions([]string{"Système", "English", "Français"})
	if sel.Current() != 1 || len(got) != calls {
		t.Error("SetOptions keeps the choice without calling the function")
	}

	*th = *ascii()
	s.press(sel, "enter").draw(sel).want("[ English              v ]", "  Système")
	if _, _, attributes := s.style(2, 2); attributes&tcell.AttrReverse == 0 {
		t.Error("without colours the row under the cursor is in reverse video")
	}
}

func TestAButtonIsPressedWithEnterSpaceOrAClick(t *testing.T) {
	th := dark()
	pressed := 0
	button := NewButton(th, "Restore the defaults")
	button.SetSelectedFunc(func() { pressed++ })
	if button.Width() != 24 {
		t.Fatalf("Width() = %d, want 24", button.Width())
	}
	s := newStage(t, 24, 1).draw(button).want("[ Restore the defaults ]")
	if fg, bg, _ := s.style(2, 0); fg != tcell.GetColor("#d5d7db") || bg != background {
		t.Errorf("a button is in the text colour until it has the focus: %v on %v", fg, bg)
	}
	s.focus(button)
	s.draw(button)
	for _, x := range []int{0, 2, 23} {
		if fg, bg, _ := s.style(x, 0); fg != background || bg != accent {
			t.Errorf("the focused button is background on accent, cell %d is %v on %v", x, fg, bg)
		}
	}
	s.press(button, "enter", "space", "x").click(button, 3, 0)
	if pressed != 3 {
		t.Errorf("Enter, Space and a click press the button: %d", pressed)
	}

	*th = *ascii()
	s.draw(button).want("[ Restore the defaults ]")
	if _, _, attributes := s.style(0, 0); attributes&tcell.AttrReverse == 0 {
		t.Error("without colours the focused button is in reverse video")
	}
	s.plainASCII()
}

func TestADialogAsksAndItsButtonsAnswer(t *testing.T) {
	th := dark()
	answer := -2
	dialog := NewDialog(th, 56).SetTitle("Delete the draft?").SetText("The draft will be deleted. This cannot be undone.").
		SetButtons([]string{"Cancel", "Delete"}, 0, true).SetDoneFunc(func(button int) { answer = button })
	s := newStage(t, 80, 24)
	s.focus(dialog)
	if dialog.Focused() != 0 || !dialog.HasFocus() {
		t.Fatal("the focus starts on the first button")
	}
	s.draw(dialog)
	rows := s.lines()[9:15]
	want := []string{
		"┌ Delete the draft? ────────────────────────────────┐",
		"│                                                   │",
		"│ The draft will be deleted. This cannot be undone. │",
		"│                                                   │",
		"│                            [ Cancel ]  [ Delete ] │",
		"└───────────────────────────────────────────────────┘",
	}
	for i, row := range want {
		if got := strings.TrimSpace(rows[i]); got != row {
			t.Errorf("row %d of the dialog is %q, want %q", i, got, row)
		}
		if got := len([]rune(rows[i])) - len([]rune(strings.TrimLeft(rows[i], " "))); got != 13 {
			t.Errorf("the dialog stands in the middle, row %d starts at %d", i, got)
		}
	}
	x := strings.Index(rows[4], "[ Delete ]")
	x = len([]rune(rows[4][:x]))
	if fg, bg, _ := s.style(x, 13); fg != tcell.GetColor("#ee8077") || bg != surface {
		t.Errorf("the button that deletes is in the danger colour on the surface: %v on %v", fg, bg)
	}
	if fg, _, _ := s.style(13, 9); fg != accent {
		t.Error("the border of a dialog is in the accent colour")
	}

	s.press(dialog, "right")
	if dialog.Focused() != 1 {
		t.Fatal("→ moves to the next button")
	}
	s.press(dialog, "tab", "shift+tab", "l", "h", "left")
	if dialog.Focused() != 0 {
		t.Fatalf("Tab, Shift+Tab, l, h and ← go round the buttons, got %d", dialog.Focused())
	}
	s.press(dialog, "right", "enter")
	if answer != 1 {
		t.Fatalf("Enter presses the button that has the focus, got %d", answer)
	}
	s.press(dialog, "left", "space")
	if answer != 0 {
		t.Fatalf("Space presses it too, got %d", answer)
	}
	s.press(dialog, "esc")
	if answer != -1 {
		t.Fatalf("Esc closes without a choice, got %d", answer)
	}
	s.draw(dialog).click(dialog, x+2, 13)
	if answer != 1 {
		t.Fatalf("a click presses a button, got %d", answer)
	}
	if !s.mouse(dialog, tview.MouseLeftDown, 1, 1) {
		t.Error("a dialog keeps the clicks from what lies under it")
	}
}

func TestADialogShowsRowsOfKeysAndFitsASmallScreen(t *testing.T) {
	th := dark()
	help := NewDialog(th, 76).SetTitle("Keys").SetButtons([]string{"Close"}, 0, false).SetRows([][2]string{
		{"↑↓, k j", "move in a list or between settings"},
		{"Enter, Space", "open the page, press the button, tick the box"},
		{"q, Ctrl+C", "quit (q only outside a text field)"},
	})
	s := newStage(t, 60, 12)
	s.focus(help)
	s.draw(help).contains(
		"┌ Keys ", "│ ↑↓, k j       move in a list or between settings",
		"│ Enter, Space  open the page, press the button, tick", "│               the box", "[ Close ] │",
	)
	// Too short for every row: the rows are cut, the button stays.
	newStage(t, 60, 8).draw(help).contains("┌ Keys ", "│ …", "[ Close ] │").lacks("q, Ctrl+C")

	*th = *ascii()
	help.SetRows([][2]string{{"Up/Down, k j", "move in a list or between settings"}, {"q, Ctrl+C", "quit"}})
	s.draw(help).contains("+ Keys -", "| Up/Down, k j  move in a list", "| q, Ctrl+C     quit", "[ Close ] |")
	s.plainASCII()
}

func TestAToastStandsInTheCornerAndGoesAwayWhenItsTimeIsUp(t *testing.T) {
	th := dark()
	toast := NewToast(th)
	s := newStage(t, 40, 8)
	toast.Draw(s.screen, 37, 5, 30)
	s.screen.Show()
	if strings.TrimSpace(s.text()) != "" || toast.Visible() {
		t.Fatal("nothing shows before Show")
	}
	first := toast.Show("Saved.", Success)
	if !toast.Visible() || toast.Text() != "Saved." {
		t.Fatal("Show puts the message on screen")
	}
	toast.Draw(s.screen, 37, 5, 30)
	s.screen.Show()
	s.contains("┌────────┐", "│ Saved. │", "└────────┘")
	if got := s.line(5); len([]rune(got)) != 38 || !strings.HasSuffix(got, "┘") {
		t.Errorf("the bottom right corner stands on the cell asked for: %q", got)
	}
	if fg, bg, _ := s.style(28, 3); fg != tcell.GetColor("#5fc49a") || bg != surface {
		t.Errorf("the border of a success is in the success colour, on the surface: %v on %v", fg, bg)
	}

	// A long message wraps; a failure has its own colour; a new one replaces the one on screen.
	second := toast.Show("The settings could not be saved: the folder is read-only.", Failure)
	s.screen.Clear()
	toast.Draw(s.screen, 37, 6, 30)
	s.screen.Show()
	s.contains("│ The settings could not be  │", "│ saved: the folder is       │", "│ read-only.                 │").lacks("Saved.")
	if fg, _, _ := s.style(8, 2); fg != tcell.GetColor("#ee8077") {
		t.Errorf("the border of a failure is in the danger colour, got %v", fg)
	}
	toast.Expire(first)
	if !toast.Visible() {
		t.Fatal("the time of the first one does not take the second away")
	}
	toast.Expire(second)
	if toast.Visible() {
		t.Fatal("Expire takes the notification away")
	}

	*th = *ascii()
	toast.Show("Saved.", Info)
	s.screen.Clear()
	toast.Draw(s.screen, 37, 5, 30)
	s.screen.Show()
	s.contains("+--------+", "| Saved. |")
	s.plainASCII()
}
