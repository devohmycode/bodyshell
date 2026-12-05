package ui

import (
	tea "charm.land/bubbletea/v2"
)

// Page is one page of the app. The root model holds the pages, draws the one on screen inside the content area and
// gives it the keys while the content has the focus.
type Page interface {
	// Title is the key of the page's name, in the pane and the header.
	Title() string
	// Init starts what the page needs at launch (a timer, a blinking cursor).
	Init(c *Context) tea.Cmd
	// Update gets every message that is not a key, whichever page is on screen.
	Update(c *Context, msg tea.Msg) tea.Cmd
	// Key handles a key while the content has the focus; handled false lets the shell use it (↑ ↓ scroll, Esc goes
	// back to the pane). While Overlay is not empty, every key comes here.
	Key(c *Context, k tea.KeyPressMsg) (cmd tea.Cmd, handled bool)
	// View draws the page width cells wide; the shell scrolls it.
	View(c *Context, width int) Body
	// Enter gives the page the focus, on its first control (dir 1) or its last one (dir -1).
	Enter(dir int)
	// Move takes the focus to the next (1) or previous (-1) control; false when there is none left, and the focus
	// goes back to the pane.
	Move(dir int) bool
	// Leave takes the focus away from the page.
	Leave()
	// Hints are the keys of the focused control, for the status bar.
	Hints(c *Context) []Hint
	// Typing tells whether a text field has the focus: q, ? and the digits then go to the field.
	Typing() bool
	// Overlay is a dialog drawn over the screen, "" when none is open.
	Overlay(c *Context, width, height int) string
}

// Body is a page as drawn: its lines, and the lines of the focused control (FocusTop to FocusBottom, -1 when no
// control has the focus), which the shell keeps in view.
type Body struct {
	Lines       []string
	FocusTop    int
	FocusBottom int
}

// Hint is a key and its action, in the status bar.
type Hint struct {
	Key    string
	Action string
}

// @bodyshell:if agents
// filler is a page that lays out the whole content area itself, as the Agent page does with its conversation and
// its composer: the shell gives it all the rows of the area, draws no blank row above them and does not scroll it;
// PgUp, PgDn and the mouse wheel go to the page.
type filler interface {
	Fill(c *Context, width, height int) []string
}

// hintsOwner is a page that lists every key of its focused part itself: the shell adds only the help key, or
// Ctrl+C while a field takes the keys.
type hintsOwner interface {
	OwnsHints() bool
}

// focusRequest asks the shell to give the focus to a page's content when that page is on screen: a question that
// needs an answer takes the focus when it comes.
type focusRequest struct{ page Page }

// @bodyshell:end
// basePage gives a page without controls the methods it does not need.
type basePage struct{}

func (basePage) Init(*Context) tea.Cmd                         { return nil }
func (basePage) Update(*Context, tea.Msg) tea.Cmd              { return nil }
func (basePage) Key(*Context, tea.KeyPressMsg) (tea.Cmd, bool) { return nil, false }
func (basePage) Enter(int)                                     {}
func (basePage) Move(int) bool                                 { return false }
func (basePage) Leave()                                        {}
func (basePage) Hints(*Context) []Hint                         { return nil }
func (basePage) Typing() bool                                  { return false }
func (basePage) Overlay(*Context, int, int) string             { return "" }

// focusIndex moves a focus index among n controls; -1 is "no focus". It returns false when it leaves them.
func focusIndex(i *int, n, dir int) bool {
	next := *i + dir
	if next < 0 || next >= n {
		return false
	}
	*i = next
	return true
}

// enterIndex puts a focus index on the first (dir 1) or last (dir -1) of n controls.
func enterIndex(i *int, n, dir int) {
	if dir < 0 {
		*i = n - 1
	} else {
		*i = 0
	}
}
