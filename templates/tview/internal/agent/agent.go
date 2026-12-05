// Package agent holds the parts of the Agent page: the conversation kept as plain data (this file), the events that
// change it and the pure function that applies them (events.go), the eleven components that draw it (one file
// each), and a demo that plays a sample exchange (demo.go) on a clock that tests can drive (clock.go).
//
// The blocks of a turn (text, reasoning, tool call, approval, plan, diff, code) are drawn as lines of styled pieces
// (look.go), which the conversation, a tview primitive, scrolls; the composer is tview's TextArea in the app's look.
//
// No component calls a model: each draws the state it is given. To plug a real agent in, write a Source that sends
// the same events and give it to the page in place of the demo's Player.
package agent

import (
	"maps"
	"slices"
	"time"
)

// Who speaks in a turn.
type Who int

const (
	You Who = iota
	Assistant
)

// State is what the agent is doing, as the status line says it.
type State int

const (
	StateReady State = iota
	StateThinking
	StateWriting
	StateRunningTool
	StateWaitingApproval
	StateStopped
	StateError
)

// Busy tells whether the agent is answering: the composer takes no text meanwhile.
func (s State) Busy() bool {
	return s == StateThinking || s == StateWriting || s == StateRunningTool || s == StateWaitingApproval
}

// Mark is the state of a task of the plan or of a tool call.
type Mark int

const (
	MarkWaiting Mark = iota
	MarkRunning
	MarkDone
	MarkFailed
	MarkCancelled
)

// Risk is how much a tool call could break, as the agent rates it when it asks.
type Risk int

const (
	RiskLow Risk = iota
	RiskMedium
	RiskHigh
)

// Answer is the person's answer to an approval.
type Answer int

const (
	NoAnswer Answer = iota
	AllowOnce
	AllowAlways
	Deny
)

// Task is one task of the agent's plan.
type Task struct {
	Text string
	Mark Mark
}

// DiffKind says whether a line of a diff was kept, added or removed.
type DiffKind int

const (
	Kept DiffKind = iota
	Added
	Removed
)

// DiffLine is one line of a diff with its number in the file.
type DiffLine struct {
	Kind   DiffKind
	Number int
	Text   string
}

// Diff is a change to a file.
type Diff struct {
	Path  string
	Lines []DiffLine
}

// Counts are the numbers of added and removed lines.
func (d Diff) Counts() (added, removed int) {
	for _, l := range d.Lines {
		switch l.Kind {
		case Added:
			added++
		case Removed:
			removed++
		}
	}
	return added, removed
}

// Code is a piece of code and the name of its language.
type Code struct {
	Language string
	Lines    []string
}

// Result is what a tool call gave back: text, a diff or code.
type Result struct {
	Text string
	Diff *Diff
	Code *Code
}

// ToolCall is one call of a tool by the agent, and the approval it asked for, if any.
type ToolCall struct {
	ID      string
	Name    string
	Summary string // its arguments in a few words, on its line
	Args    string // its arguments in full, shown unfolded; may be empty
	Mark    Mark
	Since   time.Time     // when it started
	Took    time.Duration // how long it ran, once ended
	Result  Result

	Asked   bool   // the agent asked before running it
	Touches string // what it would touch, as the approval says it
	Risk    Risk
	Answer  Answer
}

// Pending tells whether the call waits for the person's answer.
func (t ToolCall) Pending() bool { return t.Asked && t.Answer == NoAnswer && t.Mark == MarkRunning }

// BlockKind says what a block of a turn holds.
type BlockKind int

const (
	TextBlock BlockKind = iota
	ReasoningBlock
	PlanBlock
	ToolBlock
	NoteBlock
)

// NoteKind says why a turn ended early.
type NoteKind int

const (
	NoteStopped NoteKind = iota
	NoteError
)

// Block is one part of a turn, in the order the parts came.
type Block struct {
	Kind BlockKind
	Text string // the text, the reasoning, or an error's message

	Since time.Time     // reasoning: when it began
	Took  time.Duration // reasoning: how long it lasted
	Ended bool          // reasoning: over, and folded

	Tasks []Task   // plan
	Tool  ToolCall // tool
	Note  NoteKind // note

	Open bool // a reasoning or a tool call unfolded
}

// Foldable tells whether the block folds and unfolds: an ended reasoning, or a tool call that does not wait for an
// answer.
func (b Block) Foldable() bool {
	return (b.Kind == ReasoningBlock && b.Ended) || (b.Kind == ToolBlock && !b.Tool.Pending())
}

// Turn is what one speaker said: who, and its blocks in the order they came.
type Turn struct {
	Who    Who
	Blocks []Block
}

// Conversation is the whole exchange, as plain data: the page keeps one and changes it with Apply.
type Conversation struct {
	Turns []Turn
	State State
	Used  int // context used, in tokens
	Limit int // the model's context limit

	// Always holds the tools the person allowed for the rest of the run; it is not saved.
	Always map[string]bool
}

// Ref names a block: its turn and its place in the turn.
type Ref struct{ Turn, Block int }

// Pending is the tool call that waits for the person's answer, if any.
func (c Conversation) Pending() (ToolCall, bool) {
	for i := len(c.Turns) - 1; i >= 0; i-- {
		for _, b := range c.Turns[i].Blocks {
			if b.Kind == ToolBlock && b.Tool.Pending() {
				return b.Tool, true
			}
		}
	}
	return ToolCall{}, false
}

// Call finds a tool call by its id.
func (c Conversation) Call(id string) (ToolCall, bool) {
	if r, ok := c.findCall(id); ok {
		return c.Turns[r.Turn].Blocks[r.Block].Tool, true
	}
	return ToolCall{}, false
}

func (c Conversation) findCall(id string) (Ref, bool) {
	for i := len(c.Turns) - 1; i >= 0; i-- {
		for j, b := range c.Turns[i].Blocks {
			if b.Kind == ToolBlock && b.Tool.ID == id {
				return Ref{i, j}, true
			}
		}
	}
	return Ref{}, false
}

// Foldables lists the blocks that fold, in reading order.
func (c Conversation) Foldables() []Ref {
	var out []Ref
	for i, t := range c.Turns {
		for j, b := range t.Blocks {
			if b.Foldable() {
				out = append(out, Ref{i, j})
			}
		}
	}
	return out
}

// Toggle folds or unfolds a block.
func (c Conversation) Toggle(r Ref) Conversation {
	if r.Turn < 0 || r.Turn >= len(c.Turns) || r.Block < 0 || r.Block >= len(c.Turns[r.Turn].Blocks) {
		return c
	}
	out := c.clone()
	b := &out.Turns[r.Turn].Blocks[r.Block]
	if b.Foldable() {
		b.Open = !b.Open
	}
	return out
}

// clone copies the conversation deep enough that changing the copy leaves the original as it was.
func (c Conversation) clone() Conversation {
	out := c
	out.Turns = make([]Turn, len(c.Turns))
	for i, t := range c.Turns {
		blocks := slices.Clone(t.Blocks)
		for j := range blocks {
			blocks[j].Tasks = slices.Clone(blocks[j].Tasks)
		}
		out.Turns[i] = Turn{Who: t.Who, Blocks: blocks}
	}
	out.Always = maps.Clone(c.Always)
	return out
}
