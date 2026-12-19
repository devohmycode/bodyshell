//! Live agents: the coding agents installed on the machine, driven from the Conversation page. An agent runs as a
//! program of its own; its adapter starts it for a turn, writes it the message, and reads back what it does as
//! [`AgentEvent`]s, the one vocabulary every agent is told in. A [`Turn`] folds those events into what the page shows.
//!
//! Claude Code is the first agent ([`claude`]). Another agent is one more adapter that turns its own messages into
//! [`AgentEvent`]s: nothing else changes.

pub mod claude;

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{Receiver, TryRecvError};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use serde_json::Value;

/// How far an agent may go on its own, as the composer's access chip sets it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Access {
    /// It reads and plans; anything that needs leave is refused, until approvals reach the page.
    Ask,
    /// It plans first and changes nothing.
    Plan,
    /// It edits files in its folder without asking.
    Act,
}

/// What a turn asks of an agent.
#[derive(Clone, Debug)]
pub struct RunRequest {
    pub prompt: String,
    /// The agent's own name for the model ("opus", "sonnet"…), or its default.
    pub model: Option<String>,
    /// How hard it thinks: "low", "medium", "high" or "max".
    pub effort: Option<String>,
    pub access: Access,
    /// The folder it works in.
    pub cwd: PathBuf,
    /// The agent's session to carry on, so that it remembers the turns before.
    pub resume: Option<String>,
}

/// What an agent does during a turn, in the words every adapter uses.
#[derive(Clone, Debug, PartialEq)]
pub enum AgentEvent {
    /// The agent is up: its session (to resume) and the model it took.
    Started { session: String, model: String },
    /// A piece of the reply.
    Text(String),
    /// A piece of its thinking.
    Reasoning(String),
    /// It calls a tool.
    ToolStarted { id: String, name: String, input: Value },
    /// The tool answered.
    ToolDone { id: String, output: String, failed: bool },
    /// What the turn cost.
    Usage { input_tokens: u64, output_tokens: u64, cost_usd: Option<f64> },
    /// The turn is over.
    Done,
    /// The turn broke off, and why, in the agent's words (empty when it gave none).
    Failed(String),
    /// The turn was stopped on request.
    Interrupted,
}

/// An agent the app can drive.
pub trait Agent {
    /// Its provider's id in `crate::ai::provider` (its mark and colours).
    fn provider(&self) -> &'static str;
    /// Starts a turn. The events arrive on the run's channel until `Done`, `Failed` or `Interrupted`.
    fn run(&self, request: RunRequest) -> Run;
}

/// A turn under way: its events as they come, and the means to stop it.
pub struct Run {
    pub events: Receiver<AgentEvent>,
    pub stop: Stopper,
}

impl Run {
    /// The events that have arrived, and whether the run has ended (its channel closed).
    pub fn drain(&self) -> (Vec<AgentEvent>, bool) {
        let mut out = Vec::new();
        loop {
            match self.events.try_recv() {
                Ok(event) => out.push(event),
                Err(TryRecvError::Empty) => return (out, false),
                Err(TryRecvError::Disconnected) => return (out, true),
            }
        }
    }
}

/// Stops a run: kills the agent's program, and marks the run as stopped on request (so its end reads `Interrupted`,
/// not `Failed`).
#[derive(Clone, Default)]
pub struct Stopper {
    child: Arc<Mutex<Option<std::process::Child>>>,
    asked: Arc<AtomicBool>,
}

impl Stopper {
    pub fn new(child: std::process::Child) -> Self {
        Self { child: Arc::new(Mutex::new(Some(child))), asked: Arc::default() }
    }

    pub fn stop(&self) {
        self.asked.store(true, Ordering::SeqCst);
        if let Ok(mut child) = self.child.lock()
            && let Some(child) = child.as_mut()
        {
            let _ = child.kill();
        }
    }

    pub fn asked(&self) -> bool {
        self.asked.load(Ordering::SeqCst)
    }

    /// Waits for the program to end.
    pub fn wait(&self) {
        // (the program stays in the lock, so that `stop` can still kill it: this polls instead of blocking on it)
        loop {
            let Ok(mut slot) = self.child.lock() else { return };
            match slot.as_mut().map(|c| c.try_wait()) {
                Some(Ok(None)) => {}
                _ => {
                    *slot = None;
                    return;
                }
            }
            drop(slot);
            std::thread::sleep(Duration::from_millis(50));
        }
    }
}

/// Where a turn stands.
#[derive(Clone, Debug, PartialEq)]
pub enum TurnState {
    Running,
    Done,
    Failed(String),
    Interrupted,
}

/// A tool the agent called during a turn.
#[derive(Clone, Debug, PartialEq)]
pub struct ToolCall {
    pub id: String,
    pub name: String,
    /// What it acted on: the command, the file, the pattern.
    pub target: String,
    /// `None` while it runs; then whether it failed.
    pub failed: Option<bool>,
    /// The first line of what it answered.
    pub note: String,
}

/// One turn of a live conversation, as the page shows it.
#[derive(Clone, Debug)]
pub struct Turn {
    pub text: String,
    pub reasoning: String,
    pub tools: Vec<ToolCall>,
    pub state: TurnState,
    pub started: Instant,
    /// How long it took, once over.
    pub took: Option<Duration>,
    pub session: Option<String>,
    pub model: Option<String>,
    pub tokens: Option<(u64, u64)>,
    pub cost_usd: Option<f64>,
    pub thought_open: bool,
    pub activity_open: bool,
}

impl Turn {
    pub fn new() -> Self {
        Self {
            text: String::new(),
            reasoning: String::new(),
            tools: Vec::new(),
            state: TurnState::Running,
            started: Instant::now(),
            took: None,
            session: None,
            model: None,
            tokens: None,
            cost_usd: None,
            thought_open: false,
            activity_open: true,
        }
    }

    pub fn running(&self) -> bool {
        self.state == TurnState::Running
    }

    /// Takes one event into the turn.
    pub fn apply(&mut self, event: AgentEvent) {
        match event {
            AgentEvent::Started { session, model } => {
                self.session = Some(session);
                self.model = Some(model);
            }
            AgentEvent::Text(piece) => self.text.push_str(&piece),
            AgentEvent::Reasoning(piece) => self.reasoning.push_str(&piece),
            AgentEvent::ToolStarted { id, name, input } => {
                let target = target_of(&name, &input);
                self.tools.push(ToolCall { id, name, target, failed: None, note: String::new() });
            }
            AgentEvent::ToolDone { id, output, failed } => {
                if let Some(tool) = self.tools.iter_mut().rev().find(|t| t.id == id) {
                    tool.failed = Some(failed);
                    tool.note = first_line(&output, 60);
                }
            }
            AgentEvent::Usage { input_tokens, output_tokens, cost_usd } => {
                self.tokens = Some((input_tokens, output_tokens));
                self.cost_usd = cost_usd;
            }
            AgentEvent::Done => self.end(TurnState::Done),
            AgentEvent::Failed(why) => self.end(TurnState::Failed(why)),
            AgentEvent::Interrupted => self.end(TurnState::Interrupted),
        }
    }

    fn end(&mut self, state: TurnState) {
        if !self.running() {
            return;
        }
        self.state = state;
        self.took = Some(self.started.elapsed());
        // a tool still open when the turn ends did not finish
        for tool in self.tools.iter_mut().filter(|t| t.failed.is_none()) {
            tool.failed = Some(self.state != TurnState::Done);
        }
    }
}

impl Default for Turn {
    fn default() -> Self {
        Self::new()
    }
}

/// What a tool acted on, read from its input: the command, the file, the pattern, the address.
pub fn target_of(name: &str, input: &Value) -> String {
    let field = |key: &str| input.get(key).and_then(Value::as_str);
    let found = match name {
        "Bash" | "PowerShell" => field("command"),
        "Read" | "Edit" | "Write" | "MultiEdit" | "NotebookEdit" => field("file_path").or_else(|| field("notebook_path")),
        "Grep" | "Glob" => field("pattern"),
        "WebFetch" => field("url"),
        "WebSearch" => field("query"),
        "Task" | "Agent" => field("description"),
        _ => None,
    };
    let text = found.map(str::to_string).unwrap_or_else(|| {
        // any other tool: its first text field
        input.as_object().and_then(|o| o.values().find_map(Value::as_str)).unwrap_or_default().to_string()
    });
    first_line(&text, 80)
}

/// The first line of a text, cut to `max` characters.
pub fn first_line(text: &str, max: usize) -> String {
    let line = text.trim().lines().next().unwrap_or_default().trim();
    if line.chars().count() > max {
        let cut: String = line.chars().take(max.saturating_sub(1)).collect();
        format!("{cut}…")
    } else {
        line.to_string()
    }
}

/// Finds a program on the PATH (with the system's executable extensions on Windows).
pub fn find_on_path(name: &str) -> Option<PathBuf> {
    let exts: &[&str] = if cfg!(windows) { &["exe", "cmd", "bat"] } else { &[""] };
    let path = std::env::var_os("PATH")?;
    std::env::split_paths(&path).find_map(|dir| {
        exts.iter().map(|ext| if ext.is_empty() { dir.join(name) } else { dir.join(format!("{name}.{ext}")) }).find(|p| p.is_file())
    })
}

/// A command for a program, run through `cmd /C` when it is a Windows script, and without a console window of its
/// own (the app is a windowed program: each console program it starts would otherwise open one).
pub fn command(program: &std::path::Path) -> std::process::Command {
    let script = program.extension().is_some_and(|e| e.eq_ignore_ascii_case("cmd") || e.eq_ignore_ascii_case("bat"));
    #[allow(unused_mut)]
    let mut command = if script {
        let mut c = std::process::Command::new("cmd");
        c.arg("/C").arg(program);
        c
    } else {
        std::process::Command::new(program)
    };
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt as _;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    command
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn tool(id: &str, name: &str, input: Value) -> AgentEvent {
        AgentEvent::ToolStarted { id: id.into(), name: name.into(), input }
    }

    #[test]
    fn a_turn_folds_its_events() {
        let mut turn = Turn::new();
        for event in [
            AgentEvent::Started { session: "s1".into(), model: "claude-sonnet".into() },
            AgentEvent::Reasoning("Look at the ".into()),
            AgentEvent::Reasoning("tests.".into()),
            tool("t1", "Bash", json!({"command": "cargo test\n--quiet", "description": "Run the tests"})),
            tool("t2", "Read", json!({"file_path": "src/main.rs"})),
            AgentEvent::ToolDone { id: "t1".into(), output: "test result: ok. 3 passed\nmore".into(), failed: false },
            AgentEvent::Text("All ".into()),
            AgentEvent::Text("good.".into()),
            AgentEvent::Usage { input_tokens: 10, output_tokens: 4, cost_usd: Some(0.01) },
            AgentEvent::Done,
        ] {
            turn.apply(event);
        }
        assert_eq!(turn.session.as_deref(), Some("s1"));
        assert_eq!(turn.reasoning, "Look at the tests.");
        assert_eq!(turn.text, "All good.");
        assert_eq!(turn.tools[0].target, "cargo test");
        assert_eq!(turn.tools[0].note, "test result: ok. 3 passed");
        assert_eq!(turn.tools[0].failed, Some(false));
        // the read never answered: the turn's end closes it
        assert_eq!(turn.tools[1].target, "src/main.rs");
        assert_eq!(turn.tools[1].failed, Some(false));
        assert_eq!(turn.tokens, Some((10, 4)));
        assert_eq!(turn.state, TurnState::Done);
        assert!(turn.took.is_some());
    }

    #[test]
    fn a_stopped_turn_stays_stopped() {
        let mut turn = Turn::new();
        turn.apply(tool("t1", "Grep", json!({"pattern": "fn main"})));
        turn.apply(AgentEvent::Interrupted);
        turn.apply(AgentEvent::Failed("late".into()));
        assert_eq!(turn.state, TurnState::Interrupted);
        assert_eq!(turn.tools[0].failed, Some(true));
    }

    #[test]
    fn long_targets_are_cut() {
        assert_eq!(first_line("abcdef", 4), "abc…");
        assert_eq!(target_of("mcp__x__y", &json!({"n": 1, "q": "find it"})), "find it");
    }
}
