package ui

import (
	"slices"
	"sync"
	"time"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/settings"
	"bodyshell/internal/theme"
)

// The smallest terminal the shell draws in; below it, only a message says so.
const (
	MinWidth  = 60
	MinHeight = 20
)

// The navigation pane folds by itself below this width.
const paneFoldBelow = 70

// The names of the layers of the screen, from the bottom up (tview.Pages).
const (
	layerShell  = "shell"
	layerDialog = "dialog"
	layerHelp   = "help"
)

// Shell is the app on screen: the tview application and the shell around the pages. tview keeps the focus on one
// primitive and gives it the keys; the shell takes its own keys first (Tab, the page numbers, Ctrl+B, ?, q) in
// the application's input capture, and brings the header, the pane and the status bar up to date before each
// draw.
type Shell struct {
	actions *actionList
	App     *tview.Application
	c       *Context

	pages   []Page
	current int // the page on screen

	root    *tview.Pages     // the shell and, laid over it, a dialog or the help
	layout  *tview.Flex      // header, body, status bar
	body    *tview.Flex      // navigation pane, content area
	header  *components.Line // the app's mark and name, the page; on the right, theme and language
	status  *components.Line // the keys that work where the focus is
	pane    *tview.Table     // the pages
	content *tview.Pages     // the page on screen
	toast   *components.Toast

	paneFrame    components.Frame
	contentFrame components.Frame

	help   *components.Dialog // the help, nil while it is closed
	dialog *components.Dialog // a page's dialog, nil while none is open
	back   tview.Primitive    // what gets the focus back when the help or a dialog closes

	width, height int
	paneWidth     int  // the width the pane is laid out with, 0 while it is folded
	paneForced    bool // the user unfolded the pane below paneFoldBelow
	refocusing    bool // the focus is about to leave a pane that just folded

	// Timers, which the tests replace with their own.
	after func(d time.Duration, f func())
	tick  func(d time.Duration, f func()) (stop func())
}

// New builds the shell around the shared state.
func New(c *Context) *Shell {
	th := &c.Theme
	s := &Shell{
		App:     tview.NewApplication(),
		c:       c,
		header:  components.NewLine(th),
		status:  components.NewLine(th),
		pane:    tview.NewTable(),
		content: tview.NewPages(),
		body:    tview.NewFlex(),
		toast:   components.NewToast(th),
	}
	s.after = func(d time.Duration, f func()) { time.AfterFunc(d, func() { s.App.QueueUpdateDraw(f) }) }
	s.tick = s.ticker
	c.changed, c.notify, c.ask = s.refresh, s.notify, s.ask
	c.every = func(d time.Duration, f func()) func() { return s.tick(d, f) }
	// @bodyshell:if agents
	c.queue = func(f func()) { s.App.QueueUpdateDraw(f) }
	c.focus = s.focusOn
	// @bodyshell:end

	// The pane is a one-column table rather than a list: a table gives each row its own style, which marks the
	// current page with the accent colour. The rows are written again before each draw.
	s.pane.SetSelectedFunc(func(row, _ int) { s.open(row, true) })
	s.pane.SetInputCapture(func(event *tcell.EventKey) *tcell.EventKey {
		switch {
		case event.Key() == tcell.KeyRune && event.Rune() == ' ':
			return tcell.NewEventKey(tcell.KeyEnter, 0, tcell.ModNone)
		case event.Key() == tcell.KeyLeft, event.Key() == tcell.KeyRight, event.Key() == tcell.KeyRune:
			return nil // nothing moves sideways in the pane, and its letters are the shell's
		}
		return event
	})
	s.paneFrame = components.Frame{Lead: true, Header: theme.RoleMuted, PadTop: 1, Focused: s.onPane}
	s.paneFrame.Attach(s.pane.Box, th)

	s.pages = Pages(c)
	for i, p := range s.pages {
		s.content.AddPage(p.Title(), p.Body(), true, i == 0)
		// @bodyshell:if agents
		if f, ok := p.(filler); ok {
			s.content.AddPage(p.Title(), f.Layout(), true, i == 0) // its layout in place of its column
		}
		// @bodyshell:end
	}
	s.contentFrame = components.Frame{
		PadTop: 1, PadSide: 1,
		Focused: func() bool { return s.content.HasFocus() || (!s.paneShown() && s.help == nil && s.dialog == nil) },
		Thumb:   func() (int, int) { return s.page().Body().Thumb() },
	}
	s.contentFrame.Attach(s.content.Box, th)

	s.layout = tview.NewFlex().SetDirection(tview.FlexRow).
		AddItem(s.header, 1, 0, false).AddItem(s.body, 0, 1, false).AddItem(s.status, 1, 0, false)
	s.root = tview.NewPages().AddPage(layerShell, s.layout, true, true)

	s.App.SetRoot(s.root, true).SetInputCapture(s.key).SetBeforeDrawFunc(s.beforeDraw).SetAfterDrawFunc(s.afterDraw)
	// tview takes two clicks close in time for a double click, wherever they fall, and its controls do nothing
	// with one: the second of two quick clicks would be lost. Here every click is a click.
	s.App.SetMouseCapture(func(event *tcell.EventMouse, action tview.MouseAction) (*tcell.EventMouse, tview.MouseAction) {
		if action == tview.MouseLeftDoubleClick {
			action = tview.MouseLeftClick
		}
		return event, action
	})
	s.refresh()
	if c.Settings.Pane {
		s.App.SetFocus(s.pane)
	} else {
		s.focusContent(1)
	}
	return s
}

// Pages lists the pages in the pane's order; the keys 1 to 9 open them by this order.
func Pages(c *Context) []Page {
	pages := []Page{newHome(c)}
	// @bodyshell:if agents
	pages = append(pages, newAgentPage(c))
	// @bodyshell:end
	// @bodyshell:if gallery
	pages = append(pages, newGallery(c))
	// @bodyshell:end
	return append(pages, newAppearance(c), newAbout(c))
}

// Run shows the app until the user quits: in the terminal, or on the screen given to App.SetScreen beforehand
// (tcell's simulation screen, in the tests). tview gives the terminal back as it found it (main screen, cursor,
// line mode, colours) when the app ends, on Ctrl+C and after a panic in the interface.
func (s *Shell) Run() error {
	s.App.EnableMouse(true).EnablePaste(true).SetTitle(AppName)
	return s.App.Run()
}

// Stop ends the app, from any goroutine.
func (s *Shell) Stop() { s.App.Stop() }

func (s *Shell) page() Page { return s.pages[s.current] }

// ---------------------------------------------------------------- timers

// ticker calls f at regular times, each call followed by a draw, until stop is called.
func (s *Shell) ticker(d time.Duration, f func()) (stop func()) {
	done := make(chan struct{})
	go func() {
		t := time.NewTicker(d)
		defer t.Stop()
		for {
			select {
			case <-done:
				return
			case <-t.C:
				s.App.QueueUpdateDraw(f)
			}
		}
	}()
	return sync.OnceFunc(func() { close(done) })
}

// notify shows a notification and takes it away after a while.
func (s *Shell) notify(text string, kind components.Kind) {
	id := s.toast.Show(text, kind)
	s.after(components.ToastDuration, func() { s.toast.Expire(id) })
}

// ---------------------------------------------------------------- settings

// refresh brings what does not follow the theme by itself up to date after a change of the settings: the
// backgrounds of tview's containers and the texts of the pages.
func (s *Shell) refresh() {
	background := s.c.Theme.Color(theme.Background)
	for _, box := range []*tview.Box{s.root.Box, s.layout.Box, s.body.Box, s.content.Box, s.pane.Box} {
		box.SetBackgroundColor(background)
	}
	s.paneFrame.Title = s.c.T("pane.title")
	for _, p := range s.pages {
		p.Refresh(s.c)
	}
	if s.actions != nil {
		s.drawActions()
	} else if s.help != nil {
		s.fillHelp()
	}
}

// ---------------------------------------------------------------- focus

// onPane tells whether the navigation pane has the focus.
func (s *Shell) onPane() bool { return s.pane.HasFocus() && s.paneShown() }

func (s *Shell) focusPane() {
	s.pane.Select(s.current, 0)
	s.App.SetFocus(s.pane)
}

// focusContent gives the focus to the page: its first control (dir 1) or its last one (dir -1), or the page
// itself, which then scrolls, when it has no control.
func (s *Shell) focusContent(dir int) {
	controls := s.page().Controls()
	switch {
	case len(controls) == 0:
		s.App.SetFocus(s.page().Body())
	case dir < 0:
		s.App.SetFocus(controls[len(controls)-1])
	default:
		s.App.SetFocus(controls[0])
	}
}

// keepFocusShown gives the focus to the content when the pane that had it is folded.
func (s *Shell) keepFocusShown() {
	if s.pane.HasFocus() && !s.paneShown() {
		s.focusContent(1)
	}
}

// typing tells whether a text field has the focus: q, ? and the digits then go to the field.
func (s *Shell) typing() bool {
	controls := s.page().Controls()
	i := focused(controls)
	return i >= 0 && takesText(controls[i])
}

// tab moves the focus from the pane into the content, then from control to control, then back to the pane.
func (s *Shell) tab(dir int) {
	if s.onPane() {
		s.focusContent(dir)
		return
	}
	controls := s.page().Controls()
	i := focused(controls)
	s.page().Leave(s.setFocus)
	if next := i + dir; i >= 0 && next >= 0 && next < len(controls) {
		s.App.SetFocus(controls[next])
		return
	}
	if s.paneShown() {
		s.focusPane()
		return
	}
	s.focusContent(dir) // the pane is folded: round the controls
}

func (s *Shell) setFocus(p tview.Primitive) { s.App.SetFocus(p) }
// @bodyshell:if agents

// focusOn gives the focus to a control of the page on screen when the page asks for it (Context.Focus), even from
// the pane: behind the help or a dialog, the control gets it once they close.
func (s *Shell) focusOn(p tview.Primitive) {
	if !slices.Contains(s.page().Controls(), p) {
		return
	}
	if s.help != nil || s.dialog != nil {
		s.back = p
		return
	}
	s.App.SetFocus(p)
}
// @bodyshell:end

// open shows page n; with enter the focus goes into its content.
func (s *Shell) open(n int, enter bool) {
	if n != s.current {
		s.page().Leave(s.setFocus)
		s.current = n
		s.content.SwitchToPage(s.page().Title())
		s.page().Body().ScrollTo(0)
	}
	if enter || !s.paneShown() {
		s.focusContent(1)
		return
	}
	s.focusPane()
}

// ---------------------------------------------------------------- pane

func (s *Shell) paneShown() bool {
	return s.c.Settings.Pane && (s.width >= paneFoldBelow || s.paneForced)
}

// paneColumns is the width of the pane: 20 columns at 80 wide and 26 at 120, 0 when it is folded.
func (s *Shell) paneColumns() int {
	if !s.paneShown() {
		return 0
	}
	return max(20, min(26, 20+(s.width-80)*6/40))
}

func (s *Shell) togglePane() {
	switch {
	case s.paneShown():
		s.paneForced = false
		s.c.Change(func(st *settings.Settings) { st.Pane = false })
	case !s.c.Settings.Pane:
		s.paneForced = s.width < paneFoldBelow
		s.c.Change(func(st *settings.Settings) { st.Pane = true })
	default:
		s.paneForced = true // folded by the width alone: unfolded for this run
	}
	s.keepFocusShown()
}

// arrange lays the pane and the content side by side for the size and the settings of the moment.
func (s *Shell) arrange() {
	if width := s.paneColumns(); width != s.paneWidth || s.body.GetItemCount() == 0 {
		s.paneWidth = width
		s.body.Clear()
		if width > 0 {
			s.body.AddItem(s.pane, width, 0, false)
		}
		s.body.AddItem(s.content, 0, 1, false)
	}
	// The pane folded while it had the focus (the terminal got narrower): the focus goes to the content. tview
	// cannot move the focus while it draws, so this waits for the draw to end.
	if s.pane.HasFocus() && !s.paneShown() && !s.refocusing {
		s.refocusing = true
		go s.App.QueueUpdateDraw(func() {
			s.refocusing = false
			s.keepFocusShown()
		})
	}
}

// ---------------------------------------------------------------- dialogs

// ask shows a page's dialog over the screen; done gets the button pressed once the dialog has closed.
func (s *Shell) ask(d *components.Dialog, done func(button int)) {
	s.page().Leave(s.setFocus)
	s.dialog, s.back = d, s.App.GetFocus()
	d.SetDoneFunc(func(button int) {
		s.root.RemovePage(layerDialog)
		s.dialog = nil
		s.App.SetFocus(s.back)
		done(button)
	})
	s.root.AddPage(layerDialog, d, true, true)
	s.App.SetFocus(d)
}

func (s *Shell) openHelp() {
	s.page().Leave(s.setFocus)
	s.help, s.back = components.NewDialog(&s.c.Theme, 76), s.App.GetFocus()
	s.help.SetButtons([]string{""}, 0, false).SetDoneFunc(func(int) { s.closeHelp() })
	s.fillHelp()
	s.root.AddPage(layerHelp, s.help, true, true)
	s.App.SetFocus(s.help)
}

func (s *Shell) closeHelp() {
	s.root.RemovePage(layerHelp)
	s.help = nil
	s.App.SetFocus(s.back)
}

// fillHelp writes the help: every key of the shell.
func (s *Shell) fillHelp() {
	c := s.c
	sym := c.Theme.Sym
	s.help.SetTitle(c.T("help.title")).SetLabels([]string{c.T("dialog.close")}).SetRows([][2]string{
		{sym.UpDown + ", k j", c.T("help.move")},
		{sym.LeftRight, c.T("help.change")},
		{c.T("key.enter") + ", " + c.T("key.space"), c.T("help.open")},
		{"Tab, " + c.T("key.shift_tab"), c.T("help.focus")},
		{"1 " + sym.Ellipsis + " 9", c.T("help.number")},
		{"PgUp, PgDn", c.T("help.scroll")},
		{"Ctrl+B", c.T("help.pane")},
		{c.T("key.esc"), c.T("help.esc")},
		{"?", c.T("help.help")},
		{"q, Ctrl+C", c.T("help.quit")},
		{"Ctrl+P", c.T("action.actions")},
	})
}

// ---------------------------------------------------------------- keys

func isRune(event *tcell.EventKey, r rune) bool {
	return event.Key() == tcell.KeyRune && event.Rune() == r
}

// key takes the shell's keys before tview gives the others to the primitive that has the focus. It returns nil
// for a key it has dealt with.
func (s *Shell) key(event *tcell.EventKey) *tcell.EventKey {
	if event.Key() == tcell.KeyCtrlC {
		return event // tview ends the application
	}
	if s.width < MinWidth || s.height < MinHeight {
		if isRune(event, 'q') {
			s.App.Stop()
		}
		return nil
	}
	if s.actions != nil {
		s.actionKey(event)
		return nil
	}
	if s.help == nil && s.dialog == nil && event.Key() == tcell.KeyCtrlP {
		s.openActions()
		return nil
	}
	if s.help != nil || s.dialog != nil {
		switch {
		case s.help != nil && isRune(event, '?'):
			s.closeHelp()
		case s.help != nil && isRune(event, 'q'):
			s.App.Stop()
		default:
			return event // the dialog's own keys: ← →, Tab, Enter, Space, Esc
		}
		return nil
	}
	s.keepFocusShown()
	// @bodyshell:if agents
	if f, ok := s.page().(filler); ok && f.Layout().HasFocus() {
		if event = f.Key(event); event == nil {
			return nil
		}
	}
	// @bodyshell:end

	body := s.page().Body()
	switch event.Key() {
	case tcell.KeyCtrlB:
		s.togglePane()
		return nil
	case tcell.KeyTab:
		s.tab(1)
		return nil
	case tcell.KeyBacktab:
		s.tab(-1)
		return nil
	case tcell.KeyPgUp:
		body.Page(-1)
		return nil
	case tcell.KeyPgDn:
		body.Page(1)
		return nil
	}

	if event.Key() == tcell.KeyRune && !s.typing() {
		switch r := event.Rune(); {
		case r == 'q':
			s.App.Stop()
			return nil
		case r == '?':
			s.openHelp()
			return nil
		case r >= '1' && r <= '9':
			if n := int(r - '1'); n < len(s.pages) {
				s.open(n, !s.onPane())
			}
			return nil
		case r == 'j':
			event = tcell.NewEventKey(tcell.KeyDown, 0, tcell.ModNone)
		case r == 'k':
			event = tcell.NewEventKey(tcell.KeyUp, 0, tcell.ModNone)
		}
	}
	if s.onPane() {
		return event // the pane's own keys: ↑ ↓, Home, End, Enter, Space
	}

	// The content has the focus.
	controls := s.page().Controls()
	i := focused(controls)
	switch event.Key() {
	case tcell.KeyEscape:
		if i >= 0 && usesEscape(controls[i]) {
			return event // closes the list a dropdown opened
		}
		if s.paneShown() {
			s.page().Leave(s.setFocus)
			s.focusPane()
		}
		return nil
	case tcell.KeyUp, tcell.KeyDown:
		if i < 0 || usesUpDown(controls[i]) {
			return event // scrolls the page, or moves in the list
		}
		step := 1
		if event.Key() == tcell.KeyUp {
			step = -1
		}
		if next := i + step; next >= 0 && next < len(controls) {
			s.App.SetFocus(controls[next])
		}
		return nil
	}
	return event
}

// usesEscape tells whether Esc belongs to a control: an open dropdown closes its list with it.
func usesEscape(p tview.Primitive) bool {
	o, ok := p.(interface{ IsOpen() bool })
	return ok && o.IsOpen()
}

// ---------------------------------------------------------------- drawing

// beforeDraw brings the shell up to date with the size of the terminal, the settings and the focus, just before
// tview draws the primitives. Below the smallest size it draws the message itself and tells tview to draw
// nothing else.
func (s *Shell) beforeDraw(screen tcell.Screen) bool {
	w, h := screen.Size()
	if w != s.width || h != s.height {
		s.width, s.height = w, h
		if w >= paneFoldBelow {
			s.paneForced = false
		}
	}
	s.arrange()
	if w < MinWidth || h < MinHeight {
		s.tooSmall(screen, w, h)
		return true
	}
	s.dress()
	return false
}

// afterDraw lays the notification over the bottom right corner once everything else is drawn.
func (s *Shell) afterDraw(screen tcell.Screen) {
	s.toast.Draw(screen, s.width-3, s.height-3, min(48, s.width-s.paneWidth-4))
}

func (s *Shell) tooSmall(screen tcell.Screen, w, h int) {
	t := s.c.Theme
	screen.HideCursor()
	components.Fill(screen, 0, 0, w, h, t.Text)
	lines := components.Wrap(s.c.Tf("app.too_small", "60 "+t.Sym.Times+" 20"), w)
	top := max(0, (h-len(lines))/2)
	for i, line := range lines {
		components.Print(screen, max(0, (w-components.Width(line))/2), top+i, w, line, t.Text)
	}
}

// dress writes the header, the rows of the pane and the status bar for the state of the moment.
func (s *Shell) dress() {
	c := s.c
	t := c.Theme
	text, muted := theme.RoleText, theme.RoleMuted

	states := c.T(themeKey(c)) + " " + t.Sym.Dot + " " + c.T(languageKey(c.Cat.Lang()))
	if _, ok := s.page().(*appearance); ok {
		states += " " + t.Sym.Dot + " " + c.T(depthKey(c.Depth))
	}
	s.header.Set([]components.Span{
		{Text: " ", Role: text}, {Text: AppMark, Role: theme.RoleFocus}, {Text: " ", Role: text},
		{Text: AppName, Role: theme.RoleTitle}, {Text: "  ", Role: text}, {Text: t.Sym.Separator, Role: muted},
		{Text: "  " + c.T(s.page().Title()), Role: text},
	}, []components.Span{{Text: states + " ", Role: muted}})
	// @bodyshell:if agents

	// A page that fills the content area starts on the row under its top border.
	s.contentFrame.PadTop = 1
	if _, ok := s.page().(filler); ok {
		s.contentFrame.PadTop = 0
	}
	// @bodyshell:end

	// The pane: the cursor's row shows only while the pane has the focus.
	s.pane.SetSelectable(s.onPane(), false).SetSelectedStyle(t.Selected).SetBordersColor(t.Color(theme.Border))
	for i, p := range s.pages {
		pointer, style := " ", t.Text
		if i == s.current {
			pointer, style = t.Sym.Pointer, t.Accent.Bold(true)
		}
		title := components.Cut(c.T(p.Title()), max(0, s.paneWidth-6), t.Sym.Ellipsis)
		fg, bg, attributes := style.Decompose()
		s.pane.SetCell(i, 0, &tview.TableCell{
			Text: tview.Escape(" " + pointer + " " + title), Expansion: 1,
			Style: style, Color: fg, BackgroundColor: bg, Attributes: attributes,
			Clicked: func() bool { s.open(i, true); return true },
		})
	}

	s.status.Set(s.statusSpans(), nil)
}

// hints lists the keys that work where the focus is.
func (s *Shell) hints() []Hint {
	c := s.c
	sym := c.Theme.Sym
	switch {
	case s.help != nil:
		return []Hint{{c.T("key.esc"), c.T("hint.close")}}
	case s.dialog != nil:
		return []Hint{
			{sym.LeftRight, c.T("hint.choose")}, {c.T("key.enter"), c.T("hint.confirm")}, {c.T("key.esc"), c.T("hint.close")},
		}
	}
	var hs []Hint
	typing := false
	if s.onPane() {
		hs = []Hint{{sym.UpDown, c.T("hint.move")}, {c.T("key.enter"), c.T("hint.open")}, {"Tab", c.T("hint.focus")}}
	} else {
		typing = s.typing()
		hs = s.page().Hints(c)
		// @bodyshell:if agents
		if _, ok := s.page().(filler); ok {
			if typing {
				return append(hs, Hint{"Ctrl+C", c.T("hint.quit")})
			}
			return append(hs, Hint{"?", c.T("hint.help")})
		}
		// @bodyshell:end
		if len(hs) == 0 {
			hs = []Hint{{sym.UpDown, c.T("hint.scroll")}}
		}
		esc := slices.ContainsFunc(hs, func(h Hint) bool { return h.Key == c.T("key.esc") })
		hs = append(hs, Hint{"Tab", c.T("hint.focus")})
		if s.paneShown() && !esc {
			hs = append(hs, Hint{c.T("key.esc"), c.T("hint.back")})
		}
	}
	hs = append(hs, Hint{"Ctrl+B", c.T("hint.pane")})
	if typing {
		return append(hs, Hint{"Ctrl+C", c.T("hint.quit")})
	}
	return append(hs, Hint{"?", c.T("hint.help")}, Hint{"q", c.T("hint.quit")})
}

// statusSpans writes the hints that fit in the status bar, always keeping the last ones (help and quit).
func (s *Shell) statusSpans() []components.Span {
	hs := s.hints()
	keep := 2
	if len(hs) > 0 && hs[len(hs)-1].Key == "Ctrl+C" {
		keep = 1
	}
	keep = min(keep, len(hs))
	width := func(h Hint) int { return components.Width(h.Key) + 1 + components.Width(h.Action) }
	used := 1
	for i, h := range hs[len(hs)-keep:] {
		if i > 0 {
			used += 2
		}
		used += width(h)
	}
	shown := make([]Hint, 0, len(hs))
	for _, h := range hs[:len(hs)-keep] {
		if used+width(h)+2 > s.width {
			break
		}
		shown = append(shown, h)
		used += width(h) + 2
	}
	shown = append(shown, hs[len(hs)-keep:]...)

	spans := []components.Span{{Text: " ", Role: theme.RoleText}}
	for i, h := range shown {
		if i > 0 {
			spans = append(spans, components.Span{Text: "  ", Role: theme.RoleText})
		}
		spans = append(spans,
			components.Span{Text: h.Key, Role: theme.RoleKey},
			components.Span{Text: " " + h.Action, Role: theme.RoleMuted})
	}
	return spans
}

// ---------------------------------------------------------------- names shown in the header

func themeKey(c *Context) string {
	if c.Dark() {
		return i18n.Key("state.dark")
	}
	return i18n.Key("state.light")
}

func languageKey(l i18n.Lang) string {
	if l == i18n.FR {
		return i18n.Key("language.fr")
	}
	return i18n.Key("language.en")
}

func depthKey(d theme.Depth) string {
	switch d {
	case theme.TrueColor:
		return i18n.Key("depth.truecolor")
	case theme.ANSI256:
		return i18n.Key("depth.256")
	case theme.ANSI16:
		return i18n.Key("depth.16")
	default:
		return i18n.Key("depth.none")
	}
}
