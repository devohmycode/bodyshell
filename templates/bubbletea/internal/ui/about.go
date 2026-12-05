package ui

import (
	"runtime"
	"runtime/debug"
	"strings"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
)

// about is the About page: name, version, runtime, settings file, licences. It has no control.
type about struct{ basePage }

func (*about) Title() string { return i18n.Key("page.about") }

func (*about) View(c *Context, w int) Body {
	t := c.Theme
	labels := []string{c.T("about.name"), c.T("about.version"), c.T("about.runtime"), c.T("about.file"), c.T("about.licences")}
	labelW := labelWidth(w, labels...)
	dot := " " + t.Sym.Dot + " "
	rt := "Go " + strings.TrimPrefix(runtime.Version(), "go") + dot + "Bubble Tea " + bubbleTeaVersion() + dot +
		runtime.GOOS + "/" + runtime.GOARCH

	lines := []string{t.Bold.Render(c.T("about.title")), ""}
	lines = append(lines, components.Style(components.Wrap(c.T("about.text"), w), t.Muted)...)
	lines = append(lines, "")
	lines = append(lines, textRow(c, labels[0], AppName, labelW, w)...)
	lines = append(lines, textRow(c, labels[1], Version, labelW, w)...)
	lines = append(lines, textRow(c, labels[2], rt, labelW, w)...)
	lines = append(lines, textRow(c, labels[3], displayPath(c.SettingsPath), labelW, w)...)
	lines = append(lines, "")
	lines = append(lines, textRow(c, labels[4], c.T("about.licences.text"), labelW, w)...)
	return Body{Lines: lines, FocusTop: -1, FocusBottom: -1}
}

// bubbleTeaVersion is the version of Bubble Tea built into the app, as Go records it.
func bubbleTeaVersion() string {
	if info, ok := debug.ReadBuildInfo(); ok {
		for _, d := range info.Deps {
			if d.Path == "charm.land/bubbletea/v2" {
				return d.Version
			}
		}
	}
	return "v2"
}
