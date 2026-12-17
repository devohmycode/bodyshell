//! The demo: a script of events with the time to wait before each, played when a message is sent, so that the page is
//! alive at once. The first message plays a sample exchange (reasoning, a plan, three tool calls, one of which asks
//! first); the next ones play a shorter exchange that calls the same tool, which shows what Always allow does.
//! Answering the approval lets the script go on; Deny cancels the call and closes the turn; Esc stops it.
//!
//! The sample exchange (its messages, file names and code) is data in English only; replace this file's [`Demo`] with
//! a source of the same events to plug a real agent in (see [`super::Source`]).

use std::time::Duration;

use super::Source;
use super::events::{Answer, Change, Code, Diff, DiffLine, Event, Output, Risk, State, Task, Who};

/// The model the status line names.
pub const MODEL: &str = "demo-model";
/// Its context's limit, in tokens.
pub const LIMIT: u64 = 200_000;

/// An event and the time to wait before it.
#[derive(Clone, Debug)]
pub struct Step {
    pub wait: Duration,
    pub event: Event,
}

/// The steps of an exchange, and the ones it ends with when its approval is denied.
#[derive(Clone, Debug)]
pub struct Script {
    pub steps: Vec<Step>,
    pub denied: Vec<Step>,
}

fn step(ms: u64, event: Event) -> Step {
    Step { wait: Duration::from_millis(ms), event }
}

fn text(piece: &str) -> Event {
    Event::Text(piece.to_string())
}

fn plan(states: [State; 3]) -> Event {
    let titles = ["Read the module", "Rename it", "Run the tests"];
    Event::Plan(titles.iter().zip(states).map(|(title, state)| Task { title: title.to_string(), state }).collect())
}

fn start(id: &str, name: &str, summary: &str, args: &str) -> Event {
    Event::ToolStart { id: id.into(), name: name.into(), summary: summary.into(), args: args.into() }
}

fn ask(id: &str, touches: &str) -> Event {
    Event::Approval { id: id.into(), tool: "edit_file".into(), touches: touches.into(), risk: Risk::Low }
}

fn end(id: &str, state: State, output: Option<Output>, ms: u64) -> Event {
    Event::ToolEnd { id: id.into(), state, output, duration: Duration::from_millis(ms) }
}

fn diff(path: &str, lines: &[(Change, u32, &str)]) -> Output {
    Output::Diff(Diff {
        path: path.into(),
        lines: lines.iter().map(|(change, number, text)| DiffLine { change: *change, number: *number, text: text.to_string() }).collect(),
    })
}

const SETTINGS: &str = "use serde::Deserialize;\n\n/// The user's settings.\n#[derive(Deserialize)]\npub struct Settings {\n    pub theme: String,\n    pub language: String,\n    pub symbols: String,\n    pub pane: bool,\n}\n\nimpl Default for Settings {\n    fn default() -> Self {\n        Self {\n            theme: \"system\".into(),\n            language: \"system\".into(),\n            symbols: \"unicode\".into(),\n            pane: true,\n        }\n    }\n}";

const TESTS: &str = "running 12 tests\ntest settings::tests::the_file_is_read_back ... ok\ntest settings::tests::a_missing_file_gives_the_defaults ... ok\ntest settings::tests::the_theme_is_a_theme ... ok\ntest result: ok. 12 passed; 0 failed";

/// The first exchange: rename a field, with an approval before the edit.
pub fn first() -> Script {
    use State::{Cancelled, Done, Running, Waiting};
    let steps = vec![
        step(400, Event::Message { who: Who::Assistant, text: String::new() }),
        step(300, Event::Reasoning("The field is read in two places, ".into())),
        step(2000, Event::Reasoning("and one test names it.".into())),
        step(2000, Event::ReasoningEnd),
        step(300, text("I'll rename the module, ")),
        step(200, text("then run the tests.")),
        step(300, plan([Running, Waiting, Waiting])),
        step(100, start("t1", "read_file", "src/settings.rs", "path: src/settings.rs")),
        step(200, end("t1", Done, Some(Output::Code(Code { language: "rust".into(), lines: SETTINGS.lines().map(String::from).collect() })), 200)),
        step(100, Event::Usage { used: 12_400, limit: LIMIT }),
        step(100, plan([Done, Running, Waiting])),
        step(300, start("t2", "edit_file", "src/settings.rs", "")),
        step(100, ask("t2", "src/settings.rs  +1 -1")),
        step(
            100,
            end(
                "t2",
                Done,
                Some(diff(
                    "src/settings.rs",
                    &[
                        (Change::Same, 12, "pub struct Settings {"),
                        (Change::Removed, 13, "    pub theme: String,"),
                        (Change::Added, 13, "    pub theme: Theme,"),
                        (Change::Same, 14, "    pub language: String,"),
                    ],
                )),
                100,
            ),
        ),
        step(200, plan([Done, Done, Running])),
        step(200, start("t3", "run_tests", "cargo test", "command: cargo test")),
        step(3400, end("t3", Done, Some(Output::Text(TESTS.into())), 3400)),
        step(200, plan([Done, Done, Done])),
        step(300, text("Done: `Settings.theme` is now a `Theme`, and the 12 tests pass.")),
        step(100, Event::Usage { used: 15_800, limit: LIMIT }),
        step(100, Event::Done),
    ];
    let denied = vec![
        step(200, end("t2", Cancelled, None, 0)),
        step(200, plan([Done, Cancelled, Cancelled])),
        step(300, text("Understood: I left src/settings.rs as it was.")),
        step(100, Event::Done),
    ];
    Script { steps, denied }
}

/// The next exchanges: show the new type, then edit it with the same tool.
pub fn next() -> Script {
    let steps = vec![
        step(400, Event::Message { who: Who::Assistant, text: String::new() }),
        step(100, Event::Usage { used: 18_200, limit: LIMIT }),
        step(300, text("It is an enum with the three choices of the Appearance page:\n")),
        step(300, text("```rust\npub enum Theme {\n")),
        step(300, text("    System,\n")),
        step(300, text("    Dark,\n")),
        step(300, text("    Light")),
        step(300, text(",\n}\n```\n")),
        step(300, text("I'll make System its default.")),
        step(200, start("t4", "edit_file", "src/theme.rs", "")),
        step(100, ask("t4", "src/theme.rs  +2 -0")),
        step(
            100,
            end(
                "t4",
                State::Done,
                Some(diff(
                    "src/theme.rs",
                    &[
                        (Change::Added, 1, "#[derive(Default)]"),
                        (Change::Same, 2, "pub enum Theme {"),
                        (Change::Added, 3, "    #[default]"),
                        (Change::Same, 4, "    System,"),
                    ],
                )),
                100,
            ),
        ),
        step(300, text("Done: `Theme` now defaults to `System`.")),
        step(100, Event::Usage { used: 18_900, limit: LIMIT }),
        step(100, Event::Done),
    ];
    let denied = vec![step(200, end("t4", State::Cancelled, None, 0)), step(300, text("Understood: I left src/theme.rs as it was.")), step(100, Event::Done)];
    Script { steps, denied }
}

/// The player: it sends the script's events when their time comes, on the clock the page gives it.
#[derive(Clone, Debug, Default)]
pub struct Demo {
    /// The steps left to play.
    steps: Vec<Step>,
    /// The steps to play instead when the approval is denied.
    denied: Vec<Step>,
    /// When the next step is due.
    due: Duration,
    /// The approval the script waits for.
    waiting: Option<String>,
    /// How many messages were answered.
    exchanges: usize,
}

impl Demo {
    fn play(&mut self, script: Script, at: Duration) {
        self.steps = script.steps;
        self.denied = script.denied;
        self.waiting = None;
        self.due = at + self.steps.first().map_or(Duration::ZERO, |s| s.wait);
    }
}

impl Source for Demo {
    fn demo_action(&mut self, at: Duration, resume: bool) -> bool {
        self.stop();
        if resume {
            self.exchanges = self.exchanges.saturating_sub(1);
            self.send("", at);
        }
        true
    }

    fn send(&mut self, _text: &str, at: Duration) {
        let script = if self.exchanges == 0 { first() } else { next() };
        self.exchanges += 1;
        self.play(script, at);
    }

    fn poll(&mut self, at: Duration) -> Vec<(Duration, Event)> {
        let mut events = Vec::new();
        while self.waiting.is_none() && !self.steps.is_empty() && self.due <= at {
            let step = self.steps.remove(0);
            let when = self.due;
            if let Event::Approval { id, .. } = &step.event {
                self.waiting = Some(id.clone());
            }
            events.push((when, step.event));
            if let Some(next) = self.steps.first() {
                self.due = when + next.wait;
            }
        }
        events
    }

    fn answer(&mut self, id: &str, answer: Answer, at: Duration) {
        if self.waiting.as_deref() != Some(id) {
            return;
        }
        self.waiting = None;
        if answer == Answer::Deny {
            let denied = std::mem::take(&mut self.denied);
            self.play(Script { steps: denied, denied: Vec::new() }, at);
        } else {
            self.due = at + self.steps.first().map_or(Duration::ZERO, |s| s.wait);
        }
    }

    fn stop(&mut self) {
        self.steps.clear();
        self.denied.clear();
        self.waiting = None;
    }

    fn busy(&self) -> bool {
        !self.steps.is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn s(secs: f64) -> Duration {
        Duration::from_secs_f64(secs)
    }

    #[test]
    fn the_script_plays_on_the_clock_and_waits_for_the_approval() {
        let mut demo = Demo::default();
        demo.send("Rename it.", s(1.0));
        assert!(demo.busy());
        assert!(demo.poll(s(1.3)).is_empty(), "the first event comes 0.4 s after the message");
        let events = demo.poll(s(1.4));
        assert_eq!(events, [(s(1.4), Event::Message { who: Who::Assistant, text: String::new() })]);
        // everything up to the approval, each event at its own time
        let events = demo.poll(s(60.0));
        let (when, last) = events.last().unwrap();
        assert!(matches!(last, Event::Approval { id, .. } if id == "t2"), "{last:?}");
        assert_eq!(*when, s(1.4 + 0.3 + 2.0 + 2.0 + 0.3 + 0.2 + 0.3 + 0.1 + 0.2 + 0.1 + 0.1 + 0.3 + 0.1));
        assert!(demo.poll(s(120.0)).is_empty(), "it waits for the answer");
        demo.answer("t2", Answer::Once, s(120.0));
        let events = demo.poll(s(200.0));
        assert!(matches!(events.last(), Some((_, Event::Done))));
        assert!(!demo.busy());
    }

    #[test]
    fn deny_closes_the_turn_and_stop_ends_the_script() {
        let mut demo = Demo::default();
        demo.send("Rename it.", Duration::ZERO);
        demo.poll(s(60.0));
        demo.answer("t2", Answer::Deny, s(60.0));
        let events: Vec<Event> = demo.poll(s(70.0)).into_iter().map(|(_, e)| e).collect();
        assert!(matches!(events[0], Event::ToolEnd { state: State::Cancelled, .. }));
        assert_eq!(events.last(), Some(&Event::Done));
        // the next message plays the shorter exchange; Esc stops it
        demo.send("Show me the new type.", s(80.0));
        let events = demo.poll(s(81.0));
        assert!(events.iter().any(|(_, e)| matches!(e, Event::Usage { used: 18_200, .. })));
        demo.stop();
        assert!(!demo.busy());
        assert!(demo.poll(s(200.0)).is_empty());
    }
}
