package ui

import (
	"strconv"
	"strings"

	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/components"
	"bodyshell/internal/settings"
)

// Keep the target and order fixed while the agent continues to stream.
type actionList struct {
	query   string
	index   int
	rows    []actionRow
	message string
}

type actionRow struct {
	scope, label, key string
	valid             func() bool
	run               func(*Model) tea.Cmd
}

func (a *actionList) hits() []actionRow {
	var hits []actionRow
	for _, row := range a.rows {
		text := strings.ToLower(row.label + " " + row.key + " " + row.scope)
		match := true
		for _, word := range strings.Fields(strings.ToLower(a.query)) {
			if !strings.Contains(text, word) {
				match = false
				break
			}
		}
		if match {
			hits = append(hits, row)
		}
	}
	return hits
}

func (a *actionList) update(key, text string) *actionRow {
	rows := a.hits()
	a.message = ""
	switch key {
	case "enter":
		if len(rows) > 0 {
			return &rows[a.index]
		}
	case "up", "down":
		if len(rows) > 0 {
			d := 1
			if key == "up" {
				d = -1
			}
			a.index = (a.index + d + len(rows)) % len(rows)
		}
	case "backspace":
		if q := []rune(a.query); len(q) > 0 {
			a.query = string(q[:len(q)-1])
		}
		a.index = 0
	default:
		if text != "" {
			a.query += text
			a.index = 0
		}
	}
	return nil
}

func (a *actionList) display(c *Context, large bool) [][2]string {
	hits := a.hits()
	n := 8
	if large {
		n = 16
	}
	query := []rune(a.query)
	rows := [][2]string{{"> " + string(query[max(0, len(query)-30):]), strconv.Itoa(len(hits))}}
	if len(hits) == 0 {
		return append(rows, [2]string{c.T("action.empty"), ""})
	}
	first := max(0, a.index-n+1)
	scope := ""
	for i := first; i < min(len(hits), first+n); i++ {
		e := hits[i]
		if large && scope != e.scope {
			scope = e.scope
			rows = append(rows, [2]string{scope, ""})
		}
		prefix := "  "
		if i == a.index {
			prefix = "> "
		}
		key := e.key
		if e.valid != nil && !e.valid() {
			key = c.T("action.unavailable")
		}
		rows = append(rows, [2]string{prefix + e.label, key})
	}
	return append(rows, [2]string{hits[a.index].scope, a.message})
}

func (s *Model) openActions() {
	a := &actionList{}
	s.actions = a
	c := s.c
	add := func(scope, label, key string, run func(*Model) tea.Cmd) {
		a.rows = append(a.rows, actionRow{scope, label, key, nil, run})
	}

	if s.focus == onPane {
		cursor := s.cursor
		if cursor >= 0 && cursor < len(s.pages) {
			add(c.T("action.item"), c.T("action.open")+" "+c.T(s.pages[cursor].Title()), c.T("key.enter"), func(s *Model) tea.Cmd { s.open(cursor, true); return nil })
		}
	}
	// @bodyshell:if agents
	if p, ok := s.page().(*agentPage); ok && s.focus == onContent {
		p.actions(c, a)
	}
	// @bodyshell:end
	add(c.T("action.page"), c.T("action.focus"), "Tab", func(s *Model) tea.Cmd { s.tab(1); return nil })
	add(c.T("action.app"), c.T("action.quit"), "Ctrl+C", func(s *Model) tea.Cmd { return tea.Quit })
	for i, page := range s.pages {
		add(c.T("action.app"), c.T(page.Title()), strconv.Itoa(i+1), func(s *Model) tea.Cmd { s.open(i, true); return nil })
	}
	add(c.T("action.app"), c.T("help.pane"), "Ctrl+B", func(s *Model) tea.Cmd { return s.togglePane() })
	add(c.T("action.app"), c.T("appearance.theme"), "", func(s *Model) tea.Cmd {
		return c.Change(func(st *settings.Settings) {
			options := themeChoices
			for i, option := range options {
				if option[0] == st.Theme {
					st.Theme = options[(i+1)%len(options)][0]
					break
				}
			}
		})
	})
	add(c.T("action.app"), c.T("appearance.language"), "", func(s *Model) tea.Cmd {
		return c.Change(func(st *settings.Settings) {
			options := languageChoices
			for i, option := range options {
				if option[0] == st.Language {
					st.Language = options[(i+1)%len(options)][0]
					break
				}
			}
		})
	})
	add(c.T("action.app"), c.T("help.help"), "?", func(s *Model) tea.Cmd { s.help = true; return nil })
}

func (s Model) actionView() string {
	d := components.Dialog{Title: s.c.T("action.actions"), Rows: s.actions.display(s.c, s.width >= 120 && s.height >= 40), Buttons: []string{s.c.T("dialog.close")}}
	d.Show(0)
	return d.View(s.c.Theme, min(s.width-4, 76), s.height-2)
}

func (s *Model) actionKey(k tea.KeyPressMsg) tea.Cmd {
	if k.String() == "esc" {
		s.actions = nil
		return nil
	}
	if row := s.actions.update(k.String(), k.Text); row != nil {
		if row.valid != nil && !row.valid() {
			s.actions.message = s.c.T("action.unavailable")
			return nil
		}
		s.actions = nil
		return row.run(s)
	}
	return nil
}
