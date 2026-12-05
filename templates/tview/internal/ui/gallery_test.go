package ui

import (
	"testing"

	"github.com/gdamore/tcell/v2"

	"bodyshell/internal/theme"
)

// openGallery opens the Components page with the focus on its first component.
func openGallery(t *testing.T, w, h int) (*app, *gallery) {
	t.Helper()
	a := start(t, w, h).openPage("page.components")
	a.press("enter")
	return a, get(a, a.shell.page).(*gallery)
}

func TestTheGalleryShowsTheNineComponents(t *testing.T) {
	a, g := openGallery(t, 120, 60)
	a.checkShell(120, 60)
	a.contains(
		"Selectable list", "Table", "Text field", "Checkbox", "Tabs", "Dialog", "Progress bar", "Spinner", "Notification",
		"▸ Inbox", "notes.md", "Type a name", "[ ] Send me a weekly summary", " Overview │ Details │ Activity ",
		"[ Delete the draft ]", " 40%", "Stopped. Enter starts it.", "[ Show a notification ]",
	)
	controls := g.Controls()
	if len(controls) != 9 {
		t.Fatalf("%d components, want 9", len(controls))
	}
	for i, control := range controls {
		if !get(a, control.HasFocus) {
			t.Fatalf("Tab should be on component %d", i+1)
		}
		// The heading of the component that has the focus takes the accent colour.
		x, y := a.find(get(a, g.headings[i].GetText))
		if fg, _, _ := a.style(x, y).Decompose(); fg != tcell.GetColor("#79b4cf") {
			t.Errorf("the heading of component %d does not follow the focus", i+1)
		}
		a.press("tab")
	}
	if !a.onPane() {
		t.Fatal("after the last component Tab goes back to the pane")
	}
}

func TestTheGalleryScrollsToTheComponentThatTakesTheFocus(t *testing.T) {
	a, g := openGallery(t, 80, 24)
	a.lacks("[ Show a notification ]")
	for range len(g.Controls()) - 1 {
		a.press("tab")
		a.checkShell(80, 24)
	}
	a.contains("Notification", "[ Show a notification ]", "Enter press")
	a.press("shift+tab", "shift+tab", "shift+tab", "shift+tab", "shift+tab", "shift+tab", "shift+tab", "shift+tab")
	a.contains("Selectable list", "▸ Inbox")
}

func TestTheListAndTheTableWorkWithTheKeyboard(t *testing.T) {
	a, g := openGallery(t, 80, 24)
	a.contains("↑↓ move  Enter choose")
	a.press("down", "j", "enter")
	if get(a, g.list.Chosen) != 2 {
		t.Fatalf("↓ j Enter chooses the third item, got %d", get(a, g.list.Chosen))
	}
	a.contains("Chosen: Sent", "▸ Sent")
	a.press("up", "up", "up", "space")
	a.contains("Chosen: Inbox")
	if !get(a, g.list.HasFocus) {
		t.Fatal("↑ stays in the list at its first item")
	}
	a.press("tab", "down", "j")
	if get(a, g.table.Cursor) != 2 {
		t.Fatalf("the table's cursor follows ↓ and j, got %d", get(a, g.table.Cursor))
	}
	a.press("down", "down", "down", "down")
	if get(a, g.table.Cursor) != 5 {
		t.Fatalf("the cursor stops on the last row, got %d", get(a, g.table.Cursor))
	}
	a.contains("README.md", "Name", "Modified") // the table scrolled under its header
	a.lacks("notes.md")
}

func TestTheTextFieldKeepsTheKeysTheShellWouldTake(t *testing.T) {
	a, g := openGallery(t, 80, 24)
	a.press("tab", "tab")
	if !get(a, a.shell.typing) {
		t.Fatal("the text field has the focus")
	}
	a.typeText("q?2 jk Ada")
	if got := get(a, g.field.GetText); got != "q?2 jk Ada" {
		t.Fatalf("q, ?, digits and letters go to the field: %q", got)
	}
	a.contains("Hello, q?2 jk Ada!", "Ctrl+C quit", "Letters type")
	a.lacks("? help")
	if a.hasEnded() {
		t.Fatal("q does not quit while typing")
	}
	if _, _, visible := a.screen.GetCursor(); !visible {
		t.Error("the field shows its cursor")
	}
	a.press("backspace", "backspace", "backspace", "backspace")
	a.contains("Hello, q?2 jk!")
	a.press("esc")
	if !a.onPane() || get(a, g.field.HasFocus) {
		t.Fatal("Esc leaves the field for the pane")
	}
	if _, _, visible := a.screen.GetCursor(); visible {
		t.Error("the cursor goes with the focus")
	}
}

func TestTheCheckboxTabsAndProgressWorkWithTheKeyboard(t *testing.T) {
	a, g := openGallery(t, 80, 24)
	a.press("tab", "tab", "tab", "space")
	if !get(a, g.checkbox.IsChecked) {
		t.Fatal("Space ticks the checkbox")
	}
	a.contains("[✓] Send me a weekly summary", "Space tick")
	a.press("enter")
	a.contains("[ ] Send me a weekly summary")

	a.press("down", "right") // ↓ goes to the next component from one that has no use for it
	if get(a, g.tabs.Active) != 1 {
		t.Fatal("→ opens the next tab")
	}
	a.contains("A tab holds what you like")
	a.press("left", "left")
	a.contains("Nothing happened today.")

	a.press("tab", "tab", "right")
	if p := get(a, g.progress.Percent); p < 0.49 || p > 0.51 {
		t.Fatalf("→ adds a tenth to the bar, got %v", p)
	}
	a.contains(" 50%")
	a.press("left", "left")
	a.contains(" 30%")
}

func TestTheProgressBarRunsToTheEnd(t *testing.T) {
	a, g := openGallery(t, 80, 24)
	a.press("tab", "tab", "tab", "tab", "tab", "tab", "enter")
	if !get(a, g.progress.Running) {
		t.Fatal("Enter runs the bar")
	}
	a.tick()
	a.contains(" 45%")
	for range 11 {
		a.tick()
	}
	a.contains("100%")
	if get(a, g.progress.Running) || a.ticking() != 0 {
		t.Fatal("the bar stops at the end, and its timer with it")
	}
	a.press("space")
	a.tick()
	a.contains("  5%") // Enter at the end starts again from 0
	a.press("right")
	if get(a, g.progress.Running) {
		t.Fatal("changing the bar by hand stops it")
	}
}

func TestTheDialogAsksBeforeDeleting(t *testing.T) {
	a, g := openGallery(t, 80, 24)
	a.press("tab", "tab", "tab", "tab", "tab")
	if !get(a, g.ask.HasFocus) {
		t.Fatal("the button that opens the dialog has the focus")
	}
	a.press("enter")
	a.contains("┌ Delete the draft? ", "This cannot be undone.", "[ Cancel ]", "[ Delete ]", "Esc close", "Enter confirm")
	a.checkShell(80, 24)
	gallery := get(a, func() int { return a.shell.current })
	a.press("q", "1")
	if a.hasEnded() || get(a, func() int { return a.shell.current }) != gallery {
		t.Fatal("keys go to the open dialog")
	}
	a.press("esc")
	a.lacks("This cannot be undone.")
	a.contains("The draft was kept.")
	if !get(a, g.ask.HasFocus) {
		t.Fatal("Esc closes the dialog only, and the focus comes back")
	}
	a.press("space", "right", "enter")
	a.contains("The draft was deleted.")
	a.lacks("This cannot be undone.")

	// Tab moves between the buttons too, round the row; the first button is the safe one.
	a.press("enter", "tab", "tab", "enter")
	a.contains("The draft was kept.")
	a.press("enter")
	x, y := a.find("[ Delete ]")
	a.click(x+2, y)
	a.contains("The draft was deleted.")
}

func TestTheSpinnerAndTheNotificationWorkWithTheKeyboard(t *testing.T) {
	a, g := openGallery(t, 80, 24)
	for range 7 {
		a.press("tab")
	}
	a.press("enter")
	if !get(a, g.spinner.Running) {
		t.Fatal("Enter starts the spinner")
	}
	a.contains("⣾ Working…", "Enter start or stop")
	a.tick()
	a.contains("⣽ Working…")
	a.tick().tick()
	a.contains("⢿ Working…")
	a.press("space")
	if get(a, g.spinner.Running) || a.ticking() != 0 {
		t.Fatal("Space stops it, and its timer with it")
	}
	a.contains("Stopped. Enter starts it.")
	a.press("tab", "enter")
	a.contains("This note goes away by itself.")
	a.checkShell(80, 24)
	a.expire()
	a.lacks("This note goes away by itself.")
}

func TestTheSpinnerTurnsOnTheClock(t *testing.T) {
	a, g := openGallery(t, 80, 24)
	a.do(func() { a.shell.tick = a.shell.ticker }) // the real timer
	for range 7 {
		a.press("tab")
	}
	a.press("enter")
	a.waitFor("the spinner to turn", func() bool { return g.spinner.Frame() >= 2 })
	a.press("enter")
	if get(a, g.spinner.Running) {
		t.Fatal("Enter stops it")
	}
}

func TestTheGalleryInFrench(t *testing.T) {
	a := launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"LANG": "fr_FR.UTF-8"})).openPage("page.components")
	a.contains("Composants", "Liste à sélection", "Boîte de réception")
}

func TestTheGalleryWithASCIISymbolsAndWithoutColour(t *testing.T) {
	a := launch(t, t.TempDir(), 120, 60, withEnv(map[string]string{"NO_COLOR": "1", theme.EnvASCII: "1"}))
	a.openPage("page.components").press("enter", "tab", "tab", "tab", "space")
	a.contains("> Inbox", "[x] Send me a weekly summary", " Overview | Details | Activity ", "##############---------------------  40%")
	for _, line := range a.lines() {
		for _, r := range line {
			if r > 127 {
				t.Fatalf("%q is not ASCII: %s", r, line)
			}
		}
	}
	if found := colours(a); len(found) > 0 {
		t.Fatalf("the gallery draws colours under NO_COLOR: %v", found)
	}
	for range 4 {
		a.press("tab")
	}
	a.press("enter").tick()
	a.contains("/ Working...")
}
