package agent

import (
	"time"
)

// Event is something that happened in the agent's answer; Apply changes the conversation by it.
type Event interface{ event() }

// Message starts a turn: the person's message, or the start of the assistant's answer.
type Message struct {
	Who  Who
	Text string
}

// Reasoning makes the reasoning block grow.
type Reasoning struct{ Text string }

// ReasoningEnd folds the reasoning block, with how long it took.
type ReasoningEnd struct{}

// Text makes the answer grow by a piece.
type Text struct{ Piece string }

// Plan replaces the agent's task list.
type Plan struct{ Tasks []Task }

// ToolStart shows a tool call, running.
type ToolStart struct {
	ID      string
	Name    string
	Summary string
	Args    string // optional: the arguments in full, shown when the call is unfolded
}

// Ask is the agent asking before a tool runs: it waits for an answer.
type Ask struct {
	ID      string
	Tool    string
	Touches string
	Risk    Risk
}

// ToolEnd gives a tool call its final state, its result and how long it took (zero: measured by the page).
type ToolEnd struct {
	ID     string
	Mark   Mark
	Result Result
	Took   time.Duration
}

// Usage moves the context meter.
type Usage struct{ Used, Limit int }

// Done ends the turn; the composer takes text again.
type Done struct{}

// Stopped ends the turn early, as Esc does.
type Stopped struct{}

// Error ends the turn on an error.
type Error struct{ Message string }

func (Message) event()      {}
func (Reasoning) event()    {}
func (ReasoningEnd) event() {}
func (Text) event()         {}
func (Plan) event()         {}
func (ToolStart) event()    {}
func (Ask) event()          {}
func (ToolEnd) event()      {}
func (Usage) event()        {}
func (Done) event()         {}
func (Stopped) event()      {}
func (Error) event()        {}

// Apply returns the conversation with one event applied. It is pure: it reads no clock (now says when the event
// arrived) and leaves the conversation it was given as it was.
func Apply(c Conversation, e Event, now time.Time) Conversation {
	out := c.clone()
	switch e := e.(type) {
	case Message:
		out.Turns = append(out.Turns, Turn{Who: e.Who})
		if e.Text != "" {
			out.add(Block{Kind: TextBlock, Text: e.Text})
		}
		out.State = StateThinking
	case Reasoning:
		out.answering()
		if b := out.last(); b != nil && b.Kind == ReasoningBlock && !b.Ended {
			b.Text += e.Text
		} else {
			out.add(Block{Kind: ReasoningBlock, Text: e.Text, Since: now})
		}
		out.State = StateThinking
	case ReasoningEnd:
		out.endReasoning(now)
	case Text:
		out.answering()
		out.endReasoning(now)
		if b := out.last(); b != nil && b.Kind == TextBlock {
			b.Text += e.Piece
		} else {
			out.add(Block{Kind: TextBlock, Text: e.Piece})
		}
		out.State = StateWriting
	case Plan:
		out.answering()
		tasks := append([]Task(nil), e.Tasks...)
		turn := &out.Turns[len(out.Turns)-1]
		replaced := false
		for i := range turn.Blocks {
			if turn.Blocks[i].Kind == PlanBlock {
				turn.Blocks[i].Tasks, replaced = tasks, true
			}
		}
		if !replaced {
			out.add(Block{Kind: PlanBlock, Tasks: tasks})
		}
	case ToolStart:
		out.answering()
		out.endReasoning(now)
		out.add(Block{Kind: ToolBlock, Tool: ToolCall{
			ID: e.ID, Name: e.Name, Summary: e.Summary, Args: e.Args, Mark: MarkRunning, Since: now,
		}})
		out.State = StateRunningTool
	case Ask:
		r, ok := out.findCall(e.ID)
		if !ok {
			out.answering()
			out.add(Block{Kind: ToolBlock, Tool: ToolCall{ID: e.ID, Name: e.Tool, Mark: MarkRunning, Since: now}})
			r, _ = out.findCall(e.ID)
		}
		call := &out.Turns[r.Turn].Blocks[r.Block].Tool
		call.Asked, call.Touches, call.Risk = true, e.Touches, e.Risk
		if out.Always[call.Name] {
			// Always allow holds until the app closes: the call runs without asking.
			call.Answer = AllowAlways
			out.State = StateRunningTool
		} else {
			out.State = StateWaitingApproval
		}
	case ToolEnd:
		if r, ok := out.findCall(e.ID); ok {
			call := &out.Turns[r.Turn].Blocks[r.Block].Tool
			call.Mark, call.Result, call.Took = e.Mark, e.Result, e.Took
			if call.Took == 0 {
				call.Took = now.Sub(call.Since)
			}
		}
		if out.State.Busy() {
			out.State = StateThinking
		}
	case Usage:
		out.Used, out.Limit = e.Used, e.Limit
	case Done:
		out.endReasoning(now)
		out.State = StateReady
	case Stopped:
		out.end(now, MarkCancelled)
		out.add(Block{Kind: NoteBlock, Note: NoteStopped})
		out.State = StateStopped
	case Error:
		out.end(now, MarkFailed)
		out.add(Block{Kind: NoteBlock, Note: NoteError, Text: e.Message})
		out.State = StateError
	}
	return out
}

// Respond returns the conversation with the person's answer to the approval of a call. Allow lets the call run;
// Always allow also spares the next questions about the same tool until the app closes; Deny cancels the call.
func Respond(c Conversation, id string, a Answer, now time.Time) Conversation {
	r, ok := c.findCall(id)
	if !ok || !c.Turns[r.Turn].Blocks[r.Block].Tool.Pending() || a == NoAnswer {
		return c
	}
	out := c.clone()
	call := &out.Turns[r.Turn].Blocks[r.Block].Tool
	call.Answer = a
	switch a {
	case AllowAlways:
		if out.Always == nil {
			out.Always = map[string]bool{}
		}
		out.Always[call.Name] = true
		out.State = StateRunningTool
	case AllowOnce:
		out.State = StateRunningTool
	case Deny:
		call.Mark, call.Took = MarkCancelled, now.Sub(call.Since)
		out.State = StateThinking
	}
	return out
}

// answering makes sure the last turn is the assistant's, for events that come without a message.
func (c *Conversation) answering() {
	if len(c.Turns) == 0 || c.Turns[len(c.Turns)-1].Who != Assistant {
		c.Turns = append(c.Turns, Turn{Who: Assistant})
	}
}

// last is the last block of the last turn, nil when there is none.
func (c *Conversation) last() *Block {
	if len(c.Turns) == 0 {
		return nil
	}
	t := &c.Turns[len(c.Turns)-1]
	if len(t.Blocks) == 0 {
		return nil
	}
	return &t.Blocks[len(t.Blocks)-1]
}

func (c *Conversation) add(b Block) {
	if len(c.Turns) == 0 {
		c.Turns = append(c.Turns, Turn{Who: Assistant})
	}
	t := &c.Turns[len(c.Turns)-1]
	t.Blocks = append(t.Blocks, b)
}

// endReasoning folds a reasoning still going on, with how long it took.
func (c *Conversation) endReasoning(now time.Time) {
	if b := c.lastReasoning(); b != nil {
		b.Ended, b.Took = true, now.Sub(b.Since)
	}
}

func (c *Conversation) lastReasoning() *Block {
	if len(c.Turns) == 0 {
		return nil
	}
	t := &c.Turns[len(c.Turns)-1]
	for i := len(t.Blocks) - 1; i >= 0; i-- {
		if t.Blocks[i].Kind == ReasoningBlock && !t.Blocks[i].Ended {
			return &t.Blocks[i]
		}
	}
	return nil
}

// end closes the turn early: the reasoning folds and the calls still running take the mark given.
func (c *Conversation) end(now time.Time, mark Mark) {
	c.answering()
	c.endReasoning(now)
	t := &c.Turns[len(c.Turns)-1]
	for i := range t.Blocks {
		if call := &t.Blocks[i].Tool; t.Blocks[i].Kind == ToolBlock && call.Mark == MarkRunning {
			call.Mark, call.Took = mark, now.Sub(call.Since)
		}
	}
}
