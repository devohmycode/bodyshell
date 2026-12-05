package agent

import (
	"time"
)

// Source is where the events of the agent's answers come from. The demo's Player is one; to plug a real agent in,
// an app writes its own and gives it to the page in place of the Player. The page calls Listen once, then Send,
// Answer and Stop as the person acts; the source brings each event of the answer through the function Listen gave.
// Everything happens in the app's loop: a source that reads a stream in a goroutine brings its events through
// tview's Application.QueueUpdateDraw (the page's context gives it as Queue).
type Source interface {
	// Model is the model's name, on the status line.
	Model() string
	// Listen gives the source the function that applies an event to the page.
	Listen(emit func(Event))
	// Send asks for an answer to a message.
	Send(text string)
	// Answer gives the person's answer to the approval of a call (the page's callback).
	Answer(id string, a Answer)
	// Stop stops the answer in progress: no event of it comes afterwards.
	Stop()
}

// Step is one event of a script and the time to wait before it.
type Step struct {
	Wait  time.Duration
	Event Event
}

// The demo's model, and the size of its context.
const (
	DemoModel = "demo-model"
	DemoLimit = 200_000
)

const ms = time.Millisecond

// The sample exchange: data in English only, as the demo is not part of the interface. The first message gets the
// first answer; every later one the second, which calls the same tool, so that Always allow shows what it does.
var (
	FirstExchange = []Step{
		{300 * ms, Message{Who: Assistant}},
		{100 * ms, Usage{Used: 12_400, Limit: DemoLimit}},
		{200 * ms, Reasoning{Text: "The field is read in two places, "}},
		{1200 * ms, Reasoning{Text: "and one test names it."}},
		{2600 * ms, ReasoningEnd{}},
		{300 * ms, Text{Piece: "I'll rename the module, "}},
		{300 * ms, Text{Piece: "then run the tests."}},
		{400 * ms, Plan{Tasks: []Task{{"Read the module", MarkRunning}, {"Rename it", MarkWaiting}, {"Run the tests", MarkWaiting}}}},
		{300 * ms, ToolStart{ID: "call-1", Name: "read_file", Summary: "src/settings.rs"}},
		{200 * ms, ToolEnd{ID: "call-1", Mark: MarkDone, Took: 200 * ms, Result: Result{Code: &Code{Language: "rust", Lines: []string{
			"use serde::Deserialize;",
			"",
			"#[derive(Deserialize)]",
			"pub struct Settings {",
			"    pub theme: String,",
			"    pub language: String,",
			"}",
		}}}}},
		{300 * ms, Plan{Tasks: []Task{{"Read the module", MarkDone}, {"Rename it", MarkRunning}, {"Run the tests", MarkWaiting}}}},
		{300 * ms, ToolStart{ID: "call-2", Name: "edit_file", Summary: "src/settings.rs"}},
		{200 * ms, Ask{ID: "call-2", Tool: "edit_file", Touches: "src/settings.rs  +1 -1", Risk: RiskLow}},
		{100 * ms, ToolEnd{ID: "call-2", Mark: MarkDone, Took: 100 * ms, Result: Result{Diff: &Diff{Path: "src/settings.rs", Lines: []DiffLine{
			{Kept, 12, "pub struct Settings {"},
			{Removed, 13, "    pub theme: String,"},
			{Added, 13, "    pub theme: Theme,"},
			{Kept, 14, "    pub language: String,"},
		}}}}},
		{300 * ms, Plan{Tasks: []Task{{"Read the module", MarkDone}, {"Rename it", MarkDone}, {"Run the tests", MarkRunning}}}},
		{200 * ms, Usage{Used: 15_900, Limit: DemoLimit}},
		{300 * ms, ToolStart{ID: "call-3", Name: "run_tests", Summary: "cargo test"}},
		{3400 * ms, ToolEnd{ID: "call-3", Mark: MarkDone, Took: 3400 * ms, Result: Result{Text: "running 12 tests\n" +
			"test settings::reads_the_theme ... ok\ntest settings::reads_the_language ... ok\n" +
			"test settings::defaults_when_missing ... ok\ntest settings::writes_beside_then_moves ... ok\n" +
			"test settings::rejects_unknown_values ... ok\ntest settings::keeps_the_pane ... ok\n" +
			"test theme::system_follows_terminal ... ok\ntest theme::palettes_are_complete ... ok\n" +
			"test theme::contrast_is_readable ... ok\ntest i18n::every_text_has_its_french ... ok\n" +
			"test i18n::no_text_is_unused ... ok\ntest app::fits_in_80_by_24 ... ok\n" +
			"\ntest result: ok. 12 passed; 0 failed; finished in 3.38s"}}},
		{300 * ms, Plan{Tasks: []Task{{"Read the module", MarkDone}, {"Rename it", MarkDone}, {"Run the tests", MarkDone}}}},
		{300 * ms, Text{Piece: "Done: `Settings.theme` is now a `Theme`, "}},
		{300 * ms, Text{Piece: "and the 12 tests pass."}},
		{200 * ms, Usage{Used: 17_300, Limit: DemoLimit}},
		{100 * ms, Done{}},
	}

	SecondExchange = []Step{
		{300 * ms, Message{Who: Assistant}},
		{100 * ms, Usage{Used: 18_200, Limit: DemoLimit}},
		{300 * ms, Text{Piece: "It is an enum with the three choices of the Appearance page:\n"}},
		{300 * ms, Text{Piece: "```rust\npub enum Theme {\n"}},
		{300 * ms, Text{Piece: "    System,\n"}},
		{300 * ms, Text{Piece: "    Dark,\n"}},
		{300 * ms, Text{Piece: "    Light"}},
		{300 * ms, Text{Piece: ",\n}\n```\nI'll give it a better line of documentation."}},
		{300 * ms, ToolStart{ID: "call-4", Name: "edit_file", Summary: "src/settings.rs"}},
		{200 * ms, Ask{ID: "call-4", Tool: "edit_file", Touches: "src/settings.rs  +1 -1", Risk: RiskLow}},
		{100 * ms, ToolEnd{ID: "call-4", Mark: MarkDone, Took: 100 * ms, Result: Result{Diff: &Diff{Path: "src/settings.rs", Lines: []DiffLine{
			{Removed, 4, "/// The theme."},
			{Added, 4, "/// The colours of the app: the terminal's, dark or light."},
			{Kept, 5, "pub enum Theme {"},
		}}}}},
		{200 * ms, Usage{Used: 19_100, Limit: DemoLimit}},
		{300 * ms, Text{Piece: "Done."}},
		{100 * ms, Done{}},
	}
)

// Player plays the demo's scripts on a clock: it is the page's Source until an app plugs its own agent in.
type Player struct {
	clock   Clock
	emit    func(Event)
	scripts [][]Step
	sent    int // messages answered so far
	run     int // bumped by every Send and Stop, so that the steps of an older run are dropped
	script  []Step
	next    int
	paused  bool // waiting for the answer to an approval
}

// NewPlayer makes a player of the sample exchange on a clock.
func NewPlayer(clock Clock) *Player {
	return &Player{clock: clock, scripts: [][]Step{FirstExchange, SecondExchange}}
}

// NewScriptPlayer makes a player of other scripts: the first message gets the first, every later one the last.
func NewScriptPlayer(clock Clock, scripts ...[]Step) *Player {
	return &Player{clock: clock, scripts: scripts}
}

// Model is the demo's model name.
func (p *Player) Model() string { return DemoModel }

// Listen keeps the function that brings the events to the page.
func (p *Player) Listen(emit func(Event)) { p.emit = emit }

// Send starts the answer to a message.
func (p *Player) Send(string) {
	if len(p.scripts) == 0 {
		return
	}
	p.run++
	p.script = p.scripts[min(p.sent, len(p.scripts)-1)]
	p.sent++
	p.next, p.paused = 0, false
	p.schedule()
}

// Answer goes on after an approval: Allow lets the call end as the script says, Deny cancels it and closes the turn.
func (p *Player) Answer(id string, a Answer) {
	if !p.paused {
		return
	}
	p.paused = false
	if a == Deny {
		p.run++
		p.script = []Step{{100 * ms, ToolEnd{ID: id, Mark: MarkCancelled}}, {200 * ms, Done{}}}
		p.next = 0
	}
	p.schedule()
}

// Stop drops the rest of the answer.
func (p *Player) Stop() {
	p.run++
	p.script, p.next, p.paused = nil, 0, false
}

// play sends the step that fell due and schedules the next one; it pauses after a question. A step of an older run
// is dropped.
func (p *Player) play(run, step int) {
	if run != p.run || step != p.next || p.next >= len(p.script) {
		return
	}
	e := p.script[p.next].Event
	p.next++
	if _, ask := e.(Ask); ask {
		p.paused = true // the page's answer, which may come at once (Always allow), goes on
	} else {
		p.schedule()
	}
	if p.emit != nil {
		p.emit(e)
	}
}

func (p *Player) schedule() {
	if p.paused || p.next >= len(p.script) {
		return
	}
	run, step := p.run, p.next
	p.clock.After(p.script[step].Wait, func() { p.play(run, step) })
}
