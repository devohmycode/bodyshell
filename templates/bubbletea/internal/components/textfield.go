package components

import (
	"charm.land/bubbles/v2/key"
	"charm.land/bubbles/v2/textinput"
	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/theme"
)

// TextField is a one-line text field, on Bubbles' textinput. While it has the focus it takes every key but Tab,
// Esc, Ctrl+B and Ctrl+C, which the shell keeps.
type TextField struct {
	model textinput.Model
}

// NewTextField makes an empty field that takes at most limit characters (0: no limit).
func NewTextField(limit int) TextField {
	m := textinput.New()
	m.Prompt = ""
	m.CharLimit = limit
	km := textinput.DefaultKeyMap()
	km.CharacterBackward = key.NewBinding(key.WithKeys("left")) // Ctrl+B folds the navigation pane
	m.KeyMap = km
	return TextField{model: m}
}

// Focus gives the field the focus.
func (f *TextField) Focus() { f.model.Focus() }

// Blur takes the focus away.
func (f *TextField) Blur() { f.model.Blur() }

// Focused tells whether the field has the focus.
func (f *TextField) Focused() bool { return f.model.Focused() }

// Value is the text typed.
func (f *TextField) Value() string { return f.model.Value() }

// SetValue replaces the text.
func (f *TextField) SetValue(s string) { f.model.SetValue(s) }

// Update takes a key (or any message) while the field has the focus.
func (f *TextField) Update(msg tea.Msg) tea.Cmd {
	if !f.model.Focused() {
		return nil
	}
	var cmd tea.Cmd
	f.model, cmd = f.model.Update(msg)
	return cmd
}

// View draws the field "[ text ]" width cells wide, with a placeholder while it is empty.
func (f *TextField) View(t theme.Theme, placeholder string, width int) string {
	s := textinput.DefaultStyles(t.Dark)
	s.Focused.Text, s.Blurred.Text = t.Text, t.Text
	s.Focused.Placeholder, s.Blurred.Placeholder = t.Muted, t.Muted
	s.Cursor.Color = t.Color(theme.Accent)
	s.Cursor.Blink = false
	f.model.SetStyles(s)
	f.model.Placeholder = placeholder
	inner := max(4, width-4)
	f.model.SetWidth(inner - 1) // the last cell holds the cursor
	edge := t.Border
	if f.model.Focused() {
		edge = t.BorderFocus
	}
	return edge.Render("[ ") + Pad(f.model.View(), inner) + edge.Render(" ]")
}
