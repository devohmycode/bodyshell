// Package ui is the interface: the shell (header, navigation pane, content area, status bar) built from tview's
// primitives, and one column of primitives per page, which the shell shows in the content area.
package ui

import (
	"runtime"
	"time"
	// @bodyshell:if agents

	"github.com/rivo/tview"
	// @bodyshell:end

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

// Context is what the pages share: the settings and their file, the theme, the texts, and what the shell does for
// them (a notification, a dialog, a timer). The shell owns it; a page changes a setting through Change.
type Context struct {
	Settings     settings.Settings
	SettingsPath string
	SaveErr      error // the last failure to write the settings file, nil once a save works

	Depth       theme.Depth
	DepthFrom   string // the variable that decided the depth ("" for the 16 colours)
	ForcedASCII bool   // BODYSHELL_ASCII or a terminal without UTF-8

	// DarkBackground is what COLORFGBG says about the terminal's background; dark when it says nothing.
	DarkBackground bool

	// Theme is the theme of the moment. The components keep a pointer to it and read it when they draw themselves.
	Theme theme.Theme
	Cat   i18n.Catalog

	lookup theme.LookupFunc

	// What the shell does for the pages; set when the shell is built.
	changed func()
	notify  func(text string, kind components.Kind)
	ask     func(d *components.Dialog, done func(button int))
	every   func(d time.Duration, f func()) (stop func())
	// @bodyshell:if agents

	// What the Agent page asks of the shell: to run a function in the app's loop, and to move the focus.
	queue func(f func())
	focus func(p tview.Primitive)
	// @bodyshell:end
}

// NewContext prepares the shared state from the settings read at launch and the environment.
func NewContext(s settings.Settings, path string, lookup theme.LookupFunc) *Context {
	c := &Context{Settings: s, SettingsPath: path, lookup: lookup}
	c.Depth, c.DepthFrom = theme.DetectDepth(lookup)
	c.ForcedASCII = theme.ForcedASCII(lookup, runtime.GOOS)
	c.DarkBackground = theme.DarkBackground(lookup)
	c.apply()
	return c
}

// apply builds the theme and the catalogue again from the settings, and gives tview's own defaults the theme.
func (c *Context) apply() {
	c.Theme = theme.New(c.Dark(), c.Depth, theme.SymbolsFor(c.ASCII()))
	c.Theme.Install()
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

// T is the text of a key in the interface's language.
func (c *Context) T(key string) string { return c.Cat.T(key) }

// Tf is the text of a key with values.
func (c *Context) Tf(key string, args ...any) string { return c.Cat.Tf(key, args...) }

// Change applies a change of the settings at once and writes the file. When the file cannot be written, the change
// still holds for this run and a notification says so.
func (c *Context) Change(f func(*settings.Settings)) {
	f(&c.Settings)
	c.apply()
	c.SaveErr = settings.Save(c.SettingsPath, c.Settings)
	if c.changed != nil {
		c.changed()
	}
	if c.SaveErr != nil {
		c.Notify(c.Tf("settings.save_failed", c.SaveErr), components.Failure)
	}
}

// Notify shows a notification, which goes away by itself.
func (c *Context) Notify(text string, kind components.Kind) {
	if c.notify != nil {
		c.notify(text, kind)
	}
}

// Ask shows a dialog over the screen and gives it the focus; done gets the index of the button pressed, or -1 for
// Esc, once the dialog has closed and the focus is back where it was.
func (c *Context) Ask(d *components.Dialog, done func(button int)) {
	if c.ask != nil {
		c.ask(d, done)
	}
}

// Every calls f at regular times, each call followed by a draw, until the function it returns is called: what
// turns a spinner or moves a progress bar on.
func (c *Context) Every(d time.Duration, f func()) (stop func()) {
	if c.every == nil {
		return func() {}
	}
	return c.every(d, f)
}
// @bodyshell:if agents

// Queue runs f in the app's loop, then draws the screen. Call it from a timer or from a goroutine that reads an
// agent's answer, never from the loop itself (a key or mouse handler, a function given to Every or Queue), which it
// would wait for.
func (c *Context) Queue(f func()) {
	if c.queue != nil {
		c.queue(f)
	}
}

// Focus gives the focus to a control of the page on screen, as the Agent page does when an approval comes or a
// turn ends. Behind the help or a dialog, the control gets it when they close; a control of another page does not.
func (c *Context) Focus(p tview.Primitive) {
	if c.focus != nil {
		c.focus(p)
	}
}
// @bodyshell:end
