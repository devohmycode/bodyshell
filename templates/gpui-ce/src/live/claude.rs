//! Claude Code, driven through its own program: `claude --print` with JSON lines both ways. Each turn starts the
//! program in the conversation's folder, writes it the message, closes its input and reads what it prints until the
//! `result` line; the next turn carries on the same session with `--resume`. Stopping a turn kills the program.
//!
//! Its messages, as Claude Code 2.1 prints them with `--output-format stream-json --include-partial-messages`:
//! `system`/`init` (the session and the model), `stream_event`s that carry the reply and the thinking as they are
//! written, `assistant` messages that hold the tools it calls, `user` messages that hold the tools' answers, and the
//! closing `result` (its cost and whether it failed).

use std::io::{BufRead, BufReader, Read, Write};
use std::path::PathBuf;
use std::process::Stdio;
use std::sync::mpsc::{self, Sender};
use std::sync::{Arc, Mutex};

use serde_json::{Value, json};

use super::{Access, Agent, AgentEvent, Run, RunRequest, Stopper};

/// Claude Code, found on this machine.
pub struct ClaudeCode {
    program: PathBuf,
}

impl ClaudeCode {
    /// Claude Code if it is installed: the program `CLAUDE_CODE_EXECUTABLE` names, or `claude` on the PATH, or where
    /// its installer puts it (`~/.local/bin`).
    pub fn find() -> Option<Self> {
        let named = std::env::var_os("CLAUDE_CODE_EXECUTABLE").map(PathBuf::from).filter(|p| p.is_file());
        let installed = || {
            let file = if cfg!(windows) { "claude.exe" } else { "claude" };
            dirs::home_dir().map(|h| h.join(".local").join("bin").join(file)).filter(|p| p.is_file())
        };
        named.or_else(|| super::find_on_path("claude")).or_else(installed).map(|program| Self { program })
    }

    /// The program's arguments for a turn.
    pub fn args(request: &RunRequest) -> Vec<String> {
        let mut args: Vec<String> =
            ["--print", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--include-partial-messages"]
                .map(String::from)
                .to_vec();
        let mode = match request.access {
            Access::Ask => "default",
            Access::Plan => "plan",
            Access::Act => "acceptEdits",
        };
        args.extend(["--permission-mode".into(), mode.into()]);
        if let Some(model) = &request.model {
            args.extend(["--model".into(), model.clone()]);
        }
        if let Some(effort) = &request.effort {
            args.extend(["--effort".into(), effort.clone()]);
        }
        if let Some(session) = &request.resume {
            args.extend(["--resume".into(), session.clone()]);
        }
        args
    }
}

impl Agent for ClaudeCode {
    fn provider(&self) -> &'static str {
        "claudecode"
    }

    fn run(&self, request: RunRequest) -> Run {
        let (tx, events) = mpsc::channel();
        let mut command = super::command(&self.program);
        command.args(Self::args(&request)).current_dir(&request.cwd).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
        let mut child = match command.spawn() {
            Ok(child) => child,
            Err(e) => {
                let _ = tx.send(AgentEvent::Failed(e.to_string()));
                return Run { events, stop: Stopper::default() };
            }
        };
        let (stdin, stdout, stderr) = (child.stdin.take(), child.stdout.take(), child.stderr.take());
        let stop = Stopper::new(child);

        // the message, then the end of the input: the program answers this one message and ends
        if let Some(mut stdin) = stdin {
            let message = json!({ "type": "user", "message": { "role": "user", "content": request.prompt } });
            let _ = writeln!(stdin, "{message}");
        }
        // what it says on its error stream, kept for a turn that ends without its result
        let said = Arc::new(Mutex::new(String::new()));
        if let Some(mut stderr) = stderr {
            let said = said.clone();
            std::thread::spawn(move || {
                let mut text = String::new();
                let _ = stderr.read_to_string(&mut text);
                if let Ok(mut said) = said.lock() {
                    *said = text;
                }
            });
        }
        let reader_stop = stop.clone();
        std::thread::spawn(move || read(stdout, tx, reader_stop, said));
        Run { events, stop }
    }
}

/// Reads the program's lines until it ends, sending what they say; then the turn's end if no `result` said it.
fn read(stdout: Option<std::process::ChildStdout>, tx: Sender<AgentEvent>, stop: Stopper, said: Arc<Mutex<String>>) {
    let mut ended = false;
    if let Some(stdout) = stdout {
        let mut parser = Parser::default();
        for line in BufReader::new(stdout).lines() {
            let Ok(line) = line else { break };
            for event in parser.events(&line) {
                ended |= matches!(event, AgentEvent::Done | AgentEvent::Failed(_));
                if tx.send(event).is_err() {
                    stop.stop();
                    return;
                }
            }
        }
    }
    stop.wait();
    if stop.asked() {
        let _ = tx.send(AgentEvent::Interrupted);
    } else if !ended {
        // the last thing it said on its error stream; empty when it said nothing (the page words that case)
        let text = said.lock().map(|s| s.clone()).unwrap_or_default();
        let why = super::first_line(text.lines().rev().find(|l| !l.trim().is_empty()).unwrap_or_default(), 200);
        let _ = tx.send(AgentEvent::Failed(why));
    }
}

/// Turns Claude Code's lines into events.
#[derive(Default)]
pub struct Parser {
    /// Whether the reply came as pieces: then the whole text an `assistant` message repeats is not taken again.
    streamed: bool,
}

impl Parser {
    pub fn events(&mut self, line: &str) -> Vec<AgentEvent> {
        let Ok(message) = serde_json::from_str::<Value>(line) else { return Vec::new() };
        let text = |v: &Value, key: &str| v.get(key).and_then(Value::as_str).unwrap_or_default().to_string();
        // the tools of the agents it hands work to are theirs: this turn shows its own
        if message.get("parent_tool_use_id").is_some_and(|p| !p.is_null()) {
            return Vec::new();
        }
        match message.get("type").and_then(Value::as_str) {
            Some("system") if message.get("subtype").and_then(Value::as_str) == Some("init") => {
                vec![AgentEvent::Started { session: text(&message, "session_id"), model: text(&message, "model") }]
            }
            Some("stream_event") => {
                let Some(delta) = message.pointer("/event/delta") else { return Vec::new() };
                match delta.get("type").and_then(Value::as_str) {
                    Some("text_delta") => {
                        self.streamed = true;
                        vec![AgentEvent::Text(text(delta, "text"))]
                    }
                    Some("thinking_delta") => vec![AgentEvent::Reasoning(text(delta, "thinking"))],
                    _ => Vec::new(),
                }
            }
            Some("assistant") => blocks(&message)
                .filter_map(|block| match block.get("type").and_then(Value::as_str) {
                    Some("tool_use") => Some(AgentEvent::ToolStarted {
                        id: text(block, "id"),
                        name: text(block, "name"),
                        input: block.get("input").cloned().unwrap_or(Value::Null),
                    }),
                    Some("text") if !self.streamed => Some(AgentEvent::Text(text(block, "text"))),
                    _ => None,
                })
                .collect(),
            Some("user") => blocks(&message)
                .filter(|block| block.get("type").and_then(Value::as_str) == Some("tool_result"))
                .map(|block| AgentEvent::ToolDone {
                    id: text(block, "tool_use_id"),
                    output: result_text(block.get("content")),
                    failed: block.get("is_error").and_then(Value::as_bool).unwrap_or(false),
                })
                .collect(),
            Some("result") => {
                let usage = message.get("usage");
                let count = |key: &str| usage.and_then(|u| u.get(key)).and_then(Value::as_u64).unwrap_or(0);
                let mut out = vec![AgentEvent::Usage {
                    input_tokens: count("input_tokens") + count("cache_read_input_tokens") + count("cache_creation_input_tokens"),
                    output_tokens: count("output_tokens"),
                    cost_usd: message.get("total_cost_usd").and_then(Value::as_f64),
                }];
                let failed = message.get("is_error").and_then(Value::as_bool).unwrap_or(false)
                    || message.get("subtype").and_then(Value::as_str).is_some_and(|s| s != "success");
                out.push(if failed {
                    let why = text(&message, "result");
                    AgentEvent::Failed(if why.is_empty() { text(&message, "subtype") } else { why })
                } else {
                    AgentEvent::Done
                });
                out
            }
            _ => Vec::new(),
        }
    }
}

/// The content blocks of an `assistant` or `user` message.
fn blocks(message: &Value) -> impl Iterator<Item = &Value> {
    message.pointer("/message/content").and_then(Value::as_array).into_iter().flatten()
}

/// A tool's answer as text: a string, or the text of its blocks.
fn result_text(content: Option<&Value>) -> String {
    match content {
        Some(Value::String(s)) => s.clone(),
        Some(Value::Array(parts)) => parts.iter().filter_map(|p| p.get("text").and_then(Value::as_str)).collect::<Vec<_>>().join("\n"),
        _ => String::new(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Lines as Claude Code 2.1 printed them for a turn that ran one command, shortened.
    const TURN: [&str; 9] = [
        r#"{"type":"system","subtype":"hook_started","session_id":"s1"}"#,
        r#"{"type":"system","subtype":"init","session_id":"s1","model":"claude-haiku","cwd":"/work","permissionMode":"default"}"#,
        r#"{"type":"stream_event","event":{"type":"content_block_delta","index":0,"delta":{"type":"input_json_delta","partial_json":"{\"command\""}},"session_id":"s1","parent_tool_use_id":null}"#,
        r#"{"type":"assistant","message":{"role":"assistant","content":[{"type":"tool_use","id":"t1","name":"Bash","input":{"command":"echo hi","description":"Say hi"}}]},"parent_tool_use_id":null,"session_id":"s1"}"#,
        r#"{"type":"user","message":{"role":"user","content":[{"tool_use_id":"t1","type":"tool_result","content":"hi","is_error":false}]},"parent_tool_use_id":null,"session_id":"s1"}"#,
        r#"{"type":"stream_event","event":{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"pong, "}},"session_id":"s1","parent_tool_use_id":null}"#,
        r#"{"type":"stream_event","event":{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"it said hi."}},"session_id":"s1","parent_tool_use_id":null}"#,
        r#"{"type":"assistant","message":{"role":"assistant","content":[{"type":"text","text":"pong, it said hi."}]},"parent_tool_use_id":null,"session_id":"s1"}"#,
        r#"{"type":"result","subtype":"success","is_error":false,"result":"pong, it said hi.","session_id":"s1","total_cost_usd":0.0167,"usage":{"input_tokens":9,"cache_read_input_tokens":100,"output_tokens":103}}"#,
    ];

    #[test]
    fn a_turn_of_claude_code_reads_as_events() {
        let mut parser = Parser::default();
        let events: Vec<AgentEvent> = TURN.iter().flat_map(|line| parser.events(line)).collect();
        assert_eq!(
            events,
            vec![
                AgentEvent::Started { session: "s1".into(), model: "claude-haiku".into() },
                AgentEvent::ToolStarted { id: "t1".into(), name: "Bash".into(), input: json!({"command": "echo hi", "description": "Say hi"}) },
                AgentEvent::ToolDone { id: "t1".into(), output: "hi".into(), failed: false },
                AgentEvent::Text("pong, ".into()),
                AgentEvent::Text("it said hi.".into()),
                AgentEvent::Usage { input_tokens: 109, output_tokens: 103, cost_usd: Some(0.0167) },
                AgentEvent::Done,
            ]
        );
    }

    #[test]
    fn a_failed_result_and_a_sub_agent_tool() {
        let mut parser = Parser::default();
        let sub = r#"{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t9","name":"Read","input":{}}]},"parent_tool_use_id":"t1"}"#;
        assert!(parser.events(sub).is_empty());
        let failed = r#"{"type":"result","subtype":"error_max_turns","is_error":true,"result":""}"#;
        assert_eq!(parser.events(failed).last(), Some(&AgentEvent::Failed("error_max_turns".into())));
        assert!(parser.events("not json").is_empty());
    }

    /// Drives the Claude Code installed here for two short turns, the second resuming the first, then stops a third.
    /// It costs a few cents and needs a signed-in Claude Code: `cargo test -- --ignored claude_code_for_real`.
    #[test]
    #[ignore]
    fn claude_code_for_real() {
        let claude = ClaudeCode::find().expect("Claude Code is not installed");
        let cwd = std::env::temp_dir();
        let turn = |prompt: &str, resume: Option<String>| {
            let run = claude.run(RunRequest { prompt: prompt.into(), model: Some("haiku".into()), effort: None, access: Access::Plan, cwd: cwd.clone(), resume });
            let mut turn = super::super::Turn::new();
            for event in run.events.iter() {
                turn.apply(event);
            }
            turn
        };
        let first = turn("Remember the word: amber. Reply with the single word: ok.", None);
        assert_eq!(first.state, super::super::TurnState::Done, "{first:?}");
        let second = turn("Which word did I ask you to remember? Reply with that word only.", first.session.clone());
        assert!(second.text.to_lowercase().contains("amber"), "{second:?}");

        let run = claude.run(RunRequest { prompt: "Count slowly from 1 to 500, one number a line.".into(), model: Some("haiku".into()), effort: None, access: Access::Plan, cwd, resume: None });
        std::thread::sleep(std::time::Duration::from_secs(3));
        run.stop.stop();
        let last = run.events.iter().last();
        assert_eq!(last, Some(AgentEvent::Interrupted));
    }

    #[test]
    fn the_access_mode_and_the_session_reach_the_arguments() {
        let request = RunRequest {
            prompt: "hi".into(),
            model: Some("sonnet".into()),
            effort: Some("high".into()),
            access: Access::Act,
            cwd: PathBuf::from("."),
            resume: Some("s1".into()),
        };
        let args = ClaudeCode::args(&request).join(" ");
        assert!(args.starts_with("--print --input-format stream-json --output-format stream-json"));
        assert!(args.contains("--permission-mode acceptEdits --model sonnet --effort high --resume s1"));
    }
}
