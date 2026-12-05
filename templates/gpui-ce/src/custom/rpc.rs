//! What the MCP server asks the running app: to run a plugin's tool, to preview a draft. The two are separate
//! processes and nothing listens on the network: a request is a file in `custom/.requests/`, which the app takes
//! (it looks every half second), answers in a file beside it, and the server reads.
//!
//! The app says it runs by writing `custom/.running` every few seconds; the server asks only when that file is fresh.

use std::path::{Path, PathBuf};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::path_in;
use super::plugins::LogLine;

pub const DIR: &str = "custom/.requests";
pub const RUNNING: &str = "custom/.running";
/// How often the app says it runs, and how old that may be before the server takes it as stopped.
pub const BEAT: Duration = Duration::from_secs(3);
const FRESH: Duration = Duration::from_secs(12);
/// A request older than this is dropped unanswered (its server stopped waiting).
const STALE: Duration = Duration::from_secs(120);

/// What the server asks.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Request {
    pub id: String,
    /// `tool` (run a plugin's tool) or `preview` (open a draft in the preview and report).
    pub kind: String,
    pub plugin: String,
    pub tool: String,
    pub arguments: Value,
    /// The agent's client name, shown to the person when a tool asks first.
    pub client: String,
    pub time: u64,
}

/// What the app answers.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Reply {
    pub ok: bool,
    pub result: Value,
    pub error: Option<String>,
    /// The page's console and errors (a preview).
    pub logs: Vec<LogLine>,
    /// A picture of the page, PNG in base64 (a preview, where the system's web view can take one).
    pub png: Option<String>,
}

impl Reply {
    pub fn ok(result: Value) -> Self {
        Reply { ok: true, result, ..Default::default() }
    }

    pub fn error(message: impl Into<String>) -> Self {
        Reply { ok: false, error: Some(message.into()), ..Default::default() }
    }
}

fn dir(base: &Path) -> PathBuf {
    path_in(base, DIR)
}

fn now_ms() -> u128 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0)
}

/// Says the app runs (the app, every [`BEAT`]).
pub fn beat(base: &Path) {
    let path = path_in(base, RUNNING);
    if let Some(d) = path.parent() {
        let _ = std::fs::create_dir_all(d);
    }
    let _ = std::fs::write(path, format!("{{ \"pid\": {}, \"time\": {} }}\n", std::process::id(), now_ms() / 1000));
}

/// Says the app stopped (at its end).
pub fn stopped(base: &Path) {
    let _ = std::fs::remove_file(path_in(base, RUNNING));
}

/// Whether the app runs now, by its last beat.
pub fn app_running(base: &Path) -> bool {
    std::fs::metadata(path_in(base, RUNNING)).and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|age| age < FRESH)
}

/// Asks the app and waits for its answer (the server). The request is taken back when no answer comes in time.
pub fn send(base: &Path, mut request: Request, timeout: Duration) -> Result<Reply, String> {
    if !app_running(base) {
        return Err("Bodyshell is not running: open it, then call again (a plugin runs in the app's window)".into());
    }
    let d = dir(base);
    std::fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    request.id = format!("{}-{}", now_ms(), std::process::id());
    request.time = (now_ms() / 1000) as u64;
    let path = d.join(format!("{}.json", request.id));
    let tmp = d.join(format!("{}.tmp", request.id));
    std::fs::write(&tmp, serde_json::to_string(&request).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    let reply_path = d.join(format!("{}.reply", request.id));
    let started = Instant::now();
    while started.elapsed() < timeout {
        if let Ok(text) = std::fs::read_to_string(&reply_path) {
            let _ = std::fs::remove_file(&reply_path);
            return serde_json::from_str(&text).map_err(|e| format!("the app's answer could not be read: {e}"));
        }
        std::thread::sleep(Duration::from_millis(100));
    }
    // taken back: the app never runs it, or its answer is dropped
    let _ = std::fs::remove_file(&path);
    let _ = std::fs::remove_file(&reply_path);
    Err(format!("Bodyshell did not answer within {} s", timeout.as_secs()))
}

/// The requests waiting, oldest first, each taken (its file removed) so it runs once (the app).
pub fn take(base: &Path) -> Vec<Request> {
    let Ok(entries) = std::fs::read_dir(dir(base)) else { return Vec::new() };
    let mut out = Vec::new();
    for e in entries.flatten() {
        let path = e.path();
        if path.extension().is_none_or(|x| x != "json") {
            // an answer nobody read, or a request half written, left too long
            if std::fs::metadata(&path).and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|age| age > STALE) {
                let _ = std::fs::remove_file(&path);
            }
            continue;
        }
        let text = std::fs::read_to_string(&path).ok();
        let _ = std::fs::remove_file(&path);
        if let Some(r) = text.and_then(|t| serde_json::from_str::<Request>(&t).ok())
            && (now_ms() / 1000) as u64 <= r.time + STALE.as_secs()
        {
            out.push(r);
        }
    }
    out.sort_by(|a, b| a.id.cmp(&b.id));
    out
}

/// Answers a request (the app).
pub fn answer(base: &Path, id: &str, reply: &Reply) {
    if id.is_empty() || !id.chars().all(|c| c.is_ascii_digit() || c == '-') {
        return;
    }
    let d = dir(base);
    let tmp = d.join(format!("{id}.reply.tmp"));
    if std::fs::write(&tmp, serde_json::to_string(reply).unwrap_or_default()).is_ok() {
        let _ = std::fs::rename(tmp, d.join(format!("{id}.reply")));
    }
}

#[cfg(test)]
mod tests {
    use super::super::test_dir::TempDir;
    use super::*;

    #[test]
    fn a_request_reaches_the_app_and_its_answer_comes_back() {
        let dir = TempDir::new("rpc");
        let base = dir.0.clone();
        assert!(send(&base, Request::default(), Duration::from_millis(50)).unwrap_err().contains("not running"));
        beat(&base);
        assert!(app_running(&base));
        // the app: takes the request and answers it
        let app = {
            let base = base.clone();
            std::thread::spawn(move || {
                for _ in 0..50 {
                    let taken = take(&base);
                    if let Some(r) = taken.first() {
                        assert_eq!(r.kind, "tool");
                        answer(&base, &r.id, &Reply::ok(serde_json::json!({ "count": 3 })));
                        return;
                    }
                    std::thread::sleep(Duration::from_millis(20));
                }
                panic!("no request came");
            })
        };
        let reply = send(&base, Request { kind: "tool".into(), plugin: "counter".into(), tool: "count".into(), ..Default::default() }, Duration::from_secs(5)).unwrap();
        app.join().unwrap();
        assert!(reply.ok);
        assert_eq!(reply.result["count"], 3);
        assert!(take(&base).is_empty(), "taken once");
        stopped(&base);
        assert!(!app_running(&base));
    }
}
