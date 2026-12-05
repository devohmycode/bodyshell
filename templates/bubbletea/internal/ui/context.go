// Package ui is the interface: the root model (the shell: header, navigation pane, content area, status bar) and
// one model per page, which the root model holds and gives the keys to.
package ui

import (
	"runtime"

	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/settings"
	"bodyshell/internal/theme"
)

// The app's names, shown in the header and the About page.
const (
	AppName = "Bodyshell"
	AppSlug = "bodyshell"
	Version = "0.1.0"
)

// AppMark is the letter before the app's name in the header.
const AppMark = "B"

// Context is what the pages share: the settings and their file, the theme, the texts and the notification. The
// root model owns it; a page changes a setting through Change.
type Context struct {
	Settings     settings.Settings
	SettingsPath string
	SaveErr      error // the last failure to write the settings file, nil once a save works

	Depth       theme.Depth
	DepthFrom   string // the variable that decided the depth ("" for the 16 colours)
	ForcedASCII bool   // BODYSHELL_ASCII or a terminal without UTF-8

	// DarkBackground is what the terminal says about its background; dark until it answers.
	DarkBackground bool
	// BackgroundKnown is set once the terminal answered, or did not in time; the app paints its background then.
	BackgroundKnown bool

	Theme theme.Theme
	Cat   i18n.Catalog
	Toast components.Toast

	lookup theme.LookupFunc
}

// NewContext prepares the shared state from the settings read at launch and the environment.
func NewContext(s settings.Settings, path string, lookup theme.LookupFunc) *Context {
	c := &Context{Settings: s, SettingsPath: path, DarkBackground: true, lookup: lookup}
	c.Depth, c.DepthFrom = theme.DetectDepth(lookup)
	c.ForcedASCII = theme.ForcedASCII(lookup, runtime.GOOS)
	c.apply()
	return c
}

// apply builds the theme and the catalogue again from the settings and what the terminal said.
func (c *Context) apply() {
	c.Theme = theme.New(c.Dark(), c.Depth, theme.SymbolsFor(c.ASCII()))
	c.Cat = i18n.For(i18n.Resolve(c.Settings.Language, c.lookup))
}

// Dark tells whether the dark palette is in use: the setting, or the terminal's background for "system".
func (c *Context) Dark() bool {
	switch c.Settings.Theme {
	case "dark":
		return true
	case "light":
		return false
	}
	return c.DarkBackground
}

// ASCII tells whether the interface draws with ASCII symbols.
func (c *Context) ASCII() bool { return c.ForcedASCII || c.Settings.Symbols == "ascii" }

// SetBackground records the terminal's background, as Bubble Tea reported it.
func (c *Context) SetBackground(dark bool) {
	c.DarkBackground, c.BackgroundKnown = dark, true
	c.apply()
}

// T is the text of a key in the interface's language.
func (c *Context) T(key string) string { return c.Cat.T(key) }

// Tf is the text of a key with values.
func (c *Context) Tf(key string, args ...any) string { return c.Cat.Tf(key, args...) }

// Change applies a change of the settings at once and writes the file. When the file cannot be written, the change
// still holds for this run and a notification says so.
func (c *Context) Change(f func(*settings.Settings)) tea.Cmd {
	f(&c.Settings)
	c.apply()
	c.SaveErr = settings.Save(c.SettingsPath, c.Settings)
	if c.SaveErr != nil {
		return c.Notify(c.Tf("settings.save_failed", c.SaveErr), components.Failure)
	}
	return nil
}

// Notify shows a notification, which goes away by itself.
func (c *Context) Notify(text string, kind components.Kind) tea.Cmd { return c.Toast.Show(text, kind) }
