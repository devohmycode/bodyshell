//! A local event log. Nothing in the recording is interpreted as a filesystem or provider request.
use crate::i18n::tr;
use serde::Serialize;
use serde_json::Value;
use std::sync::LazyLock;

static EVENTS: LazyLock<Vec<Value>> =
    LazyLock::new(|| serde_json::from_str(include_str!("recording.json")).unwrap_or_default());

#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum State {
    Running,
    Waiting,
    Stopped,
    Failed,
    Done,
    Cancelled,
}

impl State {
    fn active(self) -> bool {
        matches!(self, Self::Running | Self::Waiting)
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Running => tr("Working"),
            Self::Waiting => tr("Waiting"),
            Self::Stopped => tr("Run stopped"),
            Self::Failed => tr("Failed"),
            Self::Done => tr("Done"),
            Self::Cancelled => tr("Call cancelled"),
        }
    }
}

#[derive(Debug, Serialize)]
pub struct Call {
    #[serde(rename = "callId")]
    pub id: String,
    pub name: String,
    pub target: String,
    pub state: State,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub result: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub risk: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub decision: Option<String>,
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub interrupted: bool,
}

impl Call {
    pub fn outcome(&self) -> String {
        match (self.interrupted, self.result.is_some()) {
            (true, false) => tr("Interrupted · outcome unknown").into(),
            (true, true) => format!(
                "{} · {}",
                self.state.label(),
                tr("Result received after interruption")
            ),
            _ => self.state.label().into(),
        }
    }

    pub fn proposal(&self) -> Option<(&'static str, &'static str)> {
        match (self.name.as_str(), self.target.as_str()) {
            ("edit_file", "src/settings.rs  +1 -1") => {
                Some(("pub theme: String,", "pub theme: Theme,"))
            }
            _ => None,
        }
    }
}

// JSON numbers use the web player's safe integer range, including 1.0.
fn count(value: &Value) -> Option<u64> {
    let n = value.as_f64()?;
    (n.fract() == 0. && (0.0..=9_007_199_254_740_991.0).contains(&n)).then_some(n as u64)
}

fn progress<S: serde::Serializer>(pair: &Option<(u64, u64)>, s: S) -> Result<S::Ok, S::Error> {
    pair.map(|(completed, total)| serde_json::json!({ "completed": completed, "total": total }))
        .serialize(s)
}

#[derive(Debug, Serialize)]
pub struct Run {
    #[serde(rename = "conversationId")]
    conversation: String,
    #[serde(rename = "branchId")]
    pub branch: String,
    #[serde(rename = "runId")]
    pub id: String,
    seq: u64,
    pub state: State,
    #[serde(rename = "fromRunId", skip_serializing_if = "Option::is_none")]
    pub from: Option<String>,
    pub calls: Vec<Call>,
    pub text: String,
    #[serde(skip_serializing_if = "Option::is_none", serialize_with = "progress")]
    pub progress: Option<(u64, u64)>,
    #[serde(rename = "message", skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

fn field<'a>(event: &'a Value, key: &str) -> Option<&'a str> {
    event[key].as_str().filter(|s| !s.trim().is_empty())
}

impl Run {
    pub fn status(&self) -> String {
        self.state.label().to_owned()
    }

    fn finish(&mut self, state: State) {
        self.state = state;
        for call in &mut self.calls {
            if call.state.active() {
                call.interrupted = call.state == State::Running;
                call.state = State::Cancelled;
            }
        }
    }

    fn update(&mut self, event: &Value, kind: &str) -> Option<()> {
        let running = self.state == State::Running;
        let active = self.state.active();
        let id = field(event, "callId");
        match kind {
            "approval" | "tool-start" if running => {
                let id = id?;
                if self.calls.iter().any(|c| c.id == id) {
                    return None;
                }
                let risk = if kind == "approval" {
                    let risk = field(event, "risk")?;
                    if !matches!(risk, "low" | "medium" | "high") {
                        return None;
                    }
                    Some(risk.to_owned())
                } else {
                    None
                };
                let state = if risk.is_some() {
                    State::Waiting
                } else {
                    State::Running
                };
                self.calls.push(Call {
                    id: id.into(),
                    name: field(event, "name")?.into(),
                    target: field(event, "target")?.into(),
                    state,
                    risk,
                    decision: None,
                    result: None,
                    interrupted: false,
                });
                self.state = state;
            }
            "answer" if self.state == State::Waiting => {
                let id = id?;
                let call = self
                    .calls
                    .iter_mut()
                    .find(|c| c.id == id && c.state == State::Waiting)?;
                let answer = field(event, "decision")?;
                match answer {
                    "deny" | "expired" => {
                        call.decision = Some(answer.into());
                        self.finish(State::Stopped);
                    }
                    "once" | "always" => {
                        call.decision = Some(answer.into());
                        call.state = State::Running;
                        self.state = State::Running;
                    }
                    _ => return None,
                }
            }
            "tool-end" => {
                let id = id?;
                let call = self.calls.iter_mut().find(|c| c.id == id)?;
                if !(active && call.state == State::Running
                    || !active && call.interrupted && call.result.is_none())
                {
                    return None;
                }
                let result = event["result"].as_str()?;
                call.state = match field(event, "state")? {
                    "done" => State::Done,
                    "failed" => State::Failed,
                    "cancelled" => State::Cancelled,
                    _ => return None,
                };
                call.result = Some(result.into());
            }
            "progress" if running => {
                let done = count(&event["completed"])?;
                let total = count(&event["total"])?;
                if total == 0
                    || done > total
                    || self.progress.is_some_and(|(n, t)| done <= n || total != t)
                {
                    return None;
                }
                self.progress = Some((done, total));
            }
            "text" if running => self
                .text
                .push_str(event["piece"].as_str().filter(|s| !s.is_empty())?),
            "done" if active && !self.calls.iter().any(|c| c.state.active()) => {
                self.state = State::Done
            }
            "stopped" if active => self.finish(State::Stopped),
            "error" if active => {
                self.error = Some(field(event, "message")?.into());
                self.finish(State::Failed);
            }
            _ => return None,
        }
        Some(())
    }
}

#[derive(Default)]
pub struct Replay {
    pub runs: Vec<Run>,
    pub visible: bool,
    pub revision: u64,
    cursor: usize,
    pub invalid: bool,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Command {
    Open,
    Close,
    Restart,
    Answer(&'static str),
    Next,
}

impl Replay {
    // Records are sequenced independently on each branch. Rejected records never consume a sequence.
    fn apply(&mut self, event: &Value) -> Option<()> {
        let conversation = field(event, "conversationId")?;
        let branch = field(event, "branchId")?;
        let id = field(event, "runId")?;
        let kind = field(event, "type")?;
        let seq = count(&event["seq"])?;
        let same = |run: &Run| run.conversation == conversation && run.branch == branch;
        if let Some(run) = self.runs.iter_mut().find(|r| same(r) && r.id == id) {
            if run.seq + 1 != seq {
                return None;
            }
            run.update(event, kind)?;
            run.seq = seq;
        } else {
            if seq != 1 {
                return None;
            }
            let from = match kind {
                "start" => None,
                "resume" => {
                    let parent = field(event, "fromRunId")?;
                    self.runs.iter().find(|r| {
                        same(r)
                            && r.id == parent
                            && matches!(r.state, State::Stopped | State::Failed)
                    })?;
                    Some(parent.into())
                }
                _ => return None,
            };
            self.runs.push(Run {
                conversation: conversation.into(),
                branch: branch.into(),
                id: id.into(),
                seq,
                from,
                state: State::Running,
                text: String::new(),
                calls: Vec::new(),
                progress: None,
                error: None,
            });
        }
        Some(())
    }

    pub fn next(&self) -> Option<&'static str> {
        if self.invalid {
            return None;
        }
        match EVENTS.get(self.cursor)?["type"].as_str()? {
            "resume" => Some(tr("Resume")),
            "start" => Some(tr("Open main branch")),
            _ => None,
        }
    }

    // Only the current UI can answer. A stale click, even after a restart, cannot advance another run.
    pub fn dispatch(&mut self, revision: u64, command: Command) {
        if revision != self.revision {
            return;
        }
        match command {
            Command::Open if !self.visible => {
                self.visible = true;
                if !self.runs.is_empty() {
                    self.revision += 1;
                    return;
                }
            }
            Command::Close if self.visible => {
                self.visible = false;
                self.revision += 1;
                return;
            }
            Command::Restart if self.visible => {
                self.runs.clear();
                self.cursor = 0;
                self.invalid = false;
            }
            Command::Answer(decision) if self.visible => {
                let Some(record) = EVENTS.get(self.cursor).filter(|e| e["type"] == "answer") else {
                    return;
                };
                let mut answer = record.clone();
                answer["decision"] = decision.into();
                if self.apply(&answer).is_none() {
                    return;
                }
                self.cursor += 1;
                // An alternative choice must not consume events that assumed the opposite answer.
                if decision == "deny" || decision == "expired" {
                    if record["decision"] != "deny" {
                        self.cursor = EVENTS.len();
                    }
                } else if record["decision"] == "deny" {
                    let mut completion = record.clone();
                    let Some((_, replacement)) = self
                        .runs
                        .last()
                        .and_then(|run| run.calls.last())
                        .and_then(Call::proposal)
                    else {
                        self.invalid = true;
                        self.revision += 1;
                        return;
                    };
                    let seq = count(&record["seq"]).unwrap_or_default();
                    completion["seq"] = (seq + 1).into();
                    completion["type"] = "tool-end".into();
                    completion["state"] = "done".into();
                    completion["result"] = replacement.into();
                    self.invalid = self.apply(&completion).is_none();
                    completion["seq"] = (seq + 2).into();
                    completion["type"] = "done".into();
                    self.invalid = self.invalid || self.apply(&completion).is_none();
                }
                self.revision += 1;
                if EVENTS.get(self.cursor).is_none_or(|e| e["type"] == "start") {
                    return;
                }
            }
            Command::Next if self.visible && self.next().is_some() => {}
            _ => return,
        }
        self.revision += 1;
        if EVENTS.is_empty() {
            self.invalid = true;
        }
        while let Some(record) = EVENTS.get(self.cursor) {
            if self.apply(record).is_none() {
                self.invalid = true;
                return;
            }
            self.cursor += 1;
            if matches!(
                record["type"].as_str(),
                Some("approval" | "stopped" | "error" | "done")
            ) {
                break;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn replay_recording() {
        let mut replay = Replay::default();
        for event in EVENTS.iter() {
            replay.apply(event).unwrap();
            let history = serde_json::to_value(&replay.runs).unwrap();
            println!("history={history}");
            assert!(replay.apply(event).is_none());
            assert_eq!(serde_json::to_value(&replay.runs).unwrap(), history);
        }
        let mut ui = Replay::default();
        use Command::*;
        for command in [Open, Answer("deny"), Next, Answer("once"), Next, Next] {
            ui.dispatch(ui.revision, command);
        }
        assert_eq!(
            serde_json::to_value(&ui.runs).unwrap(),
            serde_json::to_value(&replay.runs).unwrap()
        );
        assert_eq!(ui.runs.len(), 4);
        assert_eq!(ui.runs[0].state, State::Stopped);
        assert_eq!(ui.runs[0].calls[1].decision.as_deref(), Some("deny"));
        assert_eq!(ui.runs[1].state, State::Failed);
        assert!(ui.runs[2].calls[0].interrupted);
        assert_eq!(ui.runs[3].from.as_deref(), Some("retry"));
        assert_eq!(ui.runs[3].state, State::Done);
        assert!(ui.next().is_none());
    }

    #[test]
    fn stale_answers_and_alternate_choices() {
        use Command::*;
        let mut ui = Replay::default();
        ui.dispatch(0, Open);
        let old = ui.revision;
        ui.dispatch(old, Close);
        ui.dispatch(ui.revision, Open);
        ui.dispatch(old, Answer("deny"));
        ui.dispatch(ui.revision, Next);
        assert_eq!(ui.runs[0].state, State::Waiting);
        ui.dispatch(ui.revision, Answer("always"));
        assert_eq!(ui.runs[0].state, State::Done);
        ui.dispatch(ui.revision, Next);
        assert_eq!(ui.runs[1].state, State::Waiting);
        ui.dispatch(ui.revision, Answer("deny"));
        ui.dispatch(ui.revision, Next);
        assert_eq!(ui.runs.len(), 2);
        assert_eq!(ui.runs[1].state, State::Stopped);
        assert_eq!(ui.runs[1].calls.len(), 3);
        ui.dispatch(ui.revision, Restart);
        ui.dispatch(old, Answer("once"));
        assert_eq!(ui.runs.len(), 1);
        assert_eq!(ui.runs[0].state, State::Waiting);
    }

    #[test]
    fn progress_accepts_web_integers() {
        assert_eq!(count(&json!(1.0)), Some(1));
        assert_eq!(count(&json!(4_294_967_296_u64)), Some(4_294_967_296));
        assert_eq!(count(&json!(9_007_199_254_740_992_u64)), None);
        assert_eq!(count(&json!(1.5)), None);
    }

    #[test]
    fn ordered_results_and_late_completion() {
        let mut replay = Replay::default();
        assert!(replay.apply(&EVENTS[1]).is_none());
        for event in EVENTS.iter().take(22) {
            replay.apply(event).unwrap();
        }
        assert_eq!(
            replay.runs[2].calls[0].outcome(),
            tr("Interrupted · outcome unknown")
        );
        let late = json!({"conversationId":"settings","branchId":"main","runId":"retry","seq":4,
            "type":"tool-end","callId":"tests","state":"done","result":"ok"});
        replay.apply(&late).unwrap();
        assert_eq!(replay.runs[2].state, State::Stopped);
        assert_eq!(replay.runs[2].calls[0].result.as_deref(), Some("ok"));
        assert!(
            replay.runs[2].calls[0]
                .outcome()
                .contains(State::Done.label())
        );
        let mut other = late;
        other["seq"] = 5.into();
        assert!(replay.apply(&other).is_none());
        let mut resume = EVENTS[22].clone();
        resume["branchId"] = "preview".into();
        assert!(replay.apply(&resume).is_none());
    }
}
