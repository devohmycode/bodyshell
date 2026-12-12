package ui

import (
	"time"

	"github.com/rivo/tview"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/theme"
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

// How often a running progress bar moves on, and a running spinner turns.
const (
	progressEvery = 120 * time.Millisecond
	spinnerEvery  = 100 * time.Millisecond
)

// gallery is the Components page: the nine base components, live. Tab moves from one to the next.
type gallery struct {
	basePage
	title *components.Text
	intro *components.Text

	list     *components.List      // tview's List
	table    *components.Table     // tview's Table
	field    *components.TextField // tview's InputField
	checkbox *components.Checkbox  // tview's Checkbox
	tabs     *components.Tabs
	ask      *components.Button // opens the dialog
	progress *components.Progress
	spinner  *components.Spinner
	notify   *components.Button // shows the notification

	headings   []*components.Text // one per component, in the order of the focus
	listNote   *components.Text
	fieldLabel *components.Text
	fieldNote  *components.Text
	askNote    *components.Text
	barNote    *components.Text

	verdict      string // the key of what the dialog's answer did, "" before any
	stopProgress func()
	stopSpinner  func()
}

func newGallery(c *Context) *gallery {
	th := &c.Theme
	muted := func() *components.Text { return components.NewText(th, theme.RoleMuted, "") }
	g := &gallery{
		title:      components.NewText(th, theme.RoleTitle, ""),
		intro:      muted(),
		list:       components.NewList(th),
		table:      components.NewTable(th),
		field:      components.NewTextField(th, 40, 40),
		checkbox:   components.NewCheckbox(th),
		tabs:       components.NewTabs(th),
		ask:        components.NewButton(th, ""),
		progress:   components.NewProgress(th, 0.4),
		spinner:    components.NewSpinner(th),
		notify:     components.NewButton(th, ""),
		listNote:   muted(),
		fieldLabel: components.NewText(th, theme.RoleText, ""),
		fieldNote:  muted(),
		askNote:    muted(),
		barNote:    muted(),
	}

	// Each component is a group, under a heading that takes the focus style with it.
	// @bodyshell-example scroll-area
	b := components.NewScroll(th).Add(g.title).Space().Add(g.intro)
	section := func(control tview.Primitive) *components.Scroll {
		heading := components.NewText(th, theme.RoleTitle, "").FocusWith(control.HasFocus)
		g.headings = append(g.headings, heading)
		return b.Group().Space().Group().Add(heading)
	}
	section(g.list).AddLines(g.list, len(galleryItems)).Add(g.listNote)
	section(g.table).AddLines(g.table, 5)
	section(g.field).Add(g.fieldLabel).Add(g.field).Add(g.fieldNote)
	section(g.checkbox).Add(g.checkbox)
	section(g.tabs).Add(g.tabs)
	section(g.ask).Add(g.ask).Add(g.askNote)
	section(g.progress).Add(g.progress).Add(g.barNote)
	section(g.spinner).Add(g.spinner)
	section(g.notify).Add(g.notify)
	g.body = b
	// @bodyshell-example-end

	g.list.SetChosenFunc(func(int) { g.Refresh(c) })
	g.field.SetChangedFunc(func(string) { g.Refresh(c) })
	// @bodyshell-example dialog
	g.ask.SetSelectedFunc(func() {
		d := components.NewDialog(th, 56).SetTitle(c.T("gallery.dialog.title")).SetText(c.T("gallery.dialog.text")).
			SetButtons([]string{c.T("dialog.cancel"), c.T("gallery.dialog.confirm")}, 0, true)
		c.Ask(d, func(button int) {
			g.verdict = i18n.Key("gallery.dialog.kept")
			if button == 1 {
				g.verdict = i18n.Key("gallery.dialog.deleted")
			}
			g.Refresh(c)
		})
	})
	// @bodyshell-example-end
	// @bodyshell-example progress-bar
	g.progress.SetRunFunc(func(running bool) {
		if g.stopProgress != nil {
			g.stopProgress()
			g.stopProgress = nil
		}
		if running {
			g.stopProgress = c.Every(progressEvery, g.progress.Advance)
		}
	})
	// @bodyshell-example-end
	// @bodyshell-example spinner
	g.spinner.SetToggleFunc(func(running bool) {
		if g.stopSpinner != nil {
			g.stopSpinner()
			g.stopSpinner = nil
		}
		if running {
			g.stopSpinner = c.Every(spinnerEvery, g.spinner.Advance)
		}
		g.Refresh(c)
	})
	// @bodyshell-example-end
	// @bodyshell-example toast
	g.notify.SetSelectedFunc(func() { c.Notify(c.T("gallery.toast.text"), components.Info) })
	// @bodyshell-example-end
	return g
}

func (*gallery) Title() string { return i18n.Key("page.components") }

func (g *gallery) Controls() []tview.Primitive {
	return []tview.Primitive{g.list, g.table, g.field, g.checkbox, g.tabs, g.ask, g.progress, g.spinner, g.notify}
}

func (g *gallery) Refresh(c *Context) {
	g.title.SetText(c.T("gallery.title"))
	g.intro.SetText(c.T("gallery.intro"))
	headings := []string{
		c.T("gallery.list"), c.T("gallery.table"), c.T("gallery.field"), c.T("gallery.checkbox"), c.T("gallery.tabs"),
		c.T("gallery.dialog"), c.T("gallery.progress"), c.T("gallery.spinner"), c.T("gallery.toast"),
	}
	for i, heading := range headings {
		g.headings[i].SetText(heading)
	}

	items := make([]string, len(galleryItems))
	for i, key := range galleryItems {
		items[i] = c.T(key)
	}
	// @bodyshell-example list
	g.list.SetItems(items)
	g.listNote.SetText(c.T("gallery.list.none"))
	if n := g.list.Chosen(); n >= 0 {
		g.listNote.SetText(c.Tf("gallery.list.chosen", items[n]))
	}
	// @bodyshell-example-end

	// @bodyshell-example table
	g.table.SetData(
		[]string{c.T("gallery.col.name"), c.T("gallery.col.size"), c.T("gallery.col.modified")},
		[][]string{
			{"notes.md", "4 KB", c.T("gallery.when.today")},
			{"report.pdf", "1.2 MB", c.T("gallery.when.yesterday")},
			{"photo.png", "860 KB", c.Tf("gallery.when.days", 3)},
			{"budget.xlsx", "38 KB", c.Tf("gallery.when.days", 5)},
			{"talk.mp4", "48 MB", c.Tf("gallery.when.days", 9)},
			{"README.md", "2 KB", c.Tf("gallery.when.days", 12)},
		})
	// @bodyshell-example-end

	// @bodyshell-example text-field
	g.fieldLabel.SetText(c.T("gallery.field.label"))
	g.field.SetPlaceholder(c.T("gallery.field.placeholder"))
	g.fieldNote.SetText(c.T("gallery.field.empty"))
	if v := g.field.GetText(); v != "" {
		g.fieldNote.SetText(c.Tf("gallery.field.echo", v))
	}
	// @bodyshell-example-end

	// @bodyshell-example checkbox
	g.checkbox.SetText(c.T("gallery.checkbox.label"))
	// @bodyshell-example-end

	// @bodyshell-example tabs
	labels, texts := make([]string, len(galleryTabs)), make([]string, len(galleryTabs))
	for i, tab := range galleryTabs {
		labels[i], texts[i] = c.T(tab[0]), c.T(tab[1])
	}
	g.tabs.SetTabs(labels, texts)
	// @bodyshell-example-end

	g.ask.SetText(c.T("gallery.dialog.button"))
	g.askNote.SetText("")
	if g.verdict != "" {
		g.askNote.SetText(c.T(g.verdict))
	}

	g.barNote.SetText(c.T("gallery.progress.hint"))

	g.spinner.SetText(c.T("gallery.spinner.stopped"))
	if g.spinner.Running() {
		g.spinner.SetText(c.T("gallery.spinner.running") + c.Theme.Sym.Ellipsis)
	}

	g.notify.SetText(c.T("gallery.toast.button"))
}

func (g *gallery) Hints(c *Context) []Hint {
	sym := c.Theme.Sym
	enter := c.T("key.enter")
	switch {
	case g.list.HasFocus():
		return []Hint{{sym.UpDown, c.T("hint.move")}, {enter, c.T("hint.choose")}}
	case g.table.HasFocus():
		return []Hint{{sym.UpDown, c.T("hint.move")}}
	case g.field.HasFocus():
		return []Hint{{c.T("hint.type_key"), c.T("hint.type")}}
	case g.checkbox.HasFocus():
		return []Hint{{c.T("key.space"), c.T("hint.tick")}}
	case g.tabs.HasFocus():
		return []Hint{{sym.LeftRight, c.T("hint.change")}}
	case g.progress.HasFocus():
		return []Hint{{sym.LeftRight, c.T("hint.change")}, {enter, c.T("hint.run")}}
	case g.spinner.HasFocus():
		return []Hint{{enter, c.T("hint.start_stop")}}
	}
	return []Hint{{enter, c.T("hint.press")}}
}
