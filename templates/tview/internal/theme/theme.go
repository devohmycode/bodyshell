package theme

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"
)

// Role names a style of the theme. A widget keeps the role of its text rather than a colour, and asks the theme of
// the moment for the style: changing the theme, the colour depth or the symbols then needs no other step.
type Role int

const (
	RoleText    Role = iota // plain text
	RoleMuted               // hints, the status bar, inactive tabs
	RoleAccent              // the current page, links
	RoleSuccess             // done, valid
	RoleWarning             // needs a look
	RoleDanger              // errors, deleting
	RoleTitle               // titles
	RoleKey                 // a key in the status bar or the help
	RoleFocus               // the label of the focused control
	RoleBorder              // borders and rules
)

// Theme is everything the interface draws with: the palette at the terminal's depth, the symbols and the styles.
// Build it with New; the app builds a new one when a setting changes. Every style stands on the app's background.
type Theme struct {
	Dark  bool
	Depth Depth
	Sym   Symbols

	palette Palette

	Text    tcell.Style // plain text
	Muted   tcell.Style // hints, the status bar, inactive tabs
	Accent  tcell.Style // the current page, links
	Success tcell.Style
	Warning tcell.Style
	Danger  tcell.Style
	Bold    tcell.Style // titles
	Key     tcell.Style // a key in the status bar or the help
	Mark    tcell.Style // a drawn mark in the accent colour: the progress bar, the spinner

	Border      tcell.Style // borders and rules
	BorderFocus tcell.Style // the border of the area that has the focus

	Focus        tcell.Style // the label of the focused control
	Selected     tcell.Style // the selected row of the focused list, the focused button: background on accent
	SelectedBlur tcell.Style // the selected row of an inactive list
}

// New builds the theme of a palette (dark or light) at a colour depth, with these symbols.
func New(dark bool, depth Depth, sym Symbols) Theme {
	p := Light
	if dark {
		p = Dark
	}
	t := Theme{Dark: dark, Depth: depth, Sym: sym, palette: p}
	base := tcell.StyleDefault.Background(p.Color(Background, depth))
	fg := func(name string) tcell.Style { return base.Foreground(p.Color(name, depth)) }

	t.Text = fg(Text)
	t.Muted = fg(TextMuted)
	t.Accent = fg(Accent)
	t.Success = fg(Success)
	t.Warning = fg(Warning)
	t.Danger = fg(Danger)
	t.Bold = fg(Text).Bold(true)
	t.Key = fg(Text).Bold(true)
	t.Mark = fg(Accent)
	t.Border = fg(Border)
	t.BorderFocus = fg(Accent)
	t.Focus = fg(Accent).Bold(true)

	switch depth {
	case TrueColor, ANSI256:
		t.Selected = tcell.StyleDefault.Foreground(p.Color(Background, depth)).Background(p.Color(Accent, depth))
		t.SelectedBlur = tcell.StyleDefault.Foreground(p.Color(Text, depth)).Background(p.Color(Surface, depth))
	case ANSI16:
		// The terminal keeps its own background and text, so the selected row is shown in reverse video.
		t.Selected = tcell.StyleDefault.Reverse(true)
		t.SelectedBlur = tcell.StyleDefault.Bold(true)
	default:
		// No colour: emphasis with bold, underline and reverse video.
		t.Accent = tcell.StyleDefault.Underline(true)
		t.Mark = tcell.StyleDefault.Bold(true)
		t.Success = tcell.StyleDefault.Bold(true)
		t.Warning = tcell.StyleDefault.Bold(true)
		t.Danger = tcell.StyleDefault.Bold(true)
		t.BorderFocus = tcell.StyleDefault.Bold(true)
		t.Focus = tcell.StyleDefault.Bold(true).Underline(true)
		t.Selected = tcell.StyleDefault.Reverse(true)
		t.SelectedBlur = tcell.StyleDefault.Bold(true)
	}
	return t
}

// Style is the style of a role.
func (t Theme) Style(r Role) tcell.Style {
	switch r {
	case RoleMuted:
		return t.Muted
	case RoleAccent:
		return t.Accent
	case RoleSuccess:
		return t.Success
	case RoleWarning:
		return t.Warning
	case RoleDanger:
		return t.Danger
	case RoleTitle:
		return t.Bold
	case RoleKey:
		return t.Key
	case RoleFocus:
		return t.Focus
	case RoleBorder:
		return t.Border
	}
	return t.Text
}

// Color is a colour of the palette at the theme's depth; tcell.ColorDefault means the terminal's own.
func (t Theme) Color(name string) tcell.Color { return t.palette.Color(name, t.Depth) }

// Hex is a colour of the palette as written in light.json or dark.json.
func (t Theme) Hex(name string) string { return t.palette.Tokens[name] }

// Paints tells whether the app paints its own background and text (truecolor, 256 colours) rather than keeping
// the terminal's (16 colours, no colour).
func (t Theme) Paints() bool { return t.Depth >= ANSI256 }

// OnSurface is a style laid on the surface colour, for the inside of cards, dialogs and notifications.
func (t Theme) OnSurface(s tcell.Style) tcell.Style { return s.Background(t.Color(Surface)) }

// Field is the style of the inside of a text field: text on the surface colour, underlined where the terminal
// keeps its own background, so that the field shows while it is empty.
func (t Theme) Field() tcell.Style {
	if t.Paints() {
		return t.OnSurface(t.Text)
	}
	return t.Text.Underline(true)
}

// The box-drawing characters tview starts with, kept to give them back when the symbols return to Unicode.
var tviewBorders = tview.Borders

// Install gives tview's own defaults the theme, so that a primitive made without a style follows it: the colours
// of tview.Styles and the box-drawing characters of tview.Borders. A box that holds the focus keeps single lines;
// the shell marks it with the accent colour.
func (t Theme) Install() {
	tview.Styles = tview.Theme{
		PrimitiveBackgroundColor:    t.Color(Background),
		ContrastBackgroundColor:     t.Color(Surface),
		MoreContrastBackgroundColor: t.Color(Surface),
		BorderColor:                 t.Color(Border),
		TitleColor:                  t.Color(Text),
		GraphicsColor:               t.Color(Border),
		PrimaryTextColor:            t.Color(Text),
		SecondaryTextColor:          t.Color(TextMuted),
		TertiaryTextColor:           t.Color(TextMuted),
		InverseTextColor:            t.Color(Background),
		ContrastSecondaryTextColor:  t.Color(TextMuted),
	}
	b := tviewBorders
	if t.Sym.ASCII {
		b.Horizontal, b.Vertical = t.Sym.Horizontal, t.Sym.Vertical
		b.TopLeft, b.TopRight = t.Sym.TopLeft, t.Sym.TopRight
		b.BottomLeft, b.BottomRight = t.Sym.BottomLeft, t.Sym.BottomRight
		b.LeftT, b.RightT, b.TopT, b.BottomT, b.Cross = '+', '+', '+', '+', '+'
	}
	b.HorizontalFocus, b.VerticalFocus = b.Horizontal, b.Vertical
	b.TopLeftFocus, b.TopRightFocus = b.TopLeft, b.TopRight
	b.BottomLeftFocus, b.BottomRightFocus = b.BottomLeft, b.BottomRight
	tview.Borders = b
}
