package ui

import (
	"slices"
	"strings"
	"time"

	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/agent"
	"bodyshell/internal/i18n"
)

// The parts of the Agent page that take the focus, in the order of Tab.
const (
	partComposer = iota
	partConversation
	partApproval
)

// agentTick redraws the page every second while the agent answers, for "Thinking… 3 s" and running tools.
type agentTick struct{}

// agentPage is the Agent page: the conversation on top, which scrolls, and the composer pinned to the bottom.
// It keeps the conversation as plain data and changes it with agent.Apply as the source's events arrive; the
// source is the demo's player until an app plugs its own agent in (see newAgentPage).
type agentPage struct {
	conv     agent.Conversation
	view     agent.ConversationView
	composer agent.Composer
	source   agent.Source
	clock    agent.Clock

	focus   int       // the part with the focus, -1 when the page does not have it
	cursor  agent.Ref // the block under the conversation's cursor
	choice  int       // the choice under the approval's cursor
	history []string  // the messages sent, for ↑ in an empty composer
	ticking bool

	// The size of the last layout, for scrolling between two draws.
	width, convHeight, total int
}

// newAgentPage makes the page with the demo as its source. To plug a real agent in, give the page another
// agent.Source here.
func newAgentPage() *agentPage { return newAgentPageOn(agent.RealClock{}, nil) }

// newAgentPageOn makes the page on a clock, with a source (nil: the demo's player on that clock).
func newAgentPageOn(clock agent.Clock, source agent.Source) *agentPage {
	// @bodyshell-example agent-demo
	if source == nil {
		source = agent.NewPlayer(clock)
	}
	// @bodyshell-example-end
	return &agentPage{
		view: agent.NewConversationView(), composer: agent.NewComposer(), source: source, clock: clock,
		focus: -1, cursor: agent.Ref{Turn: -1, Block: -1},
	}
}

func (*agentPage) Title() string                     { return i18n.Key("page.agent") }
func (*agentPage) Init(*Context) tea.Cmd             { return nil }
func (*agentPage) Overlay(*Context, int, int) string { return "" }
func (*agentPage) OwnsHints() bool                   { return true }
func (*agentPage) View(*Context, int) Body           { return Body{FocusTop: -1, FocusBottom: -1} }
func (p *agentPage) Typing() bool                    { return p.focus == partComposer && !p.conv.State.Busy() }
func (p *agentPage) look(c *Context) agent.Look {
	return agent.Look{Theme: c.Theme, Cat: c.Cat, Now: p.clock.Now()}
}

// Enter gives the page the focus: the approval waiting for an answer, else the composer (the conversation with
// Shift+Tab).
func (p *agentPage) Enter(dir int) {
	switch {
	case p.pending():
		p.setFocus(partApproval)
	case dir < 0:
		p.setFocus(partConversation)
	default:
		p.setFocus(partComposer)
	}
}

// Move goes round the composer, the conversation and the approval waiting for an answer; Tab never leaves the
// page, Esc does.
func (p *agentPage) Move(dir int) bool {
	parts := []int{partComposer, partConversation}
	if p.pending() {
		parts = append(parts, partApproval)
	}
	i := max(0, slices.Index(parts, p.focus))
	p.setFocus(parts[(i+dir+len(parts))%len(parts)])
	return true
}

func (p *agentPage) Leave() {
	p.focus = -1
	p.composer.Blur()
}

func (p *agentPage) setFocus(part int) {
	p.focus = part
	if part == partComposer && !p.conv.State.Busy() {
		p.composer.Focus()
	} else {
		p.composer.Blur()
	}
	if part == partConversation && !slices.Contains(p.conv.Foldables(), p.cursor) {
		p.cursor = agent.Ref{Turn: -1, Block: -1}
		if refs := p.conv.Foldables(); len(refs) > 0 {
			p.cursor = refs[len(refs)-1]
		}
	}
}

func (p *agentPage) pending() bool {
	_, ok := p.conv.Pending()
	return ok
}

func (p *agentPage) Hints(c *Context) []Hint {
	sym := c.Theme.Sym
	enter, esc := c.T("key.enter"), c.T("key.esc")
	pane := Hint{"Ctrl+B", c.T("hint.pane")}
	switch {
	case p.focus == partApproval:
		return []Hint{{sym.LeftRight, c.T("hint.choose")}, {enter, c.T("hint.answer")}, {"y", c.T("hint.once")},
			{"a", c.T("hint.always")}, {"n", c.T("hint.deny")}}
	case p.focus == partConversation:
		return []Hint{{sym.UpDown, c.T("hint.move")}, {enter, c.T("hint.fold")}, {"PgUp PgDn", c.T("hint.scroll")},
			{c.T("key.end"), c.T("hint.latest")}, pane, {"Tab", c.T("hint.composer")}}
	case p.conv.State.Busy():
		return []Hint{{esc, c.T("hint.stop")}, {"Tab", c.T("hint.conversation")}, {"PgUp PgDn", c.T("hint.scroll")}, pane}
	}
	return []Hint{{enter, c.T("hint.send")}, {"Ctrl+J", c.T("hint.newline")}, {"Tab", c.T("hint.conversation")}, pane}
}

func (p *agentPage) Key(c *Context, k tea.KeyPressMsg) (tea.Cmd, bool) {
	s := k.String()
	switch s {
	case "pgup":
		p.view.Scroll(-max(1, p.convHeight-1), p.total, p.convHeight)
		return nil, true
	case "pgdown":
		p.view.Scroll(max(1, p.convHeight-1), p.total, p.convHeight)
		return nil, true
	}
	switch p.focus {
	case partApproval:
		return p.approvalKey(c, s), true
	case partConversation:
		return nil, p.conversationKey(c, s)
	}
	if p.conv.State.Busy() {
		// The composer takes no text while the agent answers; Esc stops the answer.
		if s == "esc" {
			return p.stop(c), true
		}
		return nil, true
	}
	switch s {
	case "enter":
		return p.send(c), true
	case "esc":
		return nil, false // the shell's rule: back to the pane
	case "up":
		if p.composer.Value() == "" && len(p.history) > 0 {
			p.composer.SetValue(p.history[len(p.history)-1])
			return nil, true
		}
	}
	return p.composer.Update(k), true
}

func (p *agentPage) approvalKey(c *Context, s string) tea.Cmd {
	switch s {
	case "left", "h":
		p.choice = max(0, p.choice-1)
	case "right", "l":
		p.choice = min(len(agent.Choices)-1, p.choice+1)
	case "enter", "space":
		return p.answer(c, agent.Choices[p.choice])
	case "y":
		return p.answer(c, agent.AllowOnce)
	case "a":
		return p.answer(c, agent.AllowAlways)
	case "n":
		return p.answer(c, agent.Deny)
	case "esc":
		return p.stop(c)
	}
	return nil
}

func (p *agentPage) conversationKey(c *Context, s string) bool {
	switch s {
	case "up", "k":
		p.moveCursor(c, -1)
	case "down", "j":
		p.moveCursor(c, 1)
	case "enter", "space":
		p.conv = p.conv.Toggle(p.cursor)
		p.showCursor(c)
	case "end":
		p.view.End()
	case "home":
		p.view.Scroll(-p.total, p.total, p.convHeight)
	default:
		return false
	}
	return true
}

// moveCursor goes to the previous or next block that folds, and brings it into view.
func (p *agentPage) moveCursor(c *Context, dir int) {
	refs := p.conv.Foldables()
	if len(refs) == 0 {
		return
	}
	i := slices.Index(refs, p.cursor)
	if i < 0 {
		i = len(refs)
	}
	p.cursor = refs[max(0, min(len(refs)-1, i+dir))]
	p.showCursor(c)
}

func (p *agentPage) showCursor(c *Context) {
	if p.width <= 0 || p.convHeight <= 0 {
		return
	}
	lines, where := p.view.Lines(p.look(c), p.conv, p.width, p.selection())
	if span, ok := where[p.cursor]; ok {
		p.view.Show(span, len(lines), p.convHeight)
	}
}

func (p *agentPage) selection() agent.Selection {
	sel := agent.Selection{Block: agent.Ref{Turn: -1, Block: -1}, Choice: p.choice, Focused: p.focus == partApproval}
	if p.focus == partConversation {
		sel.Block = p.cursor
	}
	return sel
}

// send adds the message to the conversation and asks the source for an answer.
func (p *agentPage) send(c *Context) tea.Cmd {
	text := strings.TrimSpace(p.composer.Value())
	if text == "" {
		return nil
	}
	p.history = append(p.history, text)
	p.composer.Reset()
	p.view.End()
	cmd := p.apply(c, agent.Message{Who: agent.You, Text: text})
	return tea.Batch(cmd, p.source.Send(text))
}

// stop ends the answer in progress at once and tells the source.
func (p *agentPage) stop(c *Context) tea.Cmd {
	if !p.conv.State.Busy() {
		return nil
	}
	cmd := p.apply(c, agent.Stopped{})
	return tea.Batch(cmd, p.source.Stop())
}

// answer gives the person's answer to the approval and the focus back to the composer.
func (p *agentPage) answer(c *Context, a agent.Answer) tea.Cmd {
	call, ok := p.conv.Pending()
	if !ok {
		return nil
	}
	p.conv = agent.Respond(p.conv, call.ID, a, p.clock.Now())
	if p.focus >= 0 {
		p.setFocus(partComposer)
	}
	return p.source.Answer(call.ID, a)
}

func (p *agentPage) Update(c *Context, msg tea.Msg) tea.Cmd {
	var cmds []tea.Cmd
	switch msg := msg.(type) {
	case agent.EventMsg:
		cmds = append(cmds, p.apply(c, msg.Event))
	case agentTick:
		p.ticking = false
		cmds = append(cmds, p.tick())
	case tea.MouseWheelMsg:
		switch msg.Mouse().Button {
		case tea.MouseWheelUp:
			p.view.Scroll(-3, p.total, p.convHeight)
		case tea.MouseWheelDown:
			p.view.Scroll(3, p.total, p.convHeight)
		}
		return nil
	default:
		if p.focus == partComposer {
			cmds = append(cmds, p.composer.Update(msg))
		}
	}
	events, cmd := p.source.Update(msg)
	cmds = append(cmds, cmd)
	for _, e := range events {
		cmds = append(cmds, p.apply(c, e))
	}
	return tea.Batch(cmds...)
}

// apply changes the conversation by an event, and the page around it: the approval takes the focus when it comes,
// the composer takes text again when the turn ends.
func (p *agentPage) apply(c *Context, e agent.Event) tea.Cmd {
	busy := p.conv.State.Busy()
	// @bodyshell-example agent-model
	p.conv = agent.Apply(p.conv, e, p.clock.Now())
	// @bodyshell-example-end
	if _, usage := e.(agent.Usage); !usage {
		p.view.Arrived()
	}
	var cmds []tea.Cmd
	if ask, ok := e.(agent.Ask); ok {
		if call, found := p.conv.Call(ask.ID); found && call.Answer == agent.AllowAlways {
			cmds = append(cmds, p.source.Answer(ask.ID, agent.AllowAlways))
		} else if found && call.Pending() {
			p.choice = 0
			if p.focus >= 0 {
				p.setFocus(partApproval)
			}
			cmds = append(cmds, func() tea.Msg { return focusRequest{page: p} })
		}
	}
	switch {
	case !busy && p.conv.State.Busy():
		cmds = append(cmds, p.tick())
	case busy && !p.conv.State.Busy() && p.focus >= 0:
		p.setFocus(partComposer)
	}
	return tea.Batch(cmds...)
}

// tick asks for a redraw in a second while the agent answers.
func (p *agentPage) tick() tea.Cmd {
	if p.ticking || !p.conv.State.Busy() {
		return nil
	}
	p.ticking = true
	return p.clock.After(time.Second, agentTick{})
}

// Fill lays out the content area: the conversation on top, then the rule, the composer and the status line.
func (p *agentPage) Fill(c *Context, width, height int) []string {
	l := p.look(c)
	t := c.Theme
	placeholder := l.T("agent.placeholder")
	switch {
	case p.conv.State == agent.StateWaitingApproval:
		placeholder = l.T("agent.waiting")
	case p.conv.State.Busy():
		placeholder = ""
	}
	// @bodyshell-example composer
	field := p.composer.View(l, width, placeholder)
	// @bodyshell-example-end
	// @bodyshell-example status-line
	status := "  " + agent.StatusLine(l, p.source.Model(), p.conv, width-2)
	// @bodyshell-example-end
	convHeight := max(1, height-2-len(field))
	// @bodyshell-example conversation, message, streaming, reasoning, plan, tool-call, approval, diff, code-block
	lines, _ := p.view.Lines(l, p.conv, width, p.selection())
	p.width, p.convHeight, p.total = width, convHeight, len(lines)

	out := p.view.Window(l, lines, width, convHeight)
	// @bodyshell-example-end
	out = append(out, t.Border.Render(strings.Repeat(t.Sym.Horizontal, width)))
	out = append(out, field...)
	out = append(out, status)
	if len(out) > height {
		out = out[len(out)-height:]
	}
	return out
}

func (p *agentPage) actions(c *Context, a *actionList) {
	state := p.conv.State
	count := len(p.conv.Turns)
	busy := state.Busy()
	scope := c.T("action.item")
	cursor := p.cursor
	valid := func() bool { return count == len(p.conv.Turns) && p.conv.State == state && p.cursor == cursor }
	add := func(label, key string, run func() tea.Cmd) {
		a.rows = append(a.rows, actionRow{scope, label, key, valid, func(*Model) tea.Cmd { return run() }})
	}
	switch {
	case p.focus == partApproval:
		for _, choice := range []struct {
			name, key string
			answer    agent.Answer
		}{{c.T("action.allow"), "y", agent.AllowOnce}, {c.T("action.always"), "a", agent.AllowAlways}, {c.T("action.deny"), "n", agent.Deny}} {
			add(choice.name, choice.key, func() tea.Cmd { return p.answer(c, choice.answer) })
		}
	case p.focus == partConversation:
		add(c.T("action.fold"), "Enter", func() tea.Cmd { p.conversationKey(c, "enter"); return nil })
		a.rows[len(a.rows)-1].valid = func() bool { return valid() && cursor.Turn >= 0 }
		add(c.T("action.latest"), "End", func() tea.Cmd { p.view.End(); return nil })
	case !busy:
		add(c.T("hint.send"), "Enter", func() tea.Cmd { return p.send(c) })
		a.rows[len(a.rows)-1].valid = func() bool { return valid() && strings.TrimSpace(p.composer.Value()) != "" }
		add(c.T("hint.newline"), "Ctrl+J", func() tea.Cmd { p.Key(c, tea.KeyPressMsg{Code: 'j', Mod: tea.ModCtrl}); return nil })
		add(c.T("action.recall"), "Up", func() tea.Cmd { p.Key(c, tea.KeyPressMsg{Code: tea.KeyUp}); return nil })
	}
	scope = c.T("action.page")
	if busy {
		add(c.T("hint.stop"), "Esc", func() tea.Cmd { return p.stop(c) })
		if _, ok := p.source.(*agent.Player); !ok {
			return
		}
		add(c.T("action.failure"), "", func() tea.Cmd {
			return tea.Batch(p.source.Stop(), p.apply(c, agent.Error{Message: c.T("action.offline")}))
		})
	} else if state == agent.StateStopped || state == agent.StateError {
		player, ok := p.source.(*agent.Player)
		if !ok {
			return
		}
		add(c.T("action.resume"), "", func() tea.Cmd {
			p.view.End()
			p.conv.State = agent.StateThinking
			return tea.Batch(p.tick(), player.Resume())
		})
	}
}
