package ui

import (
	"os"
	"path/filepath"
	"runtime"
	"runtime/debug"
	"strings"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/theme"
)

// about is the About page: name, version, runtime, settings file, licences. It has no control.
type about struct {
	basePage
	title  *components.Text
	text   *components.Text
	labels []string
	fields []*components.Field
	values []*components.Text
}

// The rows of the About page: the keys of their labels.
func aboutRows() []string {
	return []string{
		i18n.Key("about.name"), i18n.Key("about.version"), i18n.Key("about.runtime"), i18n.Key("about.file"),
		i18n.Key("about.licences"),
	}
}

func newAbout(c *Context) *about {
	th := &c.Theme
	a := &about{
		title: components.NewText(th, theme.RoleTitle, ""),
		text:  components.NewText(th, theme.RoleMuted, ""),
	}
	column := labelColumn(func() []string { return a.labels })
	a.body = components.NewScroll(th).Add(a.title).Space().Add(a.text).Space()
	for i := range aboutRows() {
		value := components.NewText(th, theme.RoleText, "")
		field := components.NewField(th, value, column)
		a.values, a.fields = append(a.values, value), append(a.fields, field)
		if i == len(aboutRows())-1 {
			a.body.Space() // the licences stand apart
		}
		a.body.Add(field)
	}
	return a
}

func (*about) Title() string { return i18n.Key("page.about") }

func (a *about) Refresh(c *Context) {
	dot := " " + c.Theme.Sym.Dot + " "
	values := []string{
		AppName,
		Version,
		"Go " + strings.TrimPrefix(runtime.Version(), "go") + dot + "tview " + tviewVersion() + dot +
			runtime.GOOS + "/" + runtime.GOARCH,
		displayPath(c.SettingsPath),
		c.T("about.licences.text"),
	}
	a.title.SetText(c.T("about.title"))
	a.text.SetText(c.T("about.text"))
	a.labels = a.labels[:0]
	for i, key := range aboutRows() {
		a.labels = append(a.labels, c.T(key))
		a.fields[i].SetLabel(c.T(key))
		a.values[i].SetText(values[i])
	}
}

// tviewVersion is the version of tview built into the app, as Go records it.
func tviewVersion() string {
	if info, ok := debug.ReadBuildInfo(); ok {
		for _, d := range info.Deps {
			if d.Path == "github.com/rivo/tview" {
				return d.Version
			}
		}
	}
	return "v0"
}

// displayPath writes a path with ~ for the home folder.
func displayPath(path string) string {
	home, err := os.UserHomeDir()
	if err == nil && home != "" && strings.HasPrefix(path, home+string(filepath.Separator)) {
		return "~" + path[len(home):]
	}
	return path
}
