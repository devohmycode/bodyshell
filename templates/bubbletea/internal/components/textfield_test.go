package components

import (
	"testing"

	tea "charm.land/bubbletea/v2"
)

func TestTheTextFieldTakesWhatIsTyped(t *testing.T) {
	f := NewTextField(10)
	has(t, f.View(dark, "Type a name", 30), "[ ", "Type a name", " ]")
	f.Update(press("a"))
	if f.Value() != "" {
		t.Fatal("a field without the focus takes nothing")
	}
	f.Focus()
	for _, r := range "Ada Lovelace" {
		f.Update(tea.KeyPressMsg{Code: r, Text: string(r)})
	}
	if f.Value() != "Ada Lovel" && f.Value() != "Ada Lovela" {
		t.Fatalf("the limit holds: %q", f.Value())
	}
	f.Update(press("backspace"))
	f.Update(tea.KeyPressMsg{Code: 'b', Mod: tea.ModCtrl}) // Ctrl+B belongs to the shell, not to the field
	f.Update(press("left"))
	f.Update(tea.KeyPressMsg{Code: '!', Text: "!"})
	if got := f.Value(); got != "Ada Love!l" && got != "Ada Lov!e" {
		t.Fatalf("editing keys work: %q", got)
	}
	view := f.View(dark, "Type a name", 30)
	widthAtMost(t, view, 30)
	if !f.Focused() {
		t.Fatal("still focused")
	}
	f.Blur()
	if f.Focused() {
		t.Fatal("Blur takes the focus away")
	}
}
