package ui

import (
	"slices"

	"github.com/rivo/tview"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/settings"
	"bodyshell/internal/theme"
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
	basePage
	title *components.Text

	theme    *components.Choice
	language *components.Select // tview's DropDown
	symbols  *components.Choice
	restore  *components.Button // tview's Button

	fields []*components.Field // theme, language, symbols, colours, settings file
	labels []string
	hints  []*components.Text // one under each field

	forced      *components.Text // says why ASCII stays on
	colours     *components.Text
	file        *components.Text
	saveError   *components.Text
	restoreHint *components.Text
}

func newAppearance(c *Context) *appearance {
	th := &c.Theme
	a := &appearance{
		title:       components.NewText(th, theme.RoleTitle, ""),
		theme:       components.NewChoice(th, 3),
		language:    components.NewSelect(th),
		symbols:     components.NewChoice(th, 2),
		restore:     components.NewButton(th, ""),
		forced:      components.NewText(th, theme.RoleWarning, "").SetIndent(2),
		colours:     components.NewText(th, theme.RoleText, ""),
		file:        components.NewText(th, theme.RoleText, "").CutLeft(),
		saveError:   components.NewText(th, theme.RoleDanger, "").SetIndent(2),
		restoreHint: components.NewText(th, theme.RoleMuted, "").SetIndent(2),
	}
	// @bodyshell-example setting-row
	column := labelColumn(func() []string { return a.labels })
	for _, body := range []tview.Primitive{a.theme, a.language, a.symbols, a.colours, a.file} {
		a.fields = append(a.fields, components.NewField(th, body, column))
		a.hints = append(a.hints, components.NewText(th, theme.RoleMuted, "").SetIndent(2))
	}
	a.fields[4].SetNeed(10) // a path is cut on its left rather than wrapped
	// @bodyshell-example-end

	// Each setting is a group: the column shows it whole, with its hint, when its control takes the focus.
	b := components.NewScroll(th).Add(a.title)
	for i := range 4 {
		b.Group().Space().Group().Add(a.fields[i]).Add(a.hints[i])
		if i == 2 {
			b.Add(a.forced)
		}
	}
	b.Group().Space().Add(components.NewRule(th)).Add(a.fields[4]).Add(a.hints[4]).Add(a.saveError)
	b.Group().Space().Group().Add(a.restore).Add(a.restoreHint)
	a.body = b

	// @bodyshell-example radio-group
	a.theme.SetChangedFunc(func(i int) {
		c.Change(func(s *settings.Settings) { s.Theme = themeChoices[i][0] })
	})
	// @bodyshell-example-end
	// @bodyshell-example select
	a.language.SetChangedFunc(func(i int) {
		c.Change(func(s *settings.Settings) { s.Language = languageChoices[i][0] })
	})
	// @bodyshell-example-end
	a.symbols.SetChangedFunc(func(i int) {
		c.Change(func(s *settings.Settings) { s.Symbols = symbolChoices[i][0] })
	})
	// @bodyshell-example button
	a.restore.SetSelectedFunc(func() {
		c.Change(func(s *settings.Settings) {
			d := settings.Defaults()
			s.Theme, s.Symbols = d.Theme, d.Symbols
		})
		c.Notify(c.T("appearance.restored"), components.Success)
	})
	// @bodyshell-example-end
	return a
}

func (*appearance) Title() string { return i18n.Key("page.appearance") }

func (a *appearance) Controls() []tview.Primitive {
	return []tview.Primitive{a.theme, a.language, a.symbols, a.restore}
}

func (a *appearance) Leave(setFocus func(p tview.Primitive)) { a.language.Close(setFocus) }

// names are the names of the choices of a setting, and index the place of its value among them.
func names(c *Context, choices [][2]string) []string {
	out := make([]string, len(choices))
	for i, choice := range choices {
		out[i] = c.T(choice[1])
	}
	return out
}

func index(choices [][2]string, value string) int {
	return max(0, slices.IndexFunc(choices, func(choice [2]string) bool { return choice[0] == value }))
}

func (a *appearance) Refresh(c *Context) {
	a.title.SetText(c.T("appearance.title"))
	a.labels = []string{
		c.T("appearance.theme"), c.T("appearance.language"), c.T("appearance.symbols"), c.T("appearance.colours"),
		c.T("appearance.file"),
	}
	for i, label := range a.labels {
		a.fields[i].SetLabel(label)
	}
	a.theme.SetOptions(names(c, themeChoices)).SetCurrent(index(themeChoices, c.Settings.Theme))
	a.language.SetOptions(names(c, languageChoices)).SetCurrent(index(languageChoices, c.Settings.Language))
	a.symbols.SetOptions(names(c, symbolChoices)).SetCurrent(index(symbolChoices, c.Settings.Symbols))

	a.hints[0].SetText(c.T("appearance.theme.hint"))
	a.hints[1].SetText(c.T("appearance.language.hint"))
	a.hints[2].SetText(c.T("appearance.symbols.hint"))
	a.hints[3].SetText(c.T("appearance.colours.hint"))
	a.hints[4].SetText(c.Tf("appearance.file.hint", settings.EnvConfigDir))

	a.forced.SetText("")
	if c.ForcedASCII {
		a.forced.SetText(c.Tf("appearance.symbols.forced", theme.EnvASCII))
	}
	depth := c.T(depthKey(c.Depth))
	if c.DepthFrom != "" {
		depth = c.Tf("appearance.depth_from", depth, c.DepthFrom)
	}
	a.colours.SetText(depth)
	a.file.SetText(displayPath(c.SettingsPath))
	a.saveError.SetText("")
	if c.SaveErr != nil {
		a.saveError.SetText(c.Tf("appearance.save_error", c.SaveErr))
	}
	a.restore.SetText(c.T("appearance.restore"))
	a.restoreHint.SetText(c.T("appearance.restore.hint"))
}

func (a *appearance) Hints(c *Context) []Hint {
	sym := c.Theme.Sym
	move, enter := Hint{sym.UpDown, c.T("hint.move")}, c.T("key.enter")
	switch {
	case a.language.IsOpen():
		return []Hint{move, {enter, c.T("hint.choose")}, {c.T("key.esc"), c.T("hint.close")}}
	case a.restore.HasFocus():
		return []Hint{move, {enter, c.T("hint.press")}}
	case a.language.HasFocus():
		return []Hint{move, {sym.LeftRight, c.T("hint.change")}, {enter, c.T("hint.open")}}
	}
	return []Hint{move, {sym.LeftRight, c.T("hint.change")}, {enter, c.T("hint.choose")}}
}
