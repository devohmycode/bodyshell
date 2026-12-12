package ui

import (
	"strings"

	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
)

// The components of the gallery, in the order of the focus.
const (
	gList = iota
	gTable
	gField
	gCheckbox
	gTabs
	gDialog
	gProgress
	gSpinner
	gToast
	galleryControls
)

var (
	galleryItems = []string{
		i18n.Key("gallery.item.inbox"), i18n.Key("gallery.item.drafts"), i18n.Key("gallery.item.sent"),
		i18n.Key("gallery.item.archive"), i18n.Key("gallery.item.trash"),
	}
	galleryTabs = [][2]string{
		{i18n.Key("gallery.tab.overview"), i18n.Key("gallery.tab.overview.text")},
		{i18n.Key("gallery.tab.details"), i18n.Key("gallery.tab.details.text")},
		{i18n.Key("gallery.tab.activity"), i18n.Key("gallery.tab.activity.text")},
	}
)

// gallery is the Components page: the nine base components, live. Tab moves from one to the next.
type gallery struct {
	focus    int
	list     components.List
	table    components.Table
	field    components.TextField
	checkbox components.Checkbox
	tabs     components.Tabs
	dialog   components.Dialog
	verdict  string // the key of what the dialog's answer did
	progress components.Progress
	spinner  components.Spinner
}

func newGallery() *gallery {
	return &gallery{
		focus:    -1,
		list:     components.NewList(galleryItems, len(galleryItems)),
		table:    components.NewTable(4),
		field:    components.NewTextField(40),
		tabs:     components.Tabs{Count: len(galleryTabs)},
		dialog:   components.Dialog{Danger: true},
		progress: components.NewProgress(0.4),
		spinner:  components.NewSpinner(),
	}
}

func (*gallery) Title() string         { return i18n.Key("page.components") }
func (*gallery) Init(*Context) tea.Cmd { return nil }
func (g *gallery) Typing() bool        { return g.focus == gField }

func (g *gallery) Update(c *Context, msg tea.Msg) tea.Cmd {
	return tea.Batch(g.progress.Update(msg), g.spinner.Update(msg), g.field.Update(msg))
}

func (g *gallery) Enter(dir int) {
	enterIndex(&g.focus, galleryControls, dir)
	g.focusChanged()
}

func (g *gallery) Move(dir int) bool {
	ok := focusIndex(&g.focus, galleryControls, dir)
	g.focusChanged()
	return ok
}

func (g *gallery) Leave() {
	g.focus = -1
	g.focusChanged()
}

func (g *gallery) focusChanged() {
	if g.focus == gField {
		g.field.Focus()
	} else {
		g.field.Blur()
	}
}

func (g *gallery) Key(c *Context, k tea.KeyPressMsg) (tea.Cmd, bool) {
	if g.dialog.Open() {
		if r := g.dialog.HandleKey(k); r.Done {
			g.verdict = i18n.Key("gallery.dialog.kept")
			if r.Button == 1 {
				g.verdict = i18n.Key("gallery.dialog.deleted")
			}
		}
		return nil, true
	}
	s := k.String()
	enter := s == "enter" || s == "space"
	switch g.focus {
	case gList:
		if _, ok := g.list.HandleKey(k); ok {
			return nil, true
		}
	case gTable:
		if g.table.HandleKey(k) {
			return nil, true
		}
	case gField:
		if s == "esc" {
			return nil, false
		}
		return g.field.Update(k), true
	case gCheckbox:
		if g.checkbox.HandleKey(k) {
			return nil, true
		}
	case gTabs:
		if g.tabs.HandleKey(k) {
			return nil, true
		}
	case gDialog:
		if enter {
			g.dialog.Show(0)
			return nil, true
		}
	case gProgress:
		if cmd, ok := g.progress.HandleKey(k); ok {
			return cmd, true
		}
	case gSpinner:
		if cmd, ok := g.spinner.HandleKey(k); ok {
			return cmd, true
		}
	case gToast:
		if enter {
			// @bodyshell-example toast
			return c.Notify(c.T("gallery.toast.text"), components.Info), true
			// @bodyshell-example-end
		}
	}
	switch s {
	case "up", "k":
		if g.focus > 0 {
			g.Move(-1)
		}
		return nil, true
	case "down", "j":
		if g.focus < galleryControls-1 {
			g.Move(1)
		}
		return nil, true
	}
	return nil, false
}

func (g *gallery) Hints(c *Context) []Hint {
	sym := c.Theme.Sym
	enter := c.T("key.enter")
	switch g.focus {
	case gList:
		return []Hint{{sym.UpDown, c.T("hint.move")}, {enter, c.T("hint.choose")}}
	case gTable:
		return []Hint{{sym.UpDown, c.T("hint.move")}}
	case gField:
		return []Hint{{c.T("hint.type_key"), c.T("hint.type")}}
	case gCheckbox:
		return []Hint{{c.T("key.space"), c.T("hint.tick")}}
	case gTabs:
		return []Hint{{sym.LeftRight, c.T("hint.change")}}
	case gProgress:
		return []Hint{{sym.LeftRight, c.T("hint.change")}, {enter, c.T("hint.run")}}
	case gSpinner:
		return []Hint{{enter, c.T("hint.start_stop")}}
	}
	return []Hint{{enter, c.T("hint.press")}}
}

func (g *gallery) Overlay(c *Context, width, height int) string {
	if !g.dialog.Open() {
		return ""
	}
	// @bodyshell-example dialog
	g.dialog.Title = c.T("gallery.dialog.title")
	g.dialog.Text = []string{c.T("gallery.dialog.text")}
	g.dialog.Buttons = []string{c.T("dialog.cancel"), c.T("gallery.dialog.confirm")}
	return g.dialog.View(c.Theme, min(width, 56), height)
	// @bodyshell-example-end
}

func (g *gallery) View(c *Context, w int) Body {
	t := c.Theme
	lines := []string{t.Bold.Render(c.T("gallery.title")), ""}
	lines = append(lines, components.Style(components.Wrap(c.T("gallery.intro"), w), t.Muted)...)
	top, bottom := -1, -1
	section := func(control int, heading string, body []string, note string) {
		lines = append(lines, "")
		start := len(lines)
		title := t.Bold
		if g.focus == control {
			title = t.Focus
		}
		lines = append(lines, title.Render(heading))
		lines = append(lines, body...)
		if note != "" {
			lines = append(lines, components.Style(components.Wrap(note, w), t.Muted)...)
		}
		if g.focus == control {
			top, bottom = start, len(lines)-1
		}
	}

	// @bodyshell-example list
	note := c.T("gallery.list.none")
	if n := g.list.Chosen(); n >= 0 {
		note = c.Tf("gallery.list.chosen", c.T(galleryItems[n]))
	}
	section(gList, c.T("gallery.list"), strings.Split(g.list.View(t, min(w, 30), g.focus == gList, c.T), "\n"), note)
	// @bodyshell-example-end

	// @bodyshell-example table
	name := max(8, min(16, w-26))
	g.table.SetRows([]components.Column{
		{Title: c.T("gallery.col.name"), Width: name}, {Title: c.T("gallery.col.size"), Width: 8},
		{Title: c.T("gallery.col.modified"), Width: 12},
	}, []components.Row{
		{"notes.md", "4 KB", c.T("gallery.when.today")},
		{"report.pdf", "1.2 MB", c.T("gallery.when.yesterday")},
		{"photo.png", "860 KB", c.Tf("gallery.when.days", 3)},
		{"budget.xlsx", "38 KB", c.Tf("gallery.when.days", 5)},
		{"talk.mp4", "48 MB", c.Tf("gallery.when.days", 9)},
		{"README.md", "2 KB", c.Tf("gallery.when.days", 12)},
	})
	section(gTable, c.T("gallery.table"), strings.Split(g.table.View(t, g.focus == gTable), "\n"), "")
	// @bodyshell-example-end

	// @bodyshell-example text-field
	echo := c.T("gallery.field.empty")
	if v := g.field.Value(); v != "" {
		echo = c.Tf("gallery.field.echo", v)
	}
	field := g.field.View(t, c.T("gallery.field.placeholder"), min(w, 40))
	section(gField, c.T("gallery.field"), []string{t.Text.Render(c.T("gallery.field.label")), field}, echo)
	// @bodyshell-example-end

	// @bodyshell-example checkbox
	section(gCheckbox, c.T("gallery.checkbox"), []string{g.checkbox.View(t, c.T("gallery.checkbox.label"), g.focus == gCheckbox)}, "")
	// @bodyshell-example-end

	// @bodyshell-example tabs
	labels := make([]string, len(galleryTabs))
	for i, tab := range galleryTabs {
		labels[i] = c.T(tab[0])
	}
	tabBody := []string{g.tabs.View(t, labels, g.focus == gTabs)}
	tabBody = append(tabBody, components.Style(components.Indent(components.Wrap(c.T(galleryTabs[g.tabs.Active][1]), w-2), 1), t.Text)...)
	section(gTabs, c.T("gallery.tabs"), tabBody, "")
	// @bodyshell-example-end

	button := func(control int, label string) string {
		if g.focus == control {
			return t.Selected.Render("[ " + label + " ]")
		}
		return t.Text.Render("[ " + label + " ]")
	}
	verdict := ""
	if g.verdict != "" {
		verdict = c.T(g.verdict)
	}
	section(gDialog, c.T("gallery.dialog"), []string{button(gDialog, c.T("gallery.dialog.button"))}, verdict)

	// @bodyshell-example progress-bar
	section(gProgress, c.T("gallery.progress"), []string{g.progress.View(t, min(w, 40))}, c.T("gallery.progress.hint"))
	// @bodyshell-example-end

	// @bodyshell-example spinner
	state := c.T("gallery.spinner.stopped")
	if g.spinner.Running() {
		state = c.T("gallery.spinner.running") + t.Sym.Ellipsis
	}
	section(gSpinner, c.T("gallery.spinner"), []string{g.spinner.View(t) + " " + t.Text.Render(state)}, "")
	// @bodyshell-example-end

	section(gToast, c.T("gallery.toast"), []string{button(gToast, c.T("gallery.toast.button"))}, "")
	return Body{Lines: lines, FocusTop: top, FocusBottom: bottom}
}
