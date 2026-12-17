package ui

import (
	"slices"
	"strings"
	"time"

	tea "charm.land/bubbletea/v2"
	"charm.land/lipgloss/v2"
	"github.com/charmbracelet/x/ansi"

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

// How long the app waits for the terminal to tell its background before painting its own.
const backgroundWait = 300 * time.Millisecond

type backgroundTimeoutMsg struct{}

type focusArea int

const (
	onPane focusArea = iota
	onContent
)

// Model is the root model: the shell around the pages. It is the tea.Model the program runs.
type Model struct {
	actions *actionList
	c       *Context
	pages   []Page

	current int // the page on screen
	cursor  int // the row of the pane under the cursor
	focus   focusArea
	help    bool

	width, height int
	scroll        int  // the first line of the page in view
	paneForced    bool // the user unfolded the pane below paneFoldBelow
	lastFocus     [3]int
}

// New builds the root model around the shared state.
func New(c *Context) Model {
	return Model{c: c, pages: Pages(), lastFocus: [3]int{-1, -1, -1}}
}

// Pages lists the pages in the pane's order; the keys 1 to 9 open them by this order.
func Pages() []Page {
	pages := []Page{&home{}}
	// @bodyshell:if agents
	pages = append(pages, newAgentPage())
	// @bodyshell:end
	// @bodyshell:if gallery
	pages = append(pages, newGallery())
	// @bodyshell:end
	return append(pages, newAppearance(), &about{})
}

// Init asks the terminal for its background and starts what the pages need.
func (m Model) Init() tea.Cmd {
	cmds := []tea.Cmd{
		tea.RequestBackgroundColor,
		tea.Tick(backgroundWait, func(time.Time) tea.Msg { return backgroundTimeoutMsg{} }),
	}
	for _, p := range m.pages {
		cmds = append(cmds, p.Init(m.c))
	}
	return tea.Batch(cmds...)
}

// Update handles a message and returns the model with what it changed.
func (m Model) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	cmd := m.update(msg)
	return m, cmd
}

func (m *Model) update(msg tea.Msg) tea.Cmd {
	switch msg := msg.(type) {
	case tea.WindowSizeMsg:
		m.width, m.height = msg.Width, msg.Height
		if m.width >= paneFoldBelow {
			m.paneForced = false
		}
		m.keepFocusShown()
		m.fit(false)
		return nil
	case tea.BackgroundColorMsg:
		m.c.SetBackground(msg.IsDark())
		return nil
	case backgroundTimeoutMsg:
		m.c.BackgroundKnown = true
		return nil
	case components.ToastExpiredMsg:
		m.c.Toast.Update(msg)
		return nil
	// @bodyshell:if agents
	case focusRequest:
		if m.page() == msg.page && m.focus == onPane {
			m.focus = onContent
			msg.page.Enter(1)
		}
		return nil
	// @bodyshell:end
	case tea.KeyPressMsg:
		cmd := m.key(msg)
		m.keepFocusShown()
		m.fit(true)
		return cmd
	case tea.MouseClickMsg:
		if m.actions == nil {
			m.click(msg.Mouse())
		}
		m.fit(true)
		return nil
	case tea.MouseWheelMsg:
		if m.actions != nil {
			return nil
		}
		// @bodyshell:if agents
		if _, ok := m.page().(filler); ok {
			return m.page().Update(m.c, msg)
		}
		// @bodyshell:end
		switch msg.Mouse().Button {
		case tea.MouseWheelUp:
			m.scroll -= 3
		case tea.MouseWheelDown:
			m.scroll += 3
		}
		m.fit(false)
		return nil
	}
	cmds := make([]tea.Cmd, 0, len(m.pages))
	for _, p := range m.pages {
		cmds = append(cmds, p.Update(m.c, msg))
	}
	m.fit(false)
	return tea.Batch(cmds...)
}

func (m *Model) page() Page { return m.pages[m.current] }

func (m *Model) key(k tea.KeyPressMsg) tea.Cmd {
	s := k.String()
	if s == "ctrl+c" {
		return tea.Quit
	}
	if m.actions != nil {
		return m.actionKey(k)
	}
	if m.help {
		switch s {
		case "esc", "?", "enter", "space":
			m.help = false
		case "q":
			return tea.Quit
		}
		return nil
	}
	page := m.page()
	if page.Overlay(m.c, m.width, m.height) != "" {
		cmd, _ := page.Key(m.c, k)
		return cmd
	}
	switch s {
	case "ctrl+p":
		m.openActions()
		return nil
	case "ctrl+b":
		return m.togglePane()
	case "tab":
		m.tab(1)
		return nil
	case "shift+tab":
		m.tab(-1)
		return nil
	case "pgup", "pgdown":
		// @bodyshell:if agents
		if _, ok := page.(filler); ok {
			cmd, _ := page.Key(m.c, k)
			return cmd
		}
		// @bodyshell:end
		if s == "pgup" {
			m.scroll -= m.rows()
		} else {
			m.scroll += m.rows()
		}
		return nil
	}
	if !(m.focus == onContent && page.Typing()) {
		switch {
		case s == "q":
			return tea.Quit
		case s == "?":
			m.help = true
			return nil
		case len(s) == 1 && s[0] >= '1' && s[0] <= '9':
			if n := int(s[0] - '1'); n < len(m.pages) {
				m.open(n, m.focus == onContent)
			}
			return nil
		}
	}
	if m.focus == onPane {
		m.paneKey(s)
		return nil
	}
	cmd, handled := page.Key(m.c, k)
	if handled {
		return cmd
	}
	switch s {
	case "esc":
		if m.paneShown() {
			page.Leave()
			m.focus, m.cursor = onPane, m.current
		}
	case "up", "k":
		m.scroll--
	case "down", "j":
		m.scroll++
	case "home":
		m.scroll = 0
	case "end":
		m.scroll = 1 << 30
	}
	return cmd
}

func (m *Model) paneKey(s string) {
	switch s {
	case "up", "k":
		m.cursor = max(0, m.cursor-1)
	case "down", "j":
		m.cursor = min(len(m.pages)-1, m.cursor+1)
	case "home":
		m.cursor = 0
	case "end":
		m.cursor = len(m.pages) - 1
	case "enter", "space":
		m.open(m.cursor, true)
	}
}

// open shows page n; with enter the focus goes into its content.
func (m *Model) open(n int, enter bool) {
	if n != m.current {
		m.page().Leave()
		m.current, m.scroll = n, 0
	}
	m.cursor = n
	if enter {
		m.focus = onContent
		m.page().Enter(1)
	}
}

// tab moves the focus from the pane into the content, then from control to control, then back to the pane.
func (m *Model) tab(dir int) {
	page := m.page()
	if m.focus == onPane {
		m.focus = onContent
		page.Enter(dir)
		return
	}
	if page.Move(dir) {
		return
	}
	page.Leave()
	if m.paneShown() {
		m.focus, m.cursor = onPane, m.current
	} else {
		page.Enter(dir)
	}
}

func (m *Model) togglePane() tea.Cmd {
	switch {
	case m.paneShown():
		m.paneForced = false
		return m.c.Change(func(s *settings.Settings) { s.Pane = false })
	case !m.c.Settings.Pane:
		m.paneForced = m.width < paneFoldBelow
		return m.c.Change(func(s *settings.Settings) { s.Pane = true })
	default:
		m.paneForced = true
		return nil
	}
}

// keepFocusShown gives the focus to the content when the pane is folded.
func (m *Model) keepFocusShown() {
	if m.focus == onPane && !m.paneShown() {
		m.focus = onContent
		m.page().Enter(1)
	}
}

func (m *Model) click(at tea.Mouse) {
	if at.Button != tea.MouseLeft || m.width < MinWidth || m.height < MinHeight {
		return
	}
	if pw := m.paneWidth(); at.X < pw {
		// Header, the pane's top border and its blank row come before the pages.
		if n := at.Y - 3; n >= 0 && n < len(m.pages) {
			m.open(n, true)
		}
	}
}

// fit keeps the scroll inside the page and, after a key, the focused control in view.
func (m *Model) fit(snap bool) {
	if m.width < MinWidth || m.height < MinHeight {
		return
	}
	// @bodyshell:if agents
	if f, ok := m.page().(filler); ok {
		f.Fill(m.c, m.pageWidth(), m.height-4) // lays the page out, so that it scrolls at its present size
		m.scroll = 0
		return
	}
	// @bodyshell:end
	body := m.page().View(m.c, m.pageWidth())
	rows := m.rows()
	focus := [3]int{m.current, body.FocusTop, body.FocusBottom}
	if m.focus != onContent {
		focus[1], focus[2] = -1, -1
	}
	if snap && focus != m.lastFocus && focus[1] >= 0 {
		if focus[2] >= m.scroll+rows {
			m.scroll = focus[2] - rows + 1
		}
		if focus[1] < m.scroll {
			m.scroll = focus[1]
		}
	}
	m.lastFocus = focus
	m.scroll = max(0, min(m.scroll, len(body.Lines)-rows))
}

// ---------------------------------------------------------------- geometry

func (m Model) paneShown() bool {
	return m.c.Settings.Pane && (m.width >= paneFoldBelow || m.paneForced)
}

// paneWidth is 20 columns at 80 wide and 26 at 120, 0 when the pane is folded.
func (m Model) paneWidth() int {
	if !m.paneShown() {
		return 0
	}
	return max(20, min(26, 20+(m.width-80)*6/40))
}

func (m Model) contentWidth() int { return m.width - m.paneWidth() }

// pageWidth is the width a page draws in: the content area without its borders and a space on each side.
func (m Model) pageWidth() int { return m.contentWidth() - 4 }

// rows is the number of page lines in view: the screen without the header, the status bar, the borders and the
// blank row at the top of the content.
func (m Model) rows() int { return m.height - 5 }

// ---------------------------------------------------------------- drawing

// View draws the whole screen.
func (m Model) View() tea.View {
	v := tea.NewView(m.render())
	v.AltScreen = true
	v.MouseMode = tea.MouseModeCellMotion
	v.WindowTitle = AppName
	if m.c.BackgroundKnown {
		v.BackgroundColor, v.ForegroundColor = m.c.Theme.ScreenColors()
	}
	return v
}

func (m Model) render() string {
	if m.width <= 0 || m.height <= 0 {
		return ""
	}
	if m.width < MinWidth || m.height < MinHeight {
		return m.tooSmall()
	}
	t := m.c.Theme
	lines := make([]string, 0, m.height)
	lines = append(lines, m.header())
	lines = append(lines, m.body()...)
	lines = append(lines, m.statusBar())
	screen := strings.Join(lines, "\n")
	if box := m.pages[m.current].Overlay(m.c, m.width-4, m.height-2); box != "" {
		screen = center(screen, box, m.width, m.height)
	}
	if toast := m.c.Toast.View(t, min(48, m.contentWidth()-4)); toast != "" {
		x := m.width - lipgloss.Width(toast) - 2
		y := m.height - 2 - lipgloss.Height(toast)
		screen = overlay(screen, toast, x, y)
	}
	if m.help {
		screen = center(screen, m.helpView(), m.width, m.height)
	} else if m.actions != nil {
		screen = center(screen, m.actionView(), m.width, m.height)
	}
	return screen
}

func (m Model) tooSmall() string {
	t := m.c.Theme
	size := "60 " + t.Sym.Times + " 20"
	lines := components.Style(components.Wrap(m.c.Tf("app.too_small", size), m.width), t.Text)
	return lipgloss.Place(m.width, m.height, lipgloss.Center, lipgloss.Center, strings.Join(lines, "\n"))
}

func (m Model) header() string {
	t := m.c.Theme
	page := m.pages[m.current]
	left := " " + t.Focus.Render(AppMark) + " " + t.Bold.Render(AppName) + "  " +
		t.Muted.Render(t.Sym.Separator) + "  " + t.Text.Render(m.c.T(page.Title()))
	states := []string{m.c.T(themeKey(m.c)), m.c.T(languageKey(m.c.Cat.Lang()))}
	if _, ok := page.(*appearance); ok {
		states = append(states, m.c.T(depthKey(m.c.Depth)))
	}
	right := t.Muted.Render(strings.Join(states, " "+t.Sym.Dot+" ")) + " "
	if components.Width(left)+components.Width(right)+1 > m.width {
		return components.Pad(left, m.width)
	}
	return components.Pad(left, m.width-components.Width(right)) + right
}

func (m Model) body() []string {
	h := m.height - 2
	var pane []string
	if pw := m.paneWidth(); pw > 0 {
		pane = m.paneView(pw, h)
	}
	content := m.contentView(m.contentWidth(), h)
	if pane == nil {
		return content
	}
	out := make([]string, h)
	for i := range out {
		out[i] = pane[i] + content[i]
	}
	return out
}

func (m Model) border(focused bool) lipgloss.Style {
	if focused {
		return m.c.Theme.BorderFocus
	}
	return m.c.Theme.Border
}

func (m Model) paneView(w, h int) []string {
	t := m.c.Theme
	inner := w - 2
	rows := []string{""}
	for i, p := range m.pages {
		pointer := " "
		if i == m.current {
			pointer = t.Sym.Pointer
		}
		text := " " + pointer + " " + components.Cut(m.c.T(p.Title()), inner-4, t.Sym.Ellipsis)
		switch {
		case m.focus == onPane && i == m.cursor:
			rows = append(rows, t.Selected.Render(components.Pad(text, inner)))
		case i == m.current:
			rows = append(rows, t.Accent.Bold(true).Render(text))
		default:
			rows = append(rows, t.Text.Render(text))
		}
	}
	f := components.Frame{Title: m.c.T("pane.title"), Lead: true, Border: m.border(m.focus == onPane), Header: t.Muted}
	return f.Render(t.Sym, rows, w, h)
}

func (m Model) contentView(w, h int) []string {
	t := m.c.Theme
	// @bodyshell:if agents
	if f, ok := m.pages[m.current].(filler); ok {
		lines := f.Fill(m.c, w-4, h-2)
		rows := make([]string, h-2)
		for i := range rows {
			line := ""
			if i < len(lines) {
				line = lines[i]
			}
			rows[i] = " " + components.Pad(line, w-4)
		}
		return components.Frame{Border: m.border(m.focus == onContent)}.Render(t.Sym, rows, w, h)
	}
	// @bodyshell:end
	body := m.pages[m.current].View(m.c, w-4)
	rows := h - 3
	lines := make([]string, 1, rows+1)
	for i := range rows {
		line := ""
		if n := m.scroll + i; n < len(body.Lines) {
			line = body.Lines[n]
		}
		lines = append(lines, " "+components.Pad(line, w-4))
	}
	f := components.Frame{Border: m.border(m.focus == onContent)}
	if total := len(body.Lines); total > rows && rows > 0 {
		size := max(1, rows*rows/total)
		pos := m.scroll * (rows - size) / (total - rows)
		f.Thumb = [2]int{1 + pos, 1 + pos + size}
	}
	return f.Render(t.Sym, lines, w, h)
}

func (m Model) hints() []Hint {
	c := m.c
	sym := c.Theme.Sym
	if m.help {
		return []Hint{{c.T("key.esc"), c.T("hint.close")}}
	}
	page := m.pages[m.current]
	if page.Overlay(c, m.width, m.height) != "" {
		return []Hint{{sym.LeftRight, c.T("hint.choose")}, {c.T("key.enter"), c.T("hint.confirm")}, {c.T("key.esc"), c.T("hint.close")}}
	}
	var hs []Hint
	typing := false
	if m.focus == onPane {
		hs = []Hint{{sym.UpDown, c.T("hint.move")}, {c.T("key.enter"), c.T("hint.open")}, {"Tab", c.T("hint.focus")}}
	} else {
		typing = page.Typing()
		hs = page.Hints(c)
		// @bodyshell:if agents
		if o, ok := page.(hintsOwner); ok && o.OwnsHints() {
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
		if m.paneShown() && !esc {
			hs = append(hs, Hint{c.T("key.esc"), c.T("hint.back")})
		}
	}
	hs = append(hs, Hint{"Ctrl+B", c.T("hint.pane")})
	if typing {
		return append(hs, Hint{"Ctrl+C", c.T("hint.quit")})
	}
	return append(hs, Hint{"?", c.T("hint.help")}, Hint{"q", c.T("hint.quit")})
}

// statusBar shows the hints that fit, always keeping the last ones (help and quit).
func (m Model) statusBar() string {
	t := m.c.Theme
	hs := m.hints()
	draw := func(h Hint) string { return t.Key.Render(h.Key) + " " + t.Muted.Render(h.Action) }
	keep := 2
	if len(hs) > 0 && hs[len(hs)-1].Key == "Ctrl+C" {
		keep = 1
	}
	keep = min(keep, len(hs))
	tail := make([]string, 0, keep)
	for _, h := range hs[len(hs)-keep:] {
		tail = append(tail, draw(h))
	}
	used := 1 + components.Width(strings.Join(tail, "  "))
	var head []string
	for _, h := range hs[:len(hs)-keep] {
		d := draw(h)
		if used+components.Width(d)+2 > m.width {
			break
		}
		head = append(head, d)
		used += components.Width(d) + 2
	}
	return components.Pad(" "+strings.Join(append(head, tail...), "  "), m.width)
}

func (m Model) helpView() string {
	c := m.c
	sym := c.Theme.Sym
	d := components.Dialog{
		Title: c.T("help.title"),
		Rows: [][2]string{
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
		},
		Buttons: []string{c.T("dialog.close")},
	}
	d.Show(0)
	return d.View(c.Theme, min(m.width-4, 76), m.height-2)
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

// ---------------------------------------------------------------- layers

// center lays a box in the middle of the screen.
func center(screen, box string, w, h int) string {
	return overlay(screen, box, (w-lipgloss.Width(box))/2, (h-lipgloss.Height(box))/2)
}

// overlay lays a box over the screen at column x, line y, keeping what is around it.
func overlay(screen, box string, x, y int) string {
	lines := strings.Split(screen, "\n")
	x = max(0, x)
	for i, b := range strings.Split(box, "\n") {
		row := y + i
		if row < 0 || row >= len(lines) {
			continue
		}
		line := lines[row]
		left := components.Pad(ansi.Truncate(line, x, ""), x)
		right := ansi.TruncateLeft(line, x+ansi.StringWidth(b), "")
		lines[row] = left + ansi.ResetStyle + b + ansi.ResetStyle + right
	}
	return strings.Join(lines, "\n")
}
