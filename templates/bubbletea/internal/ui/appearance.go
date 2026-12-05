package ui

import (
	"slices"
	"strings"

	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/settings"
	"bodyshell/internal/theme"
)

// The controls of the Appearance page, in the order of the focus.
const (
	rowTheme = iota
	rowLanguage
	rowSymbols
	rowRestore
	appearanceRows
)

// The choices of each setting: its value in settings.toml and the key of its name.
var (
	themeChoices = [][2]string{
		{"system", i18n.Key("option.system")}, {"dark", i18n.Key("option.dark")}, {"light", i18n.Key("option.light")},
	}
	languageChoices = [][2]string{
		{"system", i18n.Key("option.system")}, {"en", i18n.Key("language.en")}, {"fr", i18n.Key("language.fr")},
	}
	symbolChoices = [][2]string{
		{"unicode", i18n.Key("option.unicode")}, {"ascii", i18n.Key("option.ascii")},
	}
)

// appearance is the Appearance page: theme, language, symbols, colour depth, the settings file and "Restore the
// defaults". Every change applies at once and is written to settings.toml.
type appearance struct {
	focus      int // the focused control, -1 when the page does not have the focus
	dropOpen   bool
	dropCursor int
}

func newAppearance() *appearance { return &appearance{focus: -1} }

func (*appearance) Title() string                     { return i18n.Key("page.appearance") }
func (*appearance) Init(*Context) tea.Cmd             { return nil }
func (*appearance) Update(*Context, tea.Msg) tea.Cmd  { return nil }
func (*appearance) Typing() bool                      { return false }
func (*appearance) Overlay(*Context, int, int) string { return "" }
func (p *appearance) Enter(dir int)                   { enterIndex(&p.focus, appearanceRows, dir) }
func (p *appearance) Leave()                          { p.focus, p.dropOpen = -1, false }

func (p *appearance) Move(dir int) bool {
	p.dropOpen = false
	return focusIndex(&p.focus, appearanceRows, dir)
}

// next is the value after (dir 1) or before (dir -1) the current one, round the list.
func next(choices [][2]string, current string, dir int) string {
	i := slices.IndexFunc(choices, func(c [2]string) bool { return c[0] == current })
	return choices[(max(i, 0)+dir+len(choices))%len(choices)][0]
}

func (p *appearance) Key(c *Context, k tea.KeyPressMsg) (tea.Cmd, bool) {
	s := k.String()
	if p.dropOpen {
		switch s {
		case "up", "k":
			p.dropCursor = max(0, p.dropCursor-1)
		case "down", "j":
			p.dropCursor = min(len(languageChoices)-1, p.dropCursor+1)
		case "enter", "space":
			p.dropOpen = false
			v := languageChoices[p.dropCursor][0]
			return c.Change(func(st *settings.Settings) { st.Language = v }), true
		case "esc":
			p.dropOpen = false
		}
		return nil, true
	}
	switch s {
	case "up", "k":
		p.focus = max(0, p.focus-1)
		return nil, true
	case "down", "j":
		p.focus = min(appearanceRows-1, p.focus+1)
		return nil, true
	}
	dir := 0
	switch s {
	case "left":
		dir = -1
	case "right":
		dir = 1
	case "enter", "space":
		dir = 2 // the control's own action
	default:
		return nil, false
	}
	switch p.focus {
	case rowTheme:
		return c.Change(func(st *settings.Settings) { st.Theme = next(themeChoices, st.Theme, sign(dir)) }), true
	case rowLanguage:
		if dir == 2 {
			p.dropOpen = true
			p.dropCursor = max(0, slices.IndexFunc(languageChoices, func(o [2]string) bool { return o[0] == c.Settings.Language }))
			return nil, true
		}
		return c.Change(func(st *settings.Settings) { st.Language = next(languageChoices, st.Language, dir) }), true
	case rowSymbols:
		return c.Change(func(st *settings.Settings) { st.Symbols = next(symbolChoices, st.Symbols, sign(dir)) }), true
	case rowRestore:
		if dir != 2 {
			return nil, false
		}
		saved := c.Change(func(st *settings.Settings) {
			d := settings.Defaults()
			st.Theme, st.Symbols = d.Theme, d.Symbols
		})
		return tea.Batch(saved, c.Notify(c.T("appearance.restored"), components.Success)), true
	}
	return nil, false
}

// sign turns the action of Enter (2) into a step forward.
func sign(dir int) int {
	if dir < 0 {
		return -1
	}
	return 1
}

func (p *appearance) Hints(c *Context) []Hint {
	sym := c.Theme.Sym
	switch {
	case p.dropOpen:
		return []Hint{{sym.UpDown, c.T("hint.move")}, {c.T("key.enter"), c.T("hint.choose")}, {c.T("key.esc"), c.T("hint.close")}}
	case p.focus == rowRestore:
		return []Hint{{sym.UpDown, c.T("hint.move")}, {c.T("key.enter"), c.T("hint.press")}}
	case p.focus == rowLanguage:
		return []Hint{{sym.UpDown, c.T("hint.move")}, {sym.LeftRight, c.T("hint.change")}, {c.T("key.enter"), c.T("hint.open")}}
	}
	return []Hint{{sym.UpDown, c.T("hint.move")}, {sym.LeftRight, c.T("hint.change")}, {c.T("key.enter"), c.T("hint.choose")}}
}

func (p *appearance) View(c *Context, w int) Body {
	t := c.Theme
	labels := []string{c.T("appearance.theme"), c.T("appearance.language"), c.T("appearance.symbols"),
		c.T("appearance.colours"), c.T("appearance.file")}
	labelW := labelWidth(w, labels...)
	lines := []string{t.Bold.Render(c.T("appearance.title")), ""}
	top, bottom := -1, -1
	section := func(row int, add func()) {
		start := len(lines)
		add()
		if p.focus == row {
			top, bottom = start, len(lines)-1
		}
	}

	section(rowTheme, func() {
		lines = append(lines, settingRow(c, labels[0], radios(c, themeChoices, c.Settings.Theme, p.focus == rowTheme, "   "), labelW, w, p.focus == rowTheme)...)
		lines = append(lines, hint(c, c.T("appearance.theme.hint"), w)...)
	})
	lines = append(lines, "")

	section(rowLanguage, func() {
		row := settingRow(c, labels[1], p.dropdown(c), labelW, w, p.focus == rowLanguage)
		lines = append(lines, row...)
		if p.dropOpen {
			col := labelW
			if len(row) > 1 {
				col = 2
			}
			for i, o := range languageChoices {
				pointer := " "
				if i == p.dropCursor {
					pointer = t.Sym.Pointer
				}
				item := " " + pointer + " " + components.Pad(c.T(o[1]), 18) + " "
				if i == p.dropCursor {
					item = t.Selected.Render(item)
				} else {
					item = t.Text.Render(item)
				}
				lines = append(lines, strings.Repeat(" ", col)+item)
			}
		}
		lines = append(lines, hint(c, c.T("appearance.language.hint"), w)...)
	})
	lines = append(lines, "")

	section(rowSymbols, func() {
		lines = append(lines, settingRow(c, labels[2], radios(c, symbolChoices, c.Settings.Symbols, p.focus == rowSymbols, "  "), labelW, w, p.focus == rowSymbols)...)
		lines = append(lines, hint(c, c.T("appearance.symbols.hint"), w)...)
		if c.ForcedASCII {
			lines = append(lines, components.Style(components.Indent(components.Wrap(c.Tf("appearance.symbols.forced", theme.EnvASCII), w-2), 2), t.Warning)...)
		}
	})
	lines = append(lines, "")

	depth := c.T(depthKey(c.Depth))
	if c.DepthFrom != "" {
		depth = c.Tf("appearance.depth_from", depth, c.DepthFrom)
	}
	lines = append(lines, settingRow(c, labels[3], t.Text.Render(depth), labelW, w, false)...)
	lines = append(lines, hint(c, c.T("appearance.colours.hint"), w)...)
	lines = append(lines, "", t.Border.Render(strings.Repeat(t.Sym.Horizontal, w)))

	path := components.CutLeft(displayPath(c.SettingsPath), max(10, w-labelW), t.Sym.Ellipsis)
	lines = append(lines, settingRow(c, labels[4], t.Text.Render(path), labelW, w, false)...)
	lines = append(lines, hint(c, c.Tf("appearance.file.hint", settings.EnvConfigDir), w)...)
	if c.SaveErr != nil {
		lines = append(lines, components.Style(components.Indent(components.Wrap(c.Tf("appearance.save_error", c.SaveErr), w-2), 2), t.Danger)...)
	}
	lines = append(lines, "")

	section(rowRestore, func() {
		button := "[ " + c.T("appearance.restore") + " ]"
		if p.focus == rowRestore {
			button = t.Selected.Render(button)
		} else {
			button = t.Text.Render(button)
		}
		lines = append(lines, button)
		lines = append(lines, hint(c, c.T("appearance.restore.hint"), w)...)
	})
	return Body{Lines: lines, FocusTop: top, FocusBottom: bottom}
}

// radios draws a choice as radio buttons: "( ) System   (•) Dark   ( ) Light".
func radios(c *Context, choices [][2]string, current string, focused bool, gap string) string {
	t := c.Theme
	parts := make([]string, 0, len(choices))
	for _, o := range choices {
		mark, style := t.Sym.RadioOff, t.Muted
		if o[0] == current {
			mark, style = t.Sym.RadioOn, t.Text
			if focused {
				style = t.Focus
			}
		}
		parts = append(parts, style.Render(mark+" "+c.T(o[1])))
	}
	return strings.Join(parts, gap)
}

// dropdown draws the language choice closed: "[ English              ▾ ]".
func (p *appearance) dropdown(c *Context) string {
	t := c.Theme
	name := ""
	for _, o := range languageChoices {
		if o[0] == c.Settings.Language {
			name = c.T(o[1])
		}
	}
	box := "[ " + components.Pad(name, 21) + t.Sym.DropDown + " ]"
	if p.focus == rowLanguage {
		return t.Focus.Render(box)
	}
	return t.Text.Render(box)
}
