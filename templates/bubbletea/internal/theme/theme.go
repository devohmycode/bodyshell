package theme

import (
	"image/color"

	"charm.land/lipgloss/v2"
)

// Theme is everything the interface draws with: the palette at the terminal's depth, the symbols and the styles.
// Build it with New; the app builds a new one when a setting or the terminal changes.
type Theme struct {
	Dark  bool
	Depth Depth
	Sym   Symbols

	palette Palette

	Text    lipgloss.Style // plain text
	Muted   lipgloss.Style // hints, the status bar, inactive tabs
	Accent  lipgloss.Style // the current page, links
	Success lipgloss.Style
	Warning lipgloss.Style
	Danger  lipgloss.Style
	Bold    lipgloss.Style // titles
	Key     lipgloss.Style // a key in the status bar or the help

	Border      lipgloss.Style // borders and rules
	BorderFocus lipgloss.Style // the border of the area that has the focus

	Focus        lipgloss.Style // the label of the focused control
	Selected     lipgloss.Style // the selected row of the focused list: background on accent
	SelectedBlur lipgloss.Style // the selected row of an inactive list
}

// New builds the theme of a palette (dark or light) at a colour depth, with these symbols.
func New(dark bool, depth Depth, sym Symbols) Theme {
	p := Light
	if dark {
		p = Dark
	}
	t := Theme{Dark: dark, Depth: depth, Sym: sym, palette: p}
	fg := func(name string) lipgloss.Style { return lipgloss.NewStyle().Foreground(p.Color(name, depth)) }

	t.Text = fg(Text)
	t.Muted = fg(TextMuted)
	t.Accent = fg(Accent)
	t.Success = fg(Success)
	t.Warning = fg(Warning)
	t.Danger = fg(Danger)
	t.Bold = fg(Text).Bold(true)
	t.Key = fg(Text).Bold(true)
	t.Border = fg(Border)
	t.BorderFocus = fg(Accent)
	t.Focus = fg(Accent).Bold(true)

	switch depth {
	case TrueColor, ANSI256:
		t.Selected = lipgloss.NewStyle().Foreground(p.Color(Background, depth)).Background(p.Color(Accent, depth))
		t.SelectedBlur = lipgloss.NewStyle().Foreground(p.Color(Text, depth)).Background(p.Color(Surface, depth))
	case ANSI16:
		// The terminal keeps its own background and text, so the selected row is shown in reverse video.
		t.Selected = lipgloss.NewStyle().Reverse(true)
		t.SelectedBlur = lipgloss.NewStyle().Bold(true)
	default:
		// No colour: emphasis with bold, underline and reverse video.
		t.Accent = lipgloss.NewStyle().Underline(true)
		t.Success = lipgloss.NewStyle().Bold(true)
		t.Warning = lipgloss.NewStyle().Bold(true)
		t.Danger = lipgloss.NewStyle().Bold(true)
		t.BorderFocus = lipgloss.NewStyle().Bold(true)
		t.Focus = lipgloss.NewStyle().Bold(true).Underline(true)
		t.Selected = lipgloss.NewStyle().Reverse(true)
		t.SelectedBlur = lipgloss.NewStyle().Bold(true)
	}
	return t
}

// Color is a colour of the palette at the theme's depth; nil means the terminal's own.
func (t Theme) Color(name string) color.Color { return t.palette.Color(name, t.Depth) }

// Hex is a colour of the palette as written in light.json or dark.json.
func (t Theme) Hex(name string) string { return t.palette.Tokens[name] }

// ScreenColors are the background and text colours the whole terminal takes while the app runs, or nil, nil to
// keep the terminal's own (16 colours, no colour). Bubble Tea gives the terminal its colours back on leaving.
func (t Theme) ScreenColors() (bg, fg color.Color) {
	if t.Depth < ANSI256 {
		return nil, nil
	}
	return lipgloss.Color(t.Hex(Background)), lipgloss.Color(t.Hex(Text))
}

// OnSurface is a style laid on the surface colour, for the inside of dialogs and notifications.
func (t Theme) OnSurface(s lipgloss.Style) lipgloss.Style {
	return s.Background(t.Color(Surface))
}
