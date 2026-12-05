package ui

import (
	"strings"
	"testing"

	"charm.land/bubbles/v2/spinner"
	"github.com/charmbracelet/x/ansi"
)

// openGallery opens the Components page with the focus on its first component.
func openGallery(t *testing.T, w, h int) (Model, *gallery) {
	t.Helper()
	m := openPage(t, start(t, w, h), "page.components")
	m = press(m, "enter")
	return m, m.pages[m.current].(*gallery)
}

func TestTheGalleryShowsTheNineComponents(t *testing.T) {
	m, g := openGallery(t, 120, 40)
	titles := []string{"Selectable list", "Table", "Text field", "Checkbox", "Tabs", "Dialog", "Progress bar", "Spinner", "Notification"}
	for i, title := range titles {
		if g.focus != i {
			t.Fatalf("Tab should be on component %d, it is on %d", i, g.focus)
		}
		contains(t, m, title)
		checkSize(t, m, 120, 40)
		m = press(m, "tab")
	}
	if m.focus != onPane {
		t.Fatal("after the last component Tab goes back to the pane")
	}
	body := strings.Join(g.View(m.c, 80).Lines, "\n")
	for _, part := range []string{"▸ Inbox", "notes.md", "Type a name", "[ ] Send me", "Overview", "[ Delete the draft ]", "40%", "[ Show a notification ]"} {
		if !strings.Contains(ansi.Strip(body), part) {
			t.Errorf("the gallery lacks %q", part)
		}
	}
}

func TestTheListAndTheTableWorkWithTheKeyboard(t *testing.T) {
	m, g := openGallery(t, 80, 24)
	m = press(m, "down", "down", "enter")
	if g.list.Chosen() != 2 {
		t.Fatalf("↓ ↓ Enter chooses the third item, got %d", g.list.Chosen())
	}
	contains(t, m, "Chosen: Sent")
	m = press(m, "tab", "down", "down")
	if g.table.Cursor() != 2 {
		t.Fatalf("the table's cursor follows ↓, got %d", g.table.Cursor())
	}
	contains(t, m, "photo.png")
}

func TestTheTextFieldKeepsTheKeysTheShellWouldTake(t *testing.T) {
	m, g := openGallery(t, 80, 24)
	m = press(m, "tab", "tab")
	if !g.Typing() {
		t.Fatal("the text field has the focus")
	}
	m = typeText(m, "q?2 Ada")
	if g.field.Value() != "q?2 Ada" {
		t.Fatalf("q, ? and digits go to the field: %q", g.field.Value())
	}
	contains(t, m, "Hello, q?2 Ada!", "Ctrl+C quit")
	lacks(t, m, "? help")
	if quits(t, m, "q") {
		t.Fatal("q does not quit while typing")
	}
	m = press(m, "esc")
	if m.focus != onPane || g.field.Focused() {
		t.Fatal("Esc leaves the field for the pane")
	}
}

func TestTheCheckboxTabsAndProgressWorkWithTheKeyboard(t *testing.T) {
	m, g := openGallery(t, 80, 24)
	m = press(m, "tab", "tab", "tab", "space")
	if !g.checkbox.Checked {
		t.Fatal("Space ticks the checkbox")
	}
	contains(t, m, "[✓] Send me a weekly summary")
	m = press(m, "tab", "right")
	if g.tabs.Active != 1 {
		t.Fatal("→ opens the next tab")
	}
	contains(t, m, "A tab holds what you like")
	m = press(m, "tab", "tab", "right")
	if g.progress.Percent < 0.49 || g.progress.Percent > 0.51 {
		t.Fatalf("→ adds a tenth to the bar, got %v", g.progress.Percent)
	}
	contains(t, m, "50%")
}

func TestTheDialogAsksBeforeDeleting(t *testing.T) {
	m, g := openGallery(t, 80, 24)
	for range gDialog {
		m = press(m, "tab")
	}
	m = press(m, "enter")
	contains(t, m, "Delete the draft?", "This cannot be undone.", "[ Cancel ]", "[ Delete ]", "Esc close")
	checkSize(t, m, 80, 24)
	if quits(t, m, "q") {
		t.Fatal("keys go to the open dialog")
	}
	m = press(m, "esc")
	lacks(t, m, "This cannot be undone.")
	contains(t, m, "The draft was kept.")
	if m.focus != onContent {
		t.Fatal("Esc closes the dialog only")
	}
	m = press(m, "enter", "right", "enter")
	contains(t, m, "The draft was deleted.")
	if g.dialog.Open() {
		t.Fatal("the dialog closed")
	}
}

func TestTheSpinnerAndTheNotificationWorkWithTheKeyboard(t *testing.T) {
	m, g := openGallery(t, 80, 24)
	for range gSpinner {
		m = press(m, "tab")
	}
	m = press(m, "enter")
	if !g.spinner.Running() {
		t.Fatal("Enter starts the spinner")
	}
	contains(t, m, "Working…")
	m = send(m, spinner.TickMsg{})
	m = press(m, "space")
	if g.spinner.Running() {
		t.Fatal("Space stops it")
	}
	m = press(m, "tab", "enter")
	contains(t, m, "This note goes away by itself.")
	checkSize(t, m, 80, 24)
}

func TestTheGalleryInFrench(t *testing.T) {
	m := launch(t, t.TempDir(), 80, 24, withEnv(map[string]string{"LANG": "fr_FR.UTF-8"}))
	m = openPage(t, m, "page.components")
	contains(t, m, "Composants", "Liste à sélection", "Boîte de réception")
}
