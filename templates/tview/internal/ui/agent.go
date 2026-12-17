package ui

import (
	"slices"
	"strings"
	"time"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/agent"
	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
)

// agentPage is the Agent page: the conversation on top, which scrolls, and the composer pinned to the bottom under a
// rule, with the status line. It keeps the conversation as plain data and changes it with agent.Apply as the
// source's events arrive; the source is the demo's player until an app plugs its own agent in (see newAgentPage).
//
// Its parts take the focus as tview primitives: the composer, the conversation, and the approval waiting for an
// answer, which takes the focus when it comes. The page lays them out itself (agentLayout) rather than in a column,
// and takes Tab, PgUp, PgDn and Esc before the shell (Key).
type agentPage struct {
	basePage // an empty column: the content area shows the page's layout instead
	c        *Context

	conv     agent.Conversation
	view     *agent.ConversationView
	composer *agent.Composer
	approval *agent.Approval
	layout   *agentLayout

	source  agent.Source
	clock   agent.Clock
	ticking bool // a redraw is due in a second
}

// newAgentPage makes the page with the demo as its source. To plug a real agent in, give the page another
// agent.Source here: p.use(agent.RealClock{Queue: c.Queue}, yourSource).
func newAgentPage(c *Context) *agentPage {
	p := &agentPage{basePage: basePage{body: components.NewScroll(&c.Theme)}, c: c}
	// @bodyshell-example approval
	p.approval = agent.NewApproval(p.answer)
	// @bodyshell-example-end
	// @bodyshell-example conversation, message, streaming, reasoning, plan, tool-call, diff, code-block
	p.view = agent.NewConversationView(&p.conv, p.look, p.approval)
	// @bodyshell-example-end
	// @bodyshell-example composer
	p.composer = agent.NewComposer(p.look, func() agent.State { return p.conv.State }, p.send)
	// @bodyshell-example-end
	p.layout = &agentLayout{Box: tview.NewBox(), p: p}
	p.use(agent.RealClock{Queue: c.Queue}, nil)
	return p
}

// use puts the page on a clock with a source (nil: the demo's player on that clock). The tests give it a manual
// clock.
func (p *agentPage) use(clock agent.Clock, source agent.Source) {
	// @bodyshell-example agent-demo
	if source == nil {
		source = agent.NewPlayer(clock)
	}
	// @bodyshell-example-end
	p.clock, p.source = clock, source
	source.Listen(p.apply)
}

func (*agentPage) Title() string { return i18n.Key("page.agent") }

// Layout is what the content area shows: the conversation over the composer.
func (p *agentPage) Layout() tview.Primitive { return p.layout }

// Controls are the parts that take the focus: the approval waiting for an answer first, so that it gets the focus
// when the page is entered, then the composer and the conversation.
func (p *agentPage) Controls() []tview.Primitive {
	if p.pending() {
		return []tview.Primitive{p.approval, p.composer, p.view}
	}
	return []tview.Primitive{p.composer, p.view}
}

// Refresh has nothing to write: the parts read the texts and the theme of the moment when they draw.
func (*agentPage) Refresh(*Context) {}

func (p *agentPage) look() agent.Look {
	return agent.Look{Theme: p.c.Theme, Cat: p.c.Cat, Now: p.clock.Now()}
}

func (p *agentPage) pending() bool {
	_, ok := p.conv.Pending()
	return ok
}

// Hints are every key of the part that has the focus; the shell adds only the help, or Ctrl+C while a message is
// written.
func (p *agentPage) Hints(c *Context) []Hint {
	sym := c.Theme.Sym
	enter, esc := c.T("key.enter"), c.T("key.esc")
	pane := Hint{"Ctrl+B", c.T("hint.pane")}
	switch {
	case p.approval.HasFocus():
		return []Hint{{sym.LeftRight, c.T("hint.choose")}, {enter, c.T("hint.answer")}, {"y", c.T("hint.once")},
			{"a", c.T("hint.always")}, {"n", c.T("hint.deny")}}
	case p.view.HasFocus():
		return []Hint{{sym.UpDown, c.T("hint.move")}, {enter, c.T("hint.fold")}, {"PgUp PgDn", c.T("hint.scroll")},
			{c.T("key.end"), c.T("hint.latest")}, pane, {"Tab", c.T("hint.composer")}}
	case p.conv.State.Busy():
		return []Hint{{esc, c.T("hint.stop")}, {"Tab", c.T("hint.conversation")}, {"PgUp PgDn", c.T("hint.scroll")}, pane}
	}
	return []Hint{{enter, c.T("hint.send")}, {"Ctrl+J", c.T("hint.newline")}, {"Tab", c.T("hint.conversation")}, pane}
}

// Key takes the page's keys before the shell's own, while the page has the focus: Tab and Shift+Tab go round the
// composer, the conversation and the approval waiting for an answer (they never leave the page; Esc does), PgUp and
// PgDn scroll the conversation from anywhere, and Esc stops the answer from the composer or the approval. It
// returns nil for a key it has dealt with.
func (p *agentPage) Key(event *tcell.EventKey) *tcell.EventKey {
	switch event.Key() {
	case tcell.KeyTab:
		p.cycle(1)
	case tcell.KeyBacktab:
		p.cycle(-1)
	case tcell.KeyPgUp:
		p.view.Page(-1)
	case tcell.KeyPgDn:
		p.view.Page(1)
	case tcell.KeyEscape:
		if !p.approval.HasFocus() && !(p.composer.HasFocus() && p.conv.State.Busy()) {
			return event // the shell's rule: back to the pane
		}
		p.stop()
	default:
		return event
	}
	return nil
}

// cycle moves the focus to the next part (dir 1) or the previous one (dir -1), round the page.
func (p *agentPage) cycle(dir int) {
	parts := []tview.Primitive{p.composer, p.view}
	if p.pending() {
		parts = append(parts, p.approval)
	}
	i := max(0, slices.IndexFunc(parts, func(part tview.Primitive) bool { return part.HasFocus() }))
	p.c.Focus(parts[(i+dir+len(parts))%len(parts)])
}

// send adds the message to the conversation and asks the source for an answer.
func (p *agentPage) send(text string) {
	if strings.TrimSpace(text) == "" || p.conv.State.Busy() {
		return
	}
	p.view.End()
	p.apply(agent.Message{Who: agent.You, Text: text})
	p.source.Send(text)
}

// stop ends the answer in progress at once and tells the source.
func (p *agentPage) stop() {
	if !p.conv.State.Busy() {
		return
	}
	p.apply(agent.Stopped{})
	p.source.Stop()
}

// answer gives the person's answer to the approval, and the focus back to the composer.
func (p *agentPage) answer(a agent.Answer) {
	call, ok := p.conv.Pending()
	if !ok {
		return
	}
	p.conv = agent.Respond(p.conv, call.ID, a, p.clock.Now())
	p.c.Focus(p.composer)
	p.source.Answer(call.ID, a)
}

// apply changes the conversation by an event, and the page around it: the approval takes the focus when it comes,
// the composer takes it back when the turn ends.
func (p *agentPage) apply(e agent.Event) {
	busy := p.conv.State.Busy()
	// @bodyshell-example agent-model
	p.conv = agent.Apply(p.conv, e, p.clock.Now())
	// @bodyshell-example-end
	if _, usage := e.(agent.Usage); !usage {
		p.view.Arrived()
	}
	if ask, ok := e.(agent.Ask); ok {
		if call, found := p.conv.Call(ask.ID); found && call.Answer == agent.AllowAlways {
			p.source.Answer(ask.ID, agent.AllowAlways)
		} else if found && call.Pending() {
			p.approval.Choice = 0
			p.c.Focus(p.approval)
		}
	}
	switch {
	case !busy && p.conv.State.Busy():
		p.tick()
	case busy && !p.conv.State.Busy() && p.layout.HasFocus():
		p.c.Focus(p.composer)
	}
}

// tick asks for a redraw in a second while the agent answers, for "Thinking… 3 s" and the running tools.
func (p *agentPage) tick() {
	if p.ticking || !p.conv.State.Busy() {
		return
	}
	p.ticking = true
	p.clock.After(time.Second, func() {
		p.ticking = false
		p.tick()
	})
}

// agentLayout lays the Agent page out in the content area: the conversation takes the room on top, then come the
// rule, the composer (one line, growing to five) and the status line, two columns in. It hands the keys, a pasted
// text and the clicks to its parts.
type agentLayout struct {
	*tview.Box
	p *agentPage
}

// Draw draws the parts in their places.
func (l *agentLayout) Draw(screen tcell.Screen) {
	x, y, w, h := l.GetRect()
	if w <= 0 || h <= 0 {
		return
	}
	p := l.p
	t := p.c.Theme
	components.Fill(screen, x, y, w, h, t.Text)
	rows := max(1, min(p.composer.Height(w), h-3))
	conv := max(0, h-2-rows)
	p.view.SetRect(x, y, w, conv)
	p.view.Draw(screen)
	for col := x; col < x+w; col++ {
		screen.SetContent(col, y+conv, t.Sym.Horizontal, nil, t.Border)
	}
	p.composer.SetRect(x, y+conv+1, w, rows)
	p.composer.Draw(screen)
	// @bodyshell-example status-line
	agent.StatusLine(p.look(), p.source.Model(), p.conv, w-2).Draw(screen, x+2, y+h-1, w-2)
	// @bodyshell-example-end
}

func (l *agentLayout) parts() []tview.Primitive {
	return []tview.Primitive{l.p.composer, l.p.view, l.p.approval}
}

// Focus gives the focus to the first part that takes it.
func (l *agentLayout) Focus(delegate func(p tview.Primitive)) { delegate(l.p.Controls()[0]) }

// HasFocus tells whether a part has the focus.
func (l *agentLayout) HasFocus() bool {
	return slices.ContainsFunc(l.parts(), func(p tview.Primitive) bool { return p.HasFocus() })
}

func (l *agentLayout) focused() tview.Primitive {
	for _, p := range l.parts() {
		if p.HasFocus() {
			return p
		}
	}
	return nil
}

// InputHandler gives the keys to the part that has the focus.
func (l *agentLayout) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	return l.WrapInputHandler(func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
		if p := l.focused(); p != nil {
			if handler := p.InputHandler(); handler != nil {
				handler(event, setFocus)
			}
		}
	})
}

// PasteHandler gives a pasted text to the part that has the focus.
func (l *agentLayout) PasteHandler() func(text string, setFocus func(p tview.Primitive)) {
	return l.WrapPasteHandler(func(text string, setFocus func(p tview.Primitive)) {
		if p := l.focused(); p != nil {
			if handler := p.PasteHandler(); handler != nil {
				handler(text, setFocus)
			}
		}
	})
}

// MouseHandler gives the wheel and the clicks to the conversation and the composer.
func (l *agentLayout) MouseHandler() func(tview.MouseAction, *tcell.EventMouse, func(tview.Primitive)) (bool, tview.Primitive) {
	return l.WrapMouseHandler(func(
		action tview.MouseAction, event *tcell.EventMouse, setFocus func(p tview.Primitive),
	) (consumed bool, capture tview.Primitive) {
		if !l.InRect(event.Position()) {
			return false, nil
		}
		for _, part := range []tview.Primitive{l.p.view, l.p.composer} {
			if consumed, capture = part.MouseHandler()(action, event, setFocus); consumed {
				return consumed, capture
			}
		}
		return false, nil
	})
}

func (p *agentPage) actions(c *Context, a *actionList) {
	state := p.conv.State
	count := len(p.conv.Turns)
	busy := state.Busy()
	scope := c.T("action.item")
	cursor := p.view.Cursor
	valid := func() bool { return count == len(p.conv.Turns) && p.conv.State == state && p.view.Cursor == cursor }
	add := func(label, key string, run func()) { a.rows = append(a.rows, actionRow{scope, label, key, valid, run}) }
	switch {
	case p.approval.HasFocus():
		for _, choice := range []struct {
			name, key string
			answer    agent.Answer
		}{{c.T("action.allow"), "y", agent.AllowOnce}, {c.T("action.always"), "a", agent.AllowAlways}, {c.T("action.deny"), "n", agent.Deny}} {
			add(choice.name, choice.key, func() { p.answer(choice.answer) })
		}
	case p.view.HasFocus():
		add(c.T("action.fold"), "Enter", func() { p.view.InputHandler()(tcell.NewEventKey(tcell.KeyEnter, 0, 0), c.Focus) })
		a.rows[len(a.rows)-1].valid = func() bool { return valid() && cursor.Turn >= 0 }
		add(c.T("action.latest"), "End", func() { p.view.End() })
	case !busy:
		add(c.T("hint.send"), "Enter", func() { p.composer.InputHandler()(tcell.NewEventKey(tcell.KeyEnter, 0, 0), c.Focus) })
		a.rows[len(a.rows)-1].valid = func() bool { return valid() && strings.TrimSpace(p.composer.GetText()) != "" }
		add(c.T("hint.newline"), "Ctrl+J", func() { p.composer.InputHandler()(tcell.NewEventKey(tcell.KeyCtrlJ, 0, 0), c.Focus) })
		add(c.T("action.recall"), "Up", func() { p.composer.InputHandler()(tcell.NewEventKey(tcell.KeyUp, 0, 0), c.Focus) })
	}
	scope = c.T("action.page")
	if busy {
		add(c.T("hint.stop"), "Esc", func() { p.stop() })
		if _, ok := p.source.(*agent.Player); !ok {
			return
		}
		add(c.T("action.failure"), "", func() { p.source.Stop(); p.apply(agent.Error{Message: c.T("action.offline")}) })
	} else if state == agent.StateStopped || state == agent.StateError {
		player, ok := p.source.(*agent.Player)
		if !ok {
			return
		}
		add(c.T("action.resume"), "", func() {
			p.view.End()
			p.conv.State = agent.StateThinking
			p.tick()
			player.Resume()
		})
	}
}
