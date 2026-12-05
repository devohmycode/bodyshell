//! The conversation as plain data, the events that change it, and [`Conversation::apply`], the pure function that
//! applies one: tests feed it events and look at the result, with no clock and no terminal. The time an event
//! happened is given with it (the page's clock), for the durations it shows.

use std::time::Duration;

/// Who speaks.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Who {
    You,
    Assistant,
}

/// The state of a task of the plan or of a tool call.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum State {
    Waiting,
    Running,
    Done,
    // (a real agent's calls can fail; the demo's do not)
    #[allow(dead_code)]
    Failed,
    Cancelled,
}

/// How much a tool call that asks first could break.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Risk {
    Low,
    // (a real agent sends these; the demo's calls are all low)
    #[allow(dead_code)]
    Medium,
    #[allow(dead_code)]
    High,
}

/// The answer to an approval.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Answer {
    Once,
    /// Until the app closes: the next calls of the same tool run without asking.
    Always,
    Deny,
}

/// What the agent is doing, as the status line says it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Activity {
    Ready,
    Thinking,
    Writing,
    RunningTool,
    WaitingApproval,
    Stopped,
    Error,
}

impl Activity {
    /// Whether the composer takes text: no answer is in progress.
    pub fn takes_text(self) -> bool {
        matches!(self, Activity::Ready | Activity::Stopped | Activity::Error)
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Task {
    pub title: String,
    pub state: State,
}

/// A line of a diff: unchanged, added or removed.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Change {
    Same,
    Added,
    Removed,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DiffLine {
    pub change: Change,
    /// Its number in the file: the old file's for a removed line, the new file's otherwise.
    pub number: u32,
    pub text: String,
}

/// A change to a file.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Diff {
    pub path: String,
    pub lines: Vec<DiffLine>,
}

impl Diff {
    /// How many lines were added and removed.
    pub fn counts(&self) -> (usize, usize) {
        let count = |c| self.lines.iter().filter(|l| l.change == c).count();
        (count(Change::Added), count(Change::Removed))
    }
}

/// Code, with the name of its language.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Code {
    pub language: String,
    pub lines: Vec<String>,
}

/// What a tool call gives back.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Output {
    Text(String),
    Diff(Diff),
    Code(Code),
}

/// The question a tool call asks before it runs.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Approval {
    /// What it would touch: a path, a command.
    pub touches: String,
    pub risk: Risk,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ToolCall {
    pub id: String,
    pub name: String,
    /// Its arguments in a few words, on its line.
    pub summary: String,
    /// Its arguments in full, shown unfolded (may be empty).
    pub args: String,
    pub state: State,
    /// When it started (or was allowed), on the page's clock.
    pub started: Duration,
    pub duration: Option<Duration>,
    pub output: Option<Output>,
    /// The question it asks, until it is answered.
    pub approval: Option<Approval>,
    pub answer: Option<Answer>,
    pub open: bool,
}

/// A piece of a turn, in the order it came.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Block {
    Text { text: String, streaming: bool },
    Reasoning { text: String, started: Duration, took: Option<Duration>, open: bool },
    Plan(Vec<Task>),
    Tool(ToolCall),
    Error(String),
}

impl Block {
    /// Whether it folds and unfolds: a reasoning once it ended, a tool call with arguments or a result.
    pub fn foldable(&self) -> bool {
        match self {
            Block::Reasoning { took, .. } => took.is_some(),
            Block::Tool(call) => call.approval.is_none() && (!call.args.is_empty() || call.output.is_some()),
            _ => false,
        }
    }

    fn toggle(&mut self) {
        match self {
            Block::Reasoning { open, .. } => *open = !*open,
            Block::Tool(call) => call.open = !call.open,
            _ => {}
        }
    }
}

/// A turn: who speaks, and its blocks.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Turn {
    pub who: Who,
    pub blocks: Vec<Block>,
}

/// What a source of events (the demo, an agent) tells the page.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Event {
    /// A turn starts.
    Message { who: Who, text: String },
    /// The reasoning grows.
    Reasoning(String),
    /// The reasoning ends: it folds, with how long it took.
    ReasoningEnd,
    /// The answer grows by a piece.
    Text(String),
    /// The plan is replaced.
    Plan(Vec<Task>),
    /// A tool call appears, running.
    ToolStart { id: String, name: String, summary: String, args: String },
    /// The agent waits for an answer before the call `id` runs.
    Approval { id: String, tool: String, touches: String, risk: Risk },
    /// The call takes its final state and result.
    ToolEnd { id: String, state: State, output: Option<Output>, duration: Duration },
    /// The context meter moves.
    Usage { used: u64, limit: u64 },
    /// The turn ends.
    Done,
    /// The turn was stopped.
    Stopped,
    /// The turn ends on an error (a real agent sends it; the demo does not).
    #[allow(dead_code)]
    Error(String),
}

/// The whole conversation, with the model's name and how full its context is.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Conversation {
    pub turns: Vec<Turn>,
    pub activity: Activity,
    pub model: String,
    pub used: u64,
    pub limit: u64,
}

impl Conversation {
    pub fn new(model: &str, limit: u64) -> Self {
        Self { turns: Vec::new(), activity: Activity::Ready, model: model.to_string(), used: 0, limit }
    }

    /// Applies an event that happened at `at`. Pure: the result depends only on the conversation, the event and `at`.
    pub fn apply(&mut self, event: Event, at: Duration) {
        match event {
            Event::Message { who, text } => {
                self.settle(at);
                let blocks = if text.is_empty() { Vec::new() } else { vec![Block::Text { text, streaming: who == Who::Assistant }] };
                self.turns.push(Turn { who, blocks });
                self.activity = Activity::Thinking;
            }
            Event::Reasoning(piece) => {
                let turn = self.assistant();
                match turn.blocks.last_mut() {
                    Some(Block::Reasoning { text, took: None, .. }) => text.push_str(&piece),
                    _ => {
                        end_text(turn);
                        turn.blocks.push(Block::Reasoning { text: piece, started: at, took: None, open: false });
                    }
                }
                self.activity = Activity::Thinking;
            }
            Event::ReasoningEnd => end_reasoning(self.assistant(), at),
            Event::Text(piece) => {
                let turn = self.assistant();
                end_reasoning(turn, at);
                match turn.blocks.last_mut() {
                    Some(Block::Text { text, streaming: true }) => text.push_str(&piece),
                    _ => turn.blocks.push(Block::Text { text: piece, streaming: true }),
                }
                self.activity = Activity::Writing;
            }
            Event::Plan(tasks) => {
                let turn = self.assistant();
                end_text(turn);
                match turn.blocks.iter_mut().find(|b| matches!(b, Block::Plan(_))) {
                    Some(plan) => *plan = Block::Plan(tasks),
                    None => turn.blocks.push(Block::Plan(tasks)),
                }
            }
            Event::ToolStart { id, name, summary, args } => {
                let turn = self.assistant();
                end_text(turn);
                end_reasoning(turn, at);
                let call = ToolCall {
                    id,
                    name,
                    summary,
                    args,
                    state: State::Running,
                    started: at,
                    duration: None,
                    output: None,
                    approval: None,
                    answer: None,
                    open: false,
                };
                turn.blocks.push(Block::Tool(call));
                self.activity = Activity::RunningTool;
            }
            Event::Approval { id, tool, touches, risk } => {
                let approval = Approval { touches: touches.clone(), risk };
                match self.tool(&id) {
                    Some(call) => {
                        call.approval = Some(approval);
                        call.state = State::Waiting;
                    }
                    None => {
                        let turn = self.assistant();
                        end_text(turn);
                        let call = ToolCall {
                            id,
                            name: tool,
                            summary: touches,
                            args: String::new(),
                            state: State::Waiting,
                            started: at,
                            duration: None,
                            output: None,
                            approval: Some(approval),
                            answer: None,
                            open: false,
                        };
                        turn.blocks.push(Block::Tool(call));
                    }
                }
                self.activity = Activity::WaitingApproval;
            }
            Event::ToolEnd { id, state, output, duration } => {
                if let Some(call) = self.tool(&id) {
                    call.state = state;
                    call.output = output;
                    call.duration = Some(duration);
                    call.approval = None;
                }
                self.activity = Activity::Thinking;
            }
            Event::Usage { used, limit } => (self.used, self.limit) = (used, limit),
            Event::Done => {
                self.settle(at);
                self.activity = Activity::Ready;
            }
            Event::Stopped => {
                self.settle(at);
                self.cancel();
                self.activity = Activity::Stopped;
            }
            Event::Error(message) => {
                self.settle(at);
                self.cancel();
                self.assistant().blocks.push(Block::Error(message));
                self.activity = Activity::Error;
            }
        }
    }

    /// The person's answer to the approval of the call `id`, at `at`: the call runs, or is cancelled.
    pub fn answer(&mut self, id: &str, answer: Answer, at: Duration) {
        let Some(call) = self.tool(id).filter(|c| c.approval.is_some()) else { return };
        call.approval = None;
        call.answer = Some(answer);
        call.started = at;
        call.state = if answer == Answer::Deny { State::Cancelled } else { State::Running };
        self.activity = if answer == Answer::Deny { Activity::Thinking } else { Activity::RunningTool };
    }

    /// The tool call that waits for an answer, if one does.
    pub fn pending(&self) -> Option<&ToolCall> {
        self.turns.iter().flat_map(|t| &t.blocks).find_map(|b| match b {
            Block::Tool(call) if call.approval.is_some() => Some(call),
            _ => None,
        })
    }

    /// How many blocks fold.
    pub fn folds(&self) -> usize {
        self.turns.iter().flat_map(|t| &t.blocks).filter(|b| b.foldable()).count()
    }

    /// Whether the `n`th block that folds is unfolded.
    pub fn fold_open(&self, n: usize) -> bool {
        self.turns.iter().flat_map(|t| &t.blocks).filter(|b| b.foldable()).nth(n).is_some_and(|b| match b {
            Block::Reasoning { open, .. } => *open,
            Block::Tool(call) => call.open,
            _ => false,
        })
    }

    /// Folds or unfolds the `n`th block that folds.
    pub fn toggle(&mut self, n: usize) {
        if let Some(block) = self.turns.iter_mut().flat_map(|t| &mut t.blocks).filter(|b| b.foldable()).nth(n) {
            block.toggle();
        }
    }

    /// The assistant's turn in progress; one starts if the last turn is not the assistant's.
    fn assistant(&mut self) -> &mut Turn {
        if self.turns.last().is_none_or(|t| t.who != Who::Assistant) {
            self.turns.push(Turn { who: Who::Assistant, blocks: Vec::new() });
        }
        self.turns.last_mut().expect("just made sure there is one")
    }

    fn tool(&mut self, id: &str) -> Option<&mut ToolCall> {
        self.turns.iter_mut().rev().flat_map(|t| t.blocks.iter_mut().rev()).find_map(|b| match b {
            Block::Tool(call) if call.id == id => Some(call),
            _ => None,
        })
    }

    /// The last turn stops growing: its text stops arriving, its reasoning ends.
    fn settle(&mut self, at: Duration) {
        if let Some(turn) = self.turns.last_mut() {
            end_text(turn);
            end_reasoning(turn, at);
        }
    }

    /// What was running or waiting in the last turn is cancelled.
    fn cancel(&mut self) {
        let Some(turn) = self.turns.last_mut() else { return };
        for block in &mut turn.blocks {
            match block {
                Block::Tool(call) if matches!(call.state, State::Running | State::Waiting) => {
                    call.state = State::Cancelled;
                    call.approval = None;
                }
                Block::Plan(tasks) => {
                    for task in tasks.iter_mut().filter(|t| matches!(t.state, State::Running | State::Waiting)) {
                        task.state = State::Cancelled;
                    }
                }
                _ => {}
            }
        }
    }
}

fn end_text(turn: &mut Turn) {
    for block in &mut turn.blocks {
        if let Block::Text { streaming, .. } = block {
            *streaming = false;
        }
    }
}

fn end_reasoning(turn: &mut Turn, at: Duration) {
    for block in &mut turn.blocks {
        if let Block::Reasoning { started, took: took @ None, .. } = block {
            *took = Some(at.saturating_sub(*started));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn s(secs: f64) -> Duration {
        Duration::from_secs_f64(secs)
    }

    /// A conversation where the person asked something and the assistant started its turn.
    fn started() -> Conversation {
        let mut c = Conversation::new("demo-model", 200_000);
        c.apply(Event::Message { who: Who::You, text: "Rename the module.".into() }, s(0.0));
        c.apply(Event::Message { who: Who::Assistant, text: String::new() }, s(0.5));
        c
    }

    fn tool_start(id: &str) -> Event {
        Event::ToolStart { id: id.into(), name: "edit_file".into(), summary: "src/settings.rs".into(), args: String::new() }
    }

    fn last(c: &Conversation) -> &Block {
        c.turns.last().unwrap().blocks.last().unwrap()
    }

    #[test]
    fn a_message_starts_a_turn() {
        let c = started();
        assert_eq!(c.turns.len(), 2);
        assert_eq!(c.turns[0].who, Who::You);
        assert_eq!(c.turns[0].blocks, [Block::Text { text: "Rename the module.".into(), streaming: false }]);
        assert_eq!((c.turns[1].who, c.activity), (Who::Assistant, Activity::Thinking));
        assert!(!c.activity.takes_text());
    }

    #[test]
    fn the_reasoning_grows_then_folds_with_how_long_it_took() {
        let mut c = started();
        c.apply(Event::Reasoning("The field is read ".into()), s(1.0));
        c.apply(Event::Reasoning("in two places.".into()), s(3.0));
        assert_eq!(last(&c), &Block::Reasoning { text: "The field is read in two places.".into(), started: s(1.0), took: None, open: false });
        assert!(!last(&c).foldable(), "it folds once it ended");
        c.apply(Event::ReasoningEnd, s(5.0));
        assert_eq!(last(&c), &Block::Reasoning { text: "The field is read in two places.".into(), started: s(1.0), took: Some(s(4.0)), open: false });
        assert_eq!(c.folds(), 1);
        c.toggle(0);
        assert!(matches!(last(&c), Block::Reasoning { open: true, .. }));
    }

    #[test]
    fn text_grows_the_answer_piece_by_piece() {
        let mut c = started();
        c.apply(Event::Text("I'll rename ".into()), s(1.0));
        c.apply(Event::Text("the module.".into()), s(1.2));
        assert_eq!(last(&c), &Block::Text { text: "I'll rename the module.".into(), streaming: true });
        assert_eq!(c.activity, Activity::Writing);
        // another kind of block ends it: the next text is a new block
        c.apply(Event::Plan(vec![]), s(1.3));
        c.apply(Event::Text("Done.".into()), s(2.0));
        assert_eq!(c.turns[1].blocks[0], Block::Text { text: "I'll rename the module.".into(), streaming: false });
        assert_eq!(last(&c), &Block::Text { text: "Done.".into(), streaming: true });
    }

    #[test]
    fn a_plan_replaces_the_plan() {
        let mut c = started();
        let task = |title: &str, state| Task { title: title.into(), state };
        c.apply(Event::Plan(vec![task("Read", State::Running), task("Rename", State::Waiting)]), s(1.0));
        c.apply(Event::Plan(vec![task("Read", State::Done), task("Rename", State::Running)]), s(2.0));
        let plans: Vec<&Block> = c.turns[1].blocks.iter().filter(|b| matches!(b, Block::Plan(_))).collect();
        assert_eq!(plans, [&Block::Plan(vec![task("Read", State::Done), task("Rename", State::Running)])]);
    }

    #[test]
    fn a_tool_call_starts_running_and_ends_with_its_result() {
        let mut c = started();
        c.apply(tool_start("t1"), s(1.0));
        assert!(matches!(last(&c), Block::Tool(ToolCall { state: State::Running, started, .. }) if *started == s(1.0)));
        assert_eq!(c.activity, Activity::RunningTool);
        let diff = Diff { path: "src/settings.rs".into(), lines: vec![DiffLine { change: Change::Added, number: 3, text: "x".into() }] };
        c.apply(Event::ToolEnd { id: "t1".into(), state: State::Done, output: Some(Output::Diff(diff.clone())), duration: s(0.1) }, s(1.1));
        let Block::Tool(call) = last(&c) else { panic!("a tool call") };
        assert_eq!((call.state, call.duration, call.output.clone()), (State::Done, Some(s(0.1)), Some(Output::Diff(diff))));
        assert!(last(&c).foldable(), "a call with a result folds");
        assert_eq!(c.activity, Activity::Thinking);
    }

    #[test]
    fn an_approval_makes_the_agent_wait_and_the_answer_lets_it_go_on() {
        let mut c = started();
        c.apply(tool_start("t2"), s(1.0));
        c.apply(Event::Approval { id: "t2".into(), tool: "edit_file".into(), touches: "src/settings.rs  +1 -1".into(), risk: Risk::Low }, s(1.1));
        assert_eq!(c.activity, Activity::WaitingApproval);
        assert_eq!(c.pending().map(|p| p.id.as_str()), Some("t2"));
        assert_eq!(c.pending().unwrap().state, State::Waiting);
        c.answer("t2", Answer::Once, s(4.0));
        let Block::Tool(call) = last(&c) else { panic!("a tool call") };
        assert_eq!((call.state, call.answer, call.started), (State::Running, Some(Answer::Once), s(4.0)));
        assert!(c.pending().is_none());
        assert_eq!(c.activity, Activity::RunningTool);
        // an approval with no call before it makes one
        c.apply(Event::Approval { id: "t3".into(), tool: "run_tests".into(), touches: "cargo test".into(), risk: Risk::High }, s(5.0));
        assert_eq!(c.pending().map(|p| (p.name.as_str(), p.summary.as_str())), Some(("run_tests", "cargo test")));
        c.answer("t3", Answer::Deny, s(6.0));
        assert!(matches!(last(&c), Block::Tool(ToolCall { state: State::Cancelled, answer: Some(Answer::Deny), .. })));
    }

    #[test]
    fn usage_moves_the_context_meter() {
        let mut c = started();
        c.apply(Event::Usage { used: 12_400, limit: 200_000 }, s(1.0));
        assert_eq!((c.used, c.limit), (12_400, 200_000));
    }

    #[test]
    fn done_ends_the_turn_and_the_composer_takes_text() {
        let mut c = started();
        c.apply(Event::Reasoning("…".into()), s(1.0));
        c.apply(Event::Text("Done.".into()), s(2.0));
        c.apply(Event::Done, s(3.0));
        assert_eq!(c.activity, Activity::Ready);
        assert!(c.activity.takes_text());
        assert_eq!(last(&c), &Block::Text { text: "Done.".into(), streaming: false });
        assert!(matches!(c.turns[1].blocks[0], Block::Reasoning { took: Some(_), .. }), "the reasoning ended when the text came");
    }

    #[test]
    fn stopped_cancels_what_runs_and_ends_the_turn() {
        let mut c = started();
        c.apply(Event::Plan(vec![Task { title: "Rename".into(), state: State::Running }]), s(1.0));
        c.apply(tool_start("t1"), s(1.5));
        c.apply(Event::Approval { id: "t1".into(), tool: "edit_file".into(), touches: "x".into(), risk: Risk::Low }, s(1.6));
        c.apply(Event::Stopped, s(2.0));
        assert_eq!(c.activity, Activity::Stopped);
        assert!(c.activity.takes_text());
        assert!(c.pending().is_none(), "the call that asked is cancelled");
        assert!(matches!(last(&c), Block::Tool(ToolCall { state: State::Cancelled, .. })));
        assert_eq!(c.turns[1].blocks[0], Block::Plan(vec![Task { title: "Rename".into(), state: State::Cancelled }]));
    }

    #[test]
    fn an_error_ends_the_turn_with_its_message() {
        let mut c = started();
        c.apply(Event::Text("Let me".into()), s(1.0));
        c.apply(Event::Error("The model is not reachable.".into()), s(2.0));
        assert_eq!(c.activity, Activity::Error);
        assert!(c.activity.takes_text());
        assert_eq!(last(&c), &Block::Error("The model is not reachable.".into()));
        assert_eq!(c.turns[1].blocks[0], Block::Text { text: "Let me".into(), streaming: false });
    }
}
