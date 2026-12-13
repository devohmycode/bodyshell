package components

import (
	"testing"

	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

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
