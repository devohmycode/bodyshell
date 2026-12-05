package agent

import (
	"strings"

	"charm.land/bubbles/v2/key"
	"charm.land/bubbles/v2/textarea"
	tea "charm.land/bubbletea/v2"
	"charm.land/lipgloss/v2"

	"bodyshell/internal/components"
	"bodyshell/internal/theme"
)

// The composer grows from one line to this many, then scrolls.
const composerLines = 5

// Composer is the field where a message is written, on Bubbles' textarea: its prompt mark ">" and a placeholder,
// one line that grows to five. Ctrl+J, or Alt+Enter where the terminal reports it, adds a line; the page sends the
// message on Enter. Ctrl+B and PgUp, PgDn are left to the shell and the conversation.
type Composer struct {
	model textarea.Model
}

// NewComposer makes an empty composer.
func NewComposer() Composer {
	m := textarea.New()
	m.ShowLineNumbers = false
	m.DynamicHeight = true
	m.MinHeight = 1
	m.MaxHeight = composerLines
	m.MaxContentHeight = 1000 // a longer message scrolls inside the five lines
	m.EndOfBufferCharacter = ' '
	m.SetPromptFunc(2, func(info textarea.PromptInfo) string {
		if info.LineNumber == 0 {
			return "> "
		}
		return "  "
	})
	km := textarea.DefaultKeyMap()
	km.InsertNewline = key.NewBinding(key.WithKeys("ctrl+j", "alt+enter", "shift+enter"))
	km.CharacterBackward = key.NewBinding(key.WithKeys("left"))
	km.PageUp, km.PageDown = key.NewBinding(), key.NewBinding()
	m.KeyMap = km
	s := textarea.DefaultStyles(true)
	s.Cursor.Blink = false // a steady cursor: no timer runs for it
	m.SetStyles(s)
	return Composer{model: m}
}

// Focus gives the composer the focus: it shows its cursor and takes keys.
func (c *Composer) Focus() { c.model.Focus() }

// Blur takes the focus away.
func (c *Composer) Blur() { c.model.Blur() }

// Focused tells whether the composer has the focus.
func (c *Composer) Focused() bool { return c.model.Focused() }

// Value is the text written.
func (c *Composer) Value() string { return c.model.Value() }

// SetValue replaces the text, the cursor at its end.
func (c *Composer) SetValue(s string) { c.model.SetValue(s) }

// Reset empties the composer.
func (c *Composer) Reset() { c.model.Reset() }

// Update takes a key, or a pasted text, while the composer has the focus.
func (c *Composer) Update(msg tea.Msg) tea.Cmd {
	if !c.model.Focused() {
		return nil
	}
	var cmd tea.Cmd
	c.model, cmd = c.model.Update(msg)
	return cmd
}

// View draws the composer width cells wide: "> " and the text, or the placeholder while it is empty.
func (c *Composer) View(l Look, width int, placeholder string) []string {
	t := l.Theme
	plain := lipgloss.NewStyle()
	state := textarea.StyleState{
		Base: plain, Text: t.Text, CursorLine: plain, EndOfBuffer: t.Muted, LineNumber: t.Muted,
		CursorLineNumber: t.Muted, Placeholder: t.Muted, Prompt: t.Accent,
	}
	s := textarea.DefaultStyles(t.Dark)
	s.Focused, s.Blurred = state, state
	s.Cursor.Color, s.Cursor.Blink = t.Color(theme.Accent), false
	c.model.SetStyles(s)
	c.model.Placeholder = placeholder
	c.model.SetWidth(width)
	lines := strings.Split(c.model.View(), "\n")
	for i := range lines {
		lines[i] = components.Pad(lines[i], width)
	}
	return lines
}
