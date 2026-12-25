//! The plugins running in the app: their panels, their bridge, their consents, what the MCP server asks of them.
//!
//! The format (manifest, permissions, policy, lock file, drafts) is `crate::custom::plugins`; this module runs it:
//!
//! - **Panels**: a plugin's panel is a page of the navigation pane (`Page::Plugin`), drawn by the plugin's own page in
//!   a web view ([`webpane::WebPane`]), made when first shown and kept while the app runs.
//! - **The bridge**: what a page sends (JSON-RPC 2.0, see `bridge.js`) is answered by [`Shell::plugin_message`], which
//!   checks each method against the permissions the plugin holds. A page that throws five times in a minute, or does
//!   not answer for eight seconds, is stopped for the session.
//! - **Consents**: an install the agent asked for (`custom/plugins/.pending/`) or a plugin that asks for more than was
//!   granted is shown to the person, who allows it (the install goes through the change engine) or not.
//! - **Requests of the MCP server** (`custom::rpc`): a plugin's tool, run in its page (asking the person first when the
//!   tool says it is destructive), and a draft's preview, with its console and a picture of it.

pub mod page;
pub mod webpane;

use std::collections::{BTreeMap, HashMap};
use std::time::{Duration, Instant};

use base64::Engine as _;
use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;
use serde_json::{Map, Value, json};

use crate::ai::look;
use crate::app::{Page, Shell, act, act_window};
use crate::controls::{self, ButtonKind};
use crate::custom::plugins::{self, Installed, LogLine, Permission, State};
use crate::custom::{self, changes, rpc};
use crate::i18n::{tr, tr_with};
use crate::theme::{self, Palette};
use webpane::{Inbound, WebPane};

/// How long a toast stays.
const TOAST_FOR: Duration = Duration::from_secs(6);
/// How many uncaught errors in a minute stop a plugin for the session.
const ERRORS_TO_STOP: usize = 5;
/// How long a page shown may leave the app's ping unanswered before it is stopped.
const SILENT_TO_STOP: Duration = Duration::from_secs(8);
const PING_EVERY: Duration = Duration::from_secs(2);
/// How long the app waits for a plugin's tool, and for a draft's preview.
const TOOL_WAIT: Duration = Duration::from_secs(25);
const PREVIEW_WAIT: Duration = Duration::from_secs(14);
/// How long a preview watches the page after it started, before its picture and its report.
const PREVIEW_WATCH: Duration = Duration::from_millis(2500);
/// The most a picked file may weigh.
const PICK_MAX: u64 = 5 * 1024 * 1024;

/// A plugin's icon, by its Lucide name (the puzzle piece for any other).
pub fn icon(name: &str) -> L {
    match name {
        "timer" => L::Timer,
        "clock" => L::Clock,
        "calendar" => L::Calendar,
        "list-checks" => L::ListChecks,
        "notebook-pen" => L::NotebookPen,
        "sticky-note" => L::StickyNote,
        "calculator" => L::Calculator,
        "chart-bar" => L::ChartBar,
        "chart-line" => L::ChartLine,
        "globe" => L::Globe,
        "music" => L::Music,
        "image" => L::Image,
        "palette" => L::Palette,
        "star" => L::Star,
        "heart" => L::Heart,
        "bookmark" => L::Bookmark,
        "sparkles" => L::Sparkles,
        "square-terminal" => L::SquareTerminal,
        "code" => L::Code,
        "database" => L::Database,
        "file-text" => L::FileText,
        "folder" => L::Folder,
        "cloud" => L::Cloud,
        "sun" => L::Sun,
        "moon" => L::Moon,
        "zap" => L::Zap,
        "flask-conical" => L::FlaskConical,
        "book-open" => L::BookOpen,
        "bell" => L::Bell,
        "hourglass" => L::Hourglass,
        "kanban" => L::Kanban,
        "rss" => L::Rss,
        "newspaper" => L::Newspaper,
        "coffee" => L::Coffee,
        "leaf" => L::Leaf,
        "map" => L::Map,
        "target" => L::Target,
        "trophy" => L::Trophy,
        "wallet" => L::Wallet,
        _ => L::Puzzle,
    }
}

/// A short message over the window's foot, from a plugin or about one.
pub struct Toast {
    pub title: String,
    pub body: String,
    pub from: String,
    pub warn: bool,
    at: Instant,
}

/// What the consent dialog asks.
#[derive(Clone, Debug)]
pub enum Consent {
    /// An install (or an update asking for more) that the agent asked for.
    Install(plugins::Pending),
    /// A plugin of the folder that was never allowed, or now asks for more than was granted.
    Review(String),
}

/// A destructive tool the agent called: the person is asked first.
pub struct ToolAsk {
    pub request: rpc::Request,
    pub plugin_name: String,
    pub tool: String,
}

/// A plugin's tool running in its page.
struct ToolCall {
    rpc: String,
    pane: String,
    bridge: String,
    deadline: Instant,
}

/// A draft's preview the agent asked for.
struct PreviewJob {
    rpc: String,
    draft: String,
    started: Instant,
    ready_at: Option<Instant>,
    capture_asked: Option<Instant>,
    png: Option<Vec<u8>>,
    refused: Vec<String>,
}

/// The plugins' side of the shell.
#[derive(Default)]
pub struct Host {
    /// The pages made: `plugin:<plugin>/<panel>`, or `draft:<draft>` for the preview.
    pub panes: BTreeMap<String, WebPane>,
    pub toasts: Vec<Toast>,
    pub consent: Option<Consent>,
    pub ask_tool: Option<ToolAsk>,
    /// Plugins stopped for the session, and why.
    pub suspended: BTreeMap<String, String>,
    /// The draft shown in the preview on the Plugins page, and its console.
    pub draft_open: Option<String>,
    pub draft_logs: Vec<LogLine>,
    tool_calls: Vec<ToolCall>,
    preview: Option<PreviewJob>,
    errors: HashMap<String, Vec<Instant>>,
    fingerprints: HashMap<String, String>,
    draft_storage: HashMap<String, Map<String, Value>>,
    next: u64,
    last_beat: Option<Instant>,
    last_poll: Option<Instant>,
}

/// A pane's key for a draft's preview.
pub fn draft_key(id: &str) -> String {
    format!("draft:{id}")
}

impl Host {
    /// Ends the drafts' web data from the last run.
    pub fn new() -> Self {
        webpane::forget_drafts_data();
        Self::default()
    }

    pub fn toast(&mut self, from: &str, title: impl Into<String>, body: impl Into<String>, warn: bool) {
        self.toasts.retain(|t| t.at.elapsed() < TOAST_FOR);
        if self.toasts.len() >= 4 {
            self.toasts.remove(0);
        }
        self.toasts.push(Toast { title: title.into().chars().take(80).collect(), body: body.into().chars().take(240).collect(), from: from.to_string(), warn, at: Instant::now() });
    }

    pub fn begin_frame(&mut self) {
        for pane in self.panes.values_mut() {
            pane.begin_frame();
        }
    }

    pub fn end_frame(&mut self, cx: &mut App) {
        for pane in self.panes.values_mut() {
            pane.end_frame(cx);
        }
    }

    fn next_id(&mut self, prefix: &str) -> String {
        self.next += 1;
        format!("{prefix}{}", self.next)
    }

    /// Stops a plugin for the session: its pages close, and it says why.
    fn suspend(&mut self, plugin: &str, name: &str, why: String) {
        if self.suspended.contains_key(plugin) {
            return;
        }
        self.panes.retain(|_, p| p.draft || p.plugin != plugin);
        self.toast(name, tr_with("“{name}” was stopped", &[("name", &name)]), why.clone(), true);
        self.suspended.insert(plugin.to_string(), why);
    }

    /// Gives the person's answer to the agent's call of a destructive tool.
    pub fn take_tool_ask(&mut self) -> Option<ToolAsk> {
        self.ask_tool.take()
    }
}

/// The theme and the words a plugin's page is given, as MCP Apps names them (`hostContext`), with the app's colours as
/// CSS variables and what the plugin holds.
fn host_context(p: &Palette, plugin: &str, draft: bool, held: &[Permission], cx: &App) -> Value {
    let hex = |c: Hsla| {
        let rgb = gpui_kit::hsla_to_rgba(c);
        let byte = |v: f32| (v.clamp(0., 1.) * 255.).round() as u8;
        if rgb.alpha >= 0.999 { format!("#{:02x}{:02x}{:02x}", byte(rgb.red), byte(rgb.green), byte(rgb.blue)) } else { format!("rgba({}, {}, {}, {:.3})", byte(rgb.red), byte(rgb.green), byte(rgb.blue), rgb.alpha) }
    };
    let s = crate::settings::get(cx);
    let font = s.font.clone().unwrap_or_else(|| theme::style().font);
    let rem = crate::settings::rem_for(s.effective_font_scale());
    let variables = json!({
        "--bodyshell-bg": hex(p.window_opaque),
        "--bodyshell-surface": hex(p.tile_bg),
        "--bodyshell-surface-hover": hex(p.tile_hover),
        "--bodyshell-field": hex(p.field_bg),
        "--bodyshell-text": hex(p.text),
        "--bodyshell-text-secondary": hex(p.text_secondary),
        "--bodyshell-text-tertiary": hex(p.text_tertiary),
        "--bodyshell-accent": hex(p.accent),
        "--bodyshell-accent-text": hex(p.accent_text),
        "--bodyshell-primary": hex(p.primary_bg),
        "--bodyshell-primary-text": hex(p.primary_text),
        "--bodyshell-border": hex(p.border),
        "--bodyshell-divider": hex(p.divider),
        "--bodyshell-danger": hex(p.danger),
        "--bodyshell-selection": hex(p.selection),
        "--bodyshell-radius": format!("{}px", f32::from(theme::radius())),
        "--bodyshell-radius-small": format!("{}px", f32::from(theme::radius_sm())),
        "--bodyshell-font": format!("\"{font}\", \"Segoe UI Variable Text\", \"Segoe UI\", system-ui, sans-serif"),
        "--bodyshell-font-mono": format!("\"{}\", Consolas, ui-monospace, monospace", theme::mono_family()),
        "--bodyshell-font-size": format!("{rem}px"),
    });
    json!({
        "theme": if p.dark { "dark" } else { "light" },
        "locale": crate::i18n::lang().code(),
        "displayMode": "inline",
        "platform": "desktop",
        "styles": { "variables": variables },
        "plugin": { "id": plugin, "draft": draft, "permissions": held.iter().map(Permission::name).collect::<Vec<_>>() },
    })
}

fn rpc_error(id: &Value, code: i64, message: impl Into<String>) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "error": { "code": code, "message": message.into() } })
}

fn rpc_result(id: &Value, result: Value) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "result": result })
}

/// What to do about a page that shows.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Watch {
    Wait,
    /// Ask it whether it answers.
    Ask,
    /// It does not answer: stop it.
    Stop,
}

/// `asked`: how long the page has left the app's ping unanswered, none when it has answered; `answered`: how long ago
/// it last did. Only a ping left unanswered counts: a page is not asked while it is hidden or the computer sleeps. Pure.
fn watch(asked: Option<Duration>, answered: Duration) -> Watch {
    match asked {
        Some(left) if left > SILENT_TO_STOP => Watch::Stop,
        None if answered > PING_EVERY => Watch::Ask,
        _ => Watch::Wait,
    }
}

/// The permission a bridge method needs, or none for those every plugin has; an error for one it may never call.
/// Pure.
pub fn needed(method: &str, params: &Value) -> Result<Option<Permission>, String> {
    use Permission::*;
    Ok(Some(match method {
        "ui/initialize" | "bodyshell/command.run" => return Ok(None),
        "bodyshell/storage.get" | "bodyshell/storage.set" | "bodyshell/storage.remove" | "bodyshell/storage.keys" => Storage,
        "bodyshell/notify" => Notifications,
        "bodyshell/clipboard.write" => ClipboardWrite,
        "bodyshell/clipboard.read" => ClipboardRead,
        "bodyshell/fs.pick" => FsPick,
        "ui/message" => AgentPrompt,
        "bodyshell/agent.context" => AgentContext,
        "bodyshell/settings.set" => SettingsWrite(params.get("key").and_then(Value::as_str).unwrap_or_default().to_string()),
        "ui/open-link" => return Err("opening links is not allowed for plugins in this version of Bodyshell".into()),
        _ => return Err(format!("no method {method}")),
    }))
}

impl Shell {
    /// What a plugin may do now: its permissions held (a draft holds its storage, in a box of the run, and nothing
    /// else), its name, and whether it is a draft.
    fn plugin_rights(&self, key: &str) -> Option<(String, String, bool, Vec<Permission>)> {
        let pane = self.plugins.panes.get(key)?;
        if pane.draft {
            return Some((pane.plugin.clone(), pane.plugin.clone(), true, vec![Permission::Storage]));
        }
        let layer = custom::current();
        let p = layer.plugins.iter().find(|p| p.id() == pane.plugin && p.state() == State::On)?;
        Some((p.id().to_string(), p.name(), false, p.held()))
    }

    /// Answers a message from a plugin's page.
    fn plugin_message(&mut self, key: &str, text: &str, p: &Palette, window: &mut Window, cx: &mut Context<Self>) {
        let Some((plugin, name, draft, held)) = self.plugin_rights(key) else { return };
        if text.len() > 1024 * 1024 {
            self.plugin_log(&plugin, draft, "error", "a message over 1 MB was dropped".into());
            return;
        }
        let Ok(msg) = serde_json::from_str::<Value>(text) else { return };
        let method = msg.get("method").and_then(Value::as_str).map(str::to_string);
        let id = msg.get("id").cloned();
        let params = msg.get("params").cloned().unwrap_or_else(|| json!({}));
        let Some(method) = method else {
            // an answer to the app's call of a tool
            if let Some(id) = id.as_ref().and_then(Value::as_str)
                && let Some(i) = self.plugins.tool_calls.iter().position(|c| c.bridge == id && c.pane == key)
            {
                let call = self.plugins.tool_calls.remove(i);
                let reply = match msg.get("error") {
                    Some(e) => rpc::Reply::error(e.get("message").and_then(Value::as_str).unwrap_or("the tool failed").to_string()),
                    None => rpc::Reply::ok(msg.get("result").cloned().unwrap_or(Value::Null)),
                };
                if let Some(base) = custom::base() {
                    rpc::answer(&base, &call.rpc, &reply);
                }
            }
            return;
        };
        // ---- notifications
        let Some(id) = id else {
            match method.as_str() {
                "ui/notifications/initialized" => {
                    if let Some(pane) = self.plugins.panes.get_mut(key) {
                        pane.started();
                        pane.given = Some((p.dark, crate::i18n::lang()));
                    }
                    if let Some(job) = &mut self.plugins.preview
                        && draft
                        && job.draft == plugin
                    {
                        job.ready_at = Some(Instant::now());
                    }
                }
                "bodyshell/pong" => {
                    if let Some(pane) = self.plugins.panes.get_mut(key) {
                        pane.ponged = Instant::now();
                        pane.pinged = None;
                    }
                }
                "bodyshell/log" => {
                    let level = params.get("level").and_then(Value::as_str).unwrap_or("log");
                    let level = if ["log", "info", "warn", "error", "debug"].contains(&level) { level } else { "log" };
                    let text: String = params.get("text").and_then(Value::as_str).unwrap_or_default().chars().take(2000).collect();
                    self.plugin_log(&plugin, draft, level, text.clone());
                    if params.get("uncaught").and_then(Value::as_bool) == Some(true) && !draft {
                        let errors = self.plugins.errors.entry(plugin.clone()).or_default();
                        errors.retain(|t| t.elapsed() < Duration::from_secs(60));
                        errors.push(Instant::now());
                        if errors.len() >= ERRORS_TO_STOP {
                            self.plugins.suspend(&plugin, &name, tr_with("{count} errors in a minute. The last: {text}", &[("count", &ERRORS_TO_STOP), ("text", &text)]));
                        }
                    }
                }
                _ => {}
            }
            return;
        };
        // ---- requests
        let permission = match needed(&method, &params) {
            Ok(p) => p,
            Err(e) => return self.plugin_reply(key, rpc_error(&id, -32601, e), cx),
        };
        if let Some(perm) = &permission
            && !held.contains(perm)
        {
            let reply = rpc_error(&id, -32001, format!("permission not granted: {} (declare it in the manifest's permissions; the person is asked when the plugin is installed)", perm.name()));
            self.plugin_log(&plugin, draft, "warn", format!("{method} refused: {} is not granted", perm.name()));
            return self.plugin_reply(key, reply, cx);
        }
        let reply = match method.as_str() {
            "ui/initialize" => {
                let version = custom::current().plugins.iter().find(|q| q.id() == plugin).map(|q| q.manifest.version.clone()).unwrap_or_default();
                let mut context = host_context(p, &plugin, draft, &held, cx);
                context["plugin"]["version"] = json!(version);
                rpc_result(
                    &id,
                    json!({
                        "protocolVersion": "2026-01-26",
                        "hostInfo": { "name": crate::APP_ID, "version": env!("CARGO_PKG_VERSION") },
                        "hostCapabilities": { "bodyshell": { "api": plugins::API_VERSION } },
                        "hostContext": context,
                    }),
                )
            }
            "bodyshell/storage.get" | "bodyshell/storage.set" | "bodyshell/storage.remove" | "bodyshell/storage.keys" => self.plugin_storage(&plugin, draft, &method, &params, &id),
            "bodyshell/notify" => {
                let title = params.get("title").and_then(Value::as_str).unwrap_or_default();
                let body = params.get("body").and_then(Value::as_str).unwrap_or_default();
                self.plugins.toast(&name, title, body, false);
                cx.notify();
                rpc_result(&id, json!({}))
            }
            "bodyshell/clipboard.write" => {
                let text = params.get("text").and_then(Value::as_str).unwrap_or_default();
                cx.write_to_clipboard(ClipboardItem::new_string(text.chars().take(1_000_000).collect()));
                rpc_result(&id, json!({}))
            }
            "bodyshell/clipboard.read" => {
                let text = cx.read_from_clipboard().and_then(|i| i.text()).unwrap_or_default();
                rpc_result(&id, json!({ "text": text }))
            }
            "bodyshell/fs.pick" => {
                self.plugin_pick(key.to_string(), id.clone(), params.get("multiple").and_then(Value::as_bool).unwrap_or(false), cx);
                return;
            }
            "bodyshell/command.run" => {
                let action = params.get("action").and_then(Value::as_str).unwrap_or_default();
                // (a plugin's code may show a page or fold the pane; what changes the person's things needs a key or a
                // command they run)
                match custom::keys::Action::parse_builtin(action) {
                    Some(a @ (custom::keys::Action::Page(_) | custom::keys::Action::TogglePane)) => {
                        self.run_actions(&[a], p.dark, cx);
                        rpc_result(&id, json!({}))
                    }
                    _ => rpc_error(&id, -32602, format!("\"{action}\": a plugin's code may run page.<id> and pane.toggle")),
                }
            }
            "ui/message" => {
                let text: String = params
                    .get("content")
                    .and_then(Value::as_array)
                    .map(|c| c.iter().filter_map(|b| b.get("text").and_then(Value::as_str)).collect::<Vec<_>>().join("\n"))
                    .unwrap_or_default();
                if text.trim().is_empty() {
                    rpc_error(&id, -32602, "give content: [{ type: \"text\", text }]")
                } else {
                    self.ai.sent.push((format!("[{name}] {}", text.chars().take(4000).collect::<String>()), Instant::now()));
                    self.go(Page::Chat, cx);
                    rpc_result(&id, json!({}))
                }
            }
            "bodyshell/agent.context" => {
                let messages: Vec<Value> = self.ai.sent.iter().map(|(t, _)| json!({ "role": "user", "text": t })).collect();
                rpc_result(&id, json!({ "messages": messages }))
            }
            "bodyshell/settings.set" => {
                let key_name = params.get("key").and_then(Value::as_str).unwrap_or_default().to_string();
                let mut values = Map::new();
                values.insert(key_name.clone(), params.get("value").cloned().unwrap_or(Value::Null));
                match custom::base().ok_or_else(|| "no settings folder".to_string()).and_then(|base| {
                    let edit = custom::mcp::settings_edit(&base, &values)?;
                    let summary = tr_with("“{name}” changed the setting “{key}”", &[("name", &name), ("key", &key_name)]);
                    changes::apply(&base, changes::ChangeSet { tool: "plugin_settings".into(), summary, author: changes::Author::Agent(format!("plugin {plugin}")), edits: vec![edit] })
                        .map_err(|issues| issues.iter().map(|i| i.to_string()).collect::<Vec<_>>().join("; "))
                }) {
                    Ok(_) => {
                        self.sync_layer(cx);
                        rpc_result(&id, json!({}))
                    }
                    Err(e) => rpc_error(&id, -32602, e),
                }
            }
            _ => rpc_error(&id, -32601, format!("no method {method}")),
        };
        let _ = window;
        self.plugin_reply(key, reply, cx);
    }

    fn plugin_reply(&mut self, key: &str, reply: Value, cx: &mut App) {
        if let Some(pane) = self.plugins.panes.get(key) {
            pane.answer(&reply.to_string(), cx);
        }
    }

    fn plugin_log(&mut self, plugin: &str, draft: bool, level: &str, text: String) {
        let line = LogLine { time: plugins::now(), level: level.to_string(), text };
        if draft && self.plugins.draft_open.as_deref() == Some(plugin) {
            self.plugins.draft_logs.push(line.clone());
            let start = self.plugins.draft_logs.len().saturating_sub(200);
            self.plugins.draft_logs.drain(..start);
        }
        if let Some(base) = custom::base() {
            plugins::append_log(&base, plugin, draft, &[line]);
        }
    }

    fn plugin_storage(&mut self, plugin: &str, draft: bool, method: &str, params: &Value, id: &Value) -> Value {
        let base = custom::base();
        let mut values = if draft { self.plugins.draft_storage.get(plugin).cloned().unwrap_or_default() } else { base.as_deref().map(|b| plugins::storage(b, plugin)).unwrap_or_default() };
        let key = params.get("key").and_then(Value::as_str).unwrap_or_default().to_string();
        if method != "bodyshell/storage.keys" && (key.is_empty() || key.len() > 200) {
            return rpc_error(id, -32602, "a key of 1 to 200 characters");
        }
        let changed = match method {
            "bodyshell/storage.get" => return rpc_result(id, json!({ "value": values.get(&key).cloned().unwrap_or(Value::Null) })),
            "bodyshell/storage.keys" => return rpc_result(id, json!({ "keys": values.keys().collect::<Vec<_>>() })),
            "bodyshell/storage.set" => {
                values.insert(key, params.get("value").cloned().unwrap_or(Value::Null));
                true
            }
            _ => values.shift_remove(&key).is_some(),
        };
        if changed {
            if draft {
                let size = serde_json::to_string(&values).map(|t| t.len()).unwrap_or(0);
                if size > plugins::STORAGE_LIMIT {
                    return rpc_error(id, -32602, format!("the storage would hold {size} bytes: at most {}", plugins::STORAGE_LIMIT));
                }
                self.plugins.draft_storage.insert(plugin.to_string(), values);
            } else if let Some(base) = &base
                && let Err(e) = plugins::save_storage(base, plugin, &values)
            {
                return rpc_error(id, -32602, e);
            }
        }
        rpc_result(id, json!({}))
    }

    /// Asks the person to pick files for a plugin; the answer goes back to its page when they are picked.
    fn plugin_pick(&mut self, key: String, id: Value, multiple: bool, cx: &mut Context<Self>) {
        let picked = cx.prompt_for_paths(PathPromptOptions { files: true, directories: false, multiple, prompt: None });
        cx.spawn(async move |this, cx| {
            let paths = picked.await.ok().and_then(|r| r.ok()).flatten().unwrap_or_default();
            let files: Vec<Value> = paths
                .iter()
                .take(10)
                .filter_map(|path| {
                    let size = std::fs::metadata(path).ok()?.len();
                    let name = path.file_name()?.to_string_lossy().into_owned();
                    if size > PICK_MAX {
                        return Some(json!({ "name": name, "size": size, "error": format!("over {PICK_MAX} bytes") }));
                    }
                    let bytes = std::fs::read(path).ok()?;
                    Some(match String::from_utf8(bytes) {
                        Ok(text) => json!({ "name": name, "size": size, "text": text }),
                        Err(e) => json!({ "name": name, "size": size, "base64": base64::engine::general_purpose::STANDARD.encode(e.into_bytes()) }),
                    })
                })
                .collect();
            let _ = this.update(cx, |shell, cx| {
                shell.plugin_reply(&key, rpc_result(&id, json!({ "files": files })), cx);
            });
        })
        .detach();
    }

    /// Runs a plugin's command: its list of the app's actions, or its code (its first panel is shown, and the
    /// command reaches its page once ready).
    pub fn run_plugin_command(&mut self, key: &str, dark: bool, cx: &mut Context<Self>) {
        let Some(c) = plugins::command(key) else { return };
        if let Some(run) = &c.run {
            let actions: Vec<custom::keys::Action> = run.iter().filter_map(|n| custom::keys::Action::parse_builtin(n)).collect();
            self.run_actions(&actions, dark, cx);
            return;
        }
        let Some(panel) = plugins::panels().into_iter().find(|p| p.plugin == c.plugin) else { return };
        self.go(Page::Plugin(panel.key), cx);
        self.ensure_pane(panel.key);
        let message = json!({ "jsonrpc": "2.0", "method": "bodyshell/command", "params": { "command": c.command } }).to_string();
        if let Some(pane) = self.plugins.panes.get_mut(panel.key) {
            pane.send(message, cx);
        }
    }

    /// Makes the pane of a plugin's panel, when the plugin runs and it is not made yet.
    fn ensure_pane(&mut self, key: &str) -> bool {
        if self.plugins.panes.contains_key(key) {
            return true;
        }
        let Some(panel) = plugins::panel(key) else { return false };
        if self.plugins.suspended.contains_key(&panel.plugin) {
            return false;
        }
        let layer = custom::current();
        let Some(p) = layer.plugins.iter().find(|p| p.id() == panel.plugin && p.state() == State::On) else { return false };
        let Some(entry) = p.manifest.panels.iter().find(|q| q.id == panel.panel).map(|q| q.entry.clone()) else { return false };
        let pane = WebPane::new(p.id(), false, &entry, p.files.clone(), plugins::csp(&p.held()));
        self.plugins.fingerprints.insert(p.id().to_string(), p.fingerprint.clone());
        self.plugins.panes.insert(key.to_string(), pane);
        true
    }

    /// After the layer was read again: the pages of plugins turned off, removed, changed or granted something else
    /// close (they open again when shown); a draft's preview takes the draft's new files.
    pub fn sync_plugins(&mut self, cx: &mut Context<Self>) {
        let layer = custom::current();
        let on: HashMap<&str, &Installed> = layer.plugins.iter().filter(|p| p.state() == State::On).map(|p| (p.id(), p)).collect();
        let fingerprints = &self.plugins.fingerprints;
        self.plugins.panes.retain(|_, pane| pane.draft || on.get(pane.plugin.as_str()).is_some_and(|p| fingerprints.get(p.id()) == Some(&p.fingerprint)));
        self.plugins.fingerprints.retain(|id, _| on.contains_key(id.as_str()));
        if let Some(id) = self.plugins.draft_open.clone() {
            let key = draft_key(&id);
            match custom::base().and_then(|b| plugins::read_draft(&b, &id)) {
                Some((files, _)) => {
                    let fp = plugins::fingerprint(&files);
                    if self.plugins.fingerprints.get(&key) != Some(&fp) {
                        self.plugins.fingerprints.insert(key.clone(), fp);
                        let checked = plugins::check(&files, &id, plugins::DRAFTS);
                        let entry = checked.manifest.as_ref().and_then(|m| m.panels.first()).map(|p| p.entry.clone());
                        match (self.plugins.panes.get_mut(&key), entry) {
                            (Some(pane), Some(entry)) if pane.entry == entry => pane.reload_with(files, plugins::csp(&[]), cx),
                            (_, Some(entry)) => {
                                self.plugins.panes.insert(key, WebPane::new(&id, true, &entry, files, plugins::csp(&[])));
                            }
                            (_, None) => {
                                self.plugins.panes.remove(&key);
                            }
                        }
                    }
                }
                None => self.close_draft(),
            }
        }
    }

    /// Opens a draft in the preview of the Plugins page.
    pub fn open_draft(&mut self, id: &str, cx: &mut Context<Self>) {
        if self.plugins.draft_open.as_deref() != Some(id) {
            self.close_draft();
        }
        self.plugins.draft_open = Some(id.to_string());
        self.plugins.draft_logs.clear();
        self.plugins.draft_storage.remove(id);
        self.plugins.fingerprints.remove(&draft_key(id));
        if let Some(base) = custom::base() {
            plugins::clear_log(&base, id, true);
        }
        self.sync_plugins(cx);
    }

    pub fn close_draft(&mut self) {
        if let Some(id) = self.plugins.draft_open.take() {
            self.plugins.panes.remove(&draft_key(&id));
            self.plugins.fingerprints.remove(&draft_key(&id));
        }
        self.plugins.draft_logs.clear();
    }

    /// Starts a plugin stopped for the session again.
    pub fn restart_plugin(&mut self, id: &str) {
        self.plugins.suspended.remove(id);
        self.plugins.errors.remove(id);
    }

    /// Moves the plugins: their pages' messages, the theme they are given, the pings, what the MCP server asks, the
    /// consents waiting. Whether the window should be drawn again.
    pub fn tick_plugins(&mut self, window: &mut Window, cx: &mut Context<Self>) -> bool {
        let mut changed = false;
        let p = Palette::for_window(window, cx);
        let lang = crate::i18n::lang();
        // ---- each page's messages
        let keys: Vec<String> = self.plugins.panes.keys().cloned().collect();
        for key in keys {
            let Some(pane) = self.plugins.panes.get(&key) else { continue };
            let inbound = pane.take();
            let quiet = inbound.is_empty();
            for message in inbound.into_iter().take(200) {
                match message {
                    Inbound::Message(text) => self.plugin_message(&key, &text, &p, window, cx),
                    Inbound::Refused(to) => {
                        let (plugin, draft) = self.plugins.panes.get(&key).map(|p| (p.plugin.clone(), p.draft)).unwrap_or_default();
                        self.plugin_log(&plugin, draft, "warn", format!("leaving the plugin's page is refused: {to}"));
                        if let Some(job) = &mut self.plugins.preview {
                            job.refused.push(to);
                        }
                    }
                    Inbound::Captured(png) => {
                        if let Some(job) = &mut self.plugins.preview {
                            job.png = Some(png);
                        }
                    }
                }
            }
            // (after its answers: what the app sends finds a page that has read what it keeps)
            if let Some(pane) = self.plugins.panes.get_mut(&key) {
                pane.settle(quiet, cx);
            }
            // the theme or the language changed: the page is told
            if let Some(pane) = self.plugins.panes.get(&key)
                && pane.ready.is_some()
                && pane.given != Some((p.dark, lang))
                && let Some((plugin, _, draft, held)) = self.plugin_rights(&key)
            {
                let context = host_context(&p, &plugin, draft, &held, cx);
                let message = json!({ "jsonrpc": "2.0", "method": "ui/notifications/host-context-changed", "params": context }).to_string();
                if let Some(pane) = self.plugins.panes.get_mut(&key) {
                    pane.given = Some((p.dark, lang));
                    pane.send(message, cx);
                }
            }
            // a page shown that stops answering is stopped
            let shown = self.plugins.panes.get(&key).filter(|pane| !pane.draft && pane.ready.is_some() && pane.shows(cx));
            if let Some((plugin, watch)) = shown.map(|pane| (pane.plugin.clone(), watch(pane.pinged.map(|t| t.elapsed()), pane.ponged.elapsed()))) {
                if watch == Watch::Stop {
                    let name = custom::current().plugins.iter().find(|q| q.id() == plugin).map(|q| q.name()).unwrap_or(plugin.clone());
                    self.plugins.suspend(&plugin, &name, tr_with("Its page did not answer for {seconds} s.", &[("seconds", &SILENT_TO_STOP.as_secs())]).to_string());
                    changed = true;
                } else if watch == Watch::Ask
                    && let Some(pane) = self.plugins.panes.get_mut(&key)
                {
                    pane.pinged = Some(Instant::now());
                    pane.send(json!({ "jsonrpc": "2.0", "method": "bodyshell/ping" }).to_string(), cx);
                }
            }
        }
        let Some(base) = custom::base() else { return changed };
        // ---- the app runs (for the MCP server)
        if self.plugins.last_beat.is_none_or(|t| t.elapsed() >= rpc::BEAT) {
            self.plugins.last_beat = Some(Instant::now());
            rpc::beat(&base);
        }
        // ---- the MCP server's requests
        for request in rpc::take(&base) {
            changed = true;
            match request.kind.as_str() {
                "tool" => self.start_tool(request, false, window, cx),
                "preview" => self.start_preview(request, &p, window, cx),
                _ => rpc::answer(&base, &request.id, &rpc::Reply::error(format!("no request {}", request.kind))),
            }
        }
        // ---- tools that took too long
        let late: Vec<ToolCall> = {
            let calls = std::mem::take(&mut self.plugins.tool_calls);
            let (late, waiting): (Vec<_>, Vec<_>) = calls.into_iter().partition(|c| Instant::now() >= c.deadline);
            self.plugins.tool_calls = waiting;
            late
        };
        for call in late {
            rpc::answer(&base, &call.rpc, &rpc::Reply::error(format!("the plugin's page did not answer within {} s", TOOL_WAIT.as_secs())));
        }
        // ---- the preview the agent asked for
        changed |= self.watch_preview(&base, cx);
        // ---- consents waiting
        if self.plugins.consent.is_none() && self.plugins.last_poll.is_none_or(|t| t.elapsed() >= Duration::from_secs(1)) {
            self.plugins.last_poll = Some(Instant::now());
            if let Some(pending) = plugins::waiting(&base).into_iter().next() {
                self.plugins.consent = Some(Consent::Install(pending));
                changed = true;
            }
        }
        // ---- toasts that are done
        let before = self.plugins.toasts.len();
        self.plugins.toasts.retain(|t| t.at.elapsed() < TOAST_FOR);
        changed || before != self.plugins.toasts.len()
    }

    /// Runs a plugin's tool the agent called through the MCP server; a destructive one asks the person first.
    pub fn start_tool(&mut self, request: rpc::Request, confirmed: bool, window: &mut Window, cx: &mut Context<Self>) {
        let Some(base) = custom::base() else { return };
        let fail = |message: String| rpc::answer(&base, &request.id, &rpc::Reply::error(message));
        let layer = custom::current();
        let Some(plugin) = layer.plugins.iter().find(|p| p.id() == request.plugin) else {
            return fail(format!("no plugin {} is installed", request.plugin));
        };
        if plugin.state() != State::On {
            return fail(format!("the plugin {} is not on (state {:?})", request.plugin, plugin.state()));
        }
        if let Some(why) = self.plugins.suspended.get(plugin.id()) {
            return fail(format!("the plugin {} was stopped for this session: {why}", request.plugin));
        }
        let Some(tool) = plugin.manifest.tools.iter().find(|t| t.name == request.tool) else {
            return fail(format!("the plugin {} has no tool {}", request.plugin, request.tool));
        };
        if tool.destructive && !confirmed {
            if self.plugins.ask_tool.is_some() {
                return fail("another call waits for the person's answer; try again in a moment".into());
            }
            self.plugins.ask_tool = Some(ToolAsk { plugin_name: plugin.name(), tool: tool.name.clone(), request });
            return;
        }
        let Some(panel) = plugins::panels().into_iter().find(|p| p.plugin == plugin.id()) else {
            return fail("the plugin has no panel to run its code in".into());
        };
        if !self.ensure_pane(panel.key) {
            return fail("the plugin's page could not be made".into());
        }
        let p = Palette::for_window(window, cx);
        let bridge = self.plugins.next_id("t");
        let message = json!({ "jsonrpc": "2.0", "id": bridge, "method": "bodyshell/tool.call", "params": { "name": request.tool, "arguments": request.arguments } }).to_string();
        let key = panel.key.to_string();
        if let Some(pane) = self.plugins.panes.get_mut(&key) {
            pane.make_hidden(&key, &p, window, cx);
            if !pane.live() {
                return fail("plugins run in the system's web view, which this system does not have".into());
            }
            pane.send(message, cx);
        }
        self.plugins.tool_calls.push(ToolCall { rpc: request.id, pane: key, bridge, deadline: Instant::now() + TOOL_WAIT });
    }

    /// Opens a draft's preview for the agent: it is checked, shown on the Plugins page, watched for a moment, then
    /// its console and a picture of it go back.
    fn start_preview(&mut self, request: rpc::Request, p: &Palette, window: &mut Window, cx: &mut Context<Self>) {
        let Some(base) = custom::base() else { return };
        let id = request.plugin.clone();
        let Some((files, _)) = plugins::read_draft(&base, &id) else {
            return rpc::answer(&base, &request.id, &rpc::Reply::error(format!("there is no draft {id}: write it with plugin_scaffold and plugin_write")));
        };
        let checked = plugins::check(&files, &id, &format!("{}/{id}", plugins::DRAFTS));
        if !checked.ok() {
            let issues: Vec<String> = checked.issues.iter().filter(|i| i.error).map(|i| i.to_string()).collect();
            return rpc::answer(&base, &request.id, &rpc::Reply::error(format!("the draft has errors; fix them first: {}", issues.join("; "))));
        }
        if checked.manifest.as_ref().is_some_and(|m| m.panels.is_empty()) {
            return rpc::answer(&base, &request.id, &rpc::Reply::ok(json!({ "note": "the draft has no panel: nothing to show" })));
        }
        if let Some(old) = self.plugins.preview.take() {
            rpc::answer(&base, &old.rpc, &rpc::Reply::error("another preview took its place"));
        }
        self.open_draft(&id, cx);
        self.ai.plugin_tab = 0;
        self.go(Page::Plugins, cx);
        let key = draft_key(&id);
        if let Some(pane) = self.plugins.panes.get_mut(&key) {
            pane.make_hidden(&key, p, window, cx);
            if !pane.live() {
                return rpc::answer(&base, &request.id, &rpc::Reply::error("the preview needs the system's web view, which this system does not have (Windows and macOS have one)"));
            }
        }
        self.plugins.preview = Some(PreviewJob { rpc: request.id, draft: id, started: Instant::now(), ready_at: None, capture_asked: None, png: None, refused: Vec::new() });
    }

    /// Follows the preview the agent asked for; answers once the page was watched and pictured. Whether to redraw.
    fn watch_preview(&mut self, base: &std::path::Path, cx: &mut Context<Self>) -> bool {
        let Some(job) = &mut self.plugins.preview else { return false };
        let key = draft_key(&job.draft);
        let shows = self.plugins.panes.get(&key).is_some_and(|pane| pane.shows(cx));
        let timed_out = job.started.elapsed() > PREVIEW_WAIT;
        let watched = job.ready_at.is_some_and(|t| t.elapsed() >= PREVIEW_WATCH);
        if watched && job.capture_asked.is_none() && job.png.is_none() {
            job.capture_asked = Some(Instant::now());
            let asked = shows && self.plugins.panes.get(&key).is_some_and(|pane| pane.capture(cx));
            if !asked {
                job.png = Some(Vec::new());
            }
            return false;
        }
        let pictured = job.png.is_some() || job.capture_asked.is_some_and(|t| t.elapsed() > Duration::from_secs(3));
        if !(watched && pictured) && !timed_out {
            return false;
        }
        let job = self.plugins.preview.take().expect("a preview");
        let logs = self.plugins.draft_logs.clone();
        let errors = logs.iter().filter(|l| l.level == "error").count();
        let mut result = json!({
            "started": job.ready_at.is_some(),
            "errors": errors,
            "refusedNavigation": job.refused,
            "note": if job.ready_at.is_none() { "the page's bridge never said it started: is the panel's entry an HTML page that loads?" } else { "watched for 2.5 s after it started" },
        });
        if !shows {
            result["picture"] = json!("none: the preview was hidden (a menu or a dialog over it, or another page shown)");
        }
        let reply = rpc::Reply {
            ok: true,
            result,
            error: None,
            logs,
            png: job.png.filter(|png| !png.is_empty()).map(|png| base64::engine::general_purpose::STANDARD.encode(png)),
        };
        rpc::answer(base, &job.rpc, &reply);
        true
    }

    /// The person allows what the consent dialog asks.
    pub fn allow_consent(&mut self, cx: &mut Context<Self>) {
        let Some(consent) = self.plugins.consent.take() else { return };
        let Some(base) = custom::base() else { return };
        match consent {
            Consent::Install(mut pending) => {
                let outcome = (|| -> Result<(u32, String), String> {
                    let (files, _) = plugins::read_draft(&base, &pending.id).ok_or("the draft is gone")?;
                    if plugins::fingerprint(&files) != pending.fingerprint {
                        return Err("the draft changed after the install was asked for: ask again".into());
                    }
                    let checked = plugins::check(&files, &pending.id, &format!("{}/{}", plugins::DRAFTS, pending.id));
                    let manifest = checked.manifest.filter(|_| !custom::has_error(&checked.issues)).ok_or("the draft is no valid plugin any more")?;
                    let granted: Vec<String> = plugins::names(&manifest.permissions).into_iter().collect();
                    let enabled = plugins::lock_entries(&base).get(&pending.id).is_none_or(|l| l.enabled);
                    let edits = plugins::install_edits(&base, &pending.id, &files, granted, &pending.author, enabled);
                    let summary = if pending.summary.trim().is_empty() { format!("Install the plugin {}", pending.id) } else { pending.summary.clone() };
                    let applied = changes::apply(&base, changes::ChangeSet { tool: "plugin_install".into(), summary, author: changes::Author::Agent(pending.author.clone()), edits })
                        .map_err(|issues| issues.iter().map(|i| i.to_string()).collect::<Vec<_>>().join("; "))?;
                    // (the person just allowed it: no Keep or Undo island on top)
                    let _ = changes::set_status(&base, applied.entry.id, changes::Status::Kept);
                    Ok((applied.entry.id, checked.strings.text(&manifest.name)))
                })();
                match outcome {
                    Ok((entry, name)) => {
                        pending.state = plugins::PendingState::Allowed;
                        pending.entry = Some(entry);
                        self.plugins.toast(&name, tr("Plugin installed"), tr("Its page is in the navigation pane, under Plugins."), false);
                    }
                    Err(e) => {
                        pending.state = plugins::PendingState::Failed;
                        pending.message = Some(e.clone());
                        self.plugins.toast(&pending.id, tr("The plugin could not be installed"), e, true);
                    }
                }
                // (unless another install of it was asked for meanwhile: that one is asked next)
                if plugins::read_pending(&base, &pending.id).is_none_or(|now| now.fingerprint == pending.fingerprint) {
                    let _ = plugins::write_pending(&base, &pending);
                }
            }
            Consent::Review(id) => {
                let layer = custom::current();
                if let Some(p) = layer.plugins.iter().find(|p| p.id() == id) {
                    let mut entry = p.lock.clone().unwrap_or_else(|| plugins::LockEntry { enabled: true, author: "person".into(), ..Default::default() });
                    entry.version = p.manifest.version.clone();
                    entry.files = plugins::hashes(&p.files);
                    entry.granted = plugins::names(&p.manifest.permissions).into_iter().collect();
                    entry.installed = plugins::now();
                    if p.lock.is_none() {
                        entry.enabled = true;
                    }
                    let edit = changes::Edit { path: custom::LOCK.into(), after: Some(plugins::lock_with(&base, &id, Some(&entry))) };
                    let summary = tr_with("Allow the plugin “{name}”", &[("name", &p.name())]);
                    if let Err(issues) = changes::apply(&base, changes::ChangeSet { tool: "plugin_allow".into(), summary, author: changes::Author::Person, edits: vec![edit] }) {
                        self.plugins.toast(&id, tr("The plugin could not be allowed"), issues.iter().map(|i| i.to_string()).collect::<Vec<_>>().join("; "), true);
                    }
                }
            }
        }
        self.sync_layer(cx);
    }

    /// The person refuses what the consent dialog asks.
    pub fn deny_consent(&mut self) {
        if let Some(Consent::Install(mut pending)) = self.plugins.consent.take()
            && let Some(base) = custom::base()
        {
            pending.state = plugins::PendingState::Denied;
            pending.message = Some("the person did not allow it".into());
            if plugins::read_pending(&base, &pending.id).is_none_or(|now| now.fingerprint == pending.fingerprint) {
                let _ = plugins::write_pending(&base, &pending);
            }
        }
    }

    /// Turns an installed plugin on or off (journaled as the person's change).
    pub fn set_plugin_enabled(&mut self, id: &str, on: bool, cx: &mut Context<Self>) {
        let Some(base) = custom::base() else { return };
        if let Some(edit) = plugins::enable_edit(&base, id, on) {
            let summary = if on { tr_with("Turn on the plugin {id}", &[("id", &id)]) } else { tr_with("Turn off the plugin {id}", &[("id", &id)]) };
            let _ = changes::apply(&base, changes::ChangeSet { tool: "plugin_enable".into(), summary, author: changes::Author::Person, edits: vec![edit] });
        }
        self.sync_layer(cx);
    }

    /// Removes an installed plugin (journaled: the journal brings it back).
    pub fn remove_plugin(&mut self, id: &str, cx: &mut Context<Self>) {
        let Some(base) = custom::base() else { return };
        let summary = tr_with("Remove the plugin {id}", &[("id", &id)]);
        let name = custom::current().plugins.iter().find(|q| q.id() == id).map(|q| q.name()).unwrap_or(id.to_string());
        match changes::apply(&base, changes::ChangeSet { tool: "plugin_remove".into(), summary, author: changes::Author::Person, edits: plugins::remove_edits(&base, id) }) {
            Ok(_) => self.plugins.toast(&name, tr("Plugin removed"), tr("Appearance > General > Customizations brings it back, with its data."), false),
            Err(issues) => self.plugins.toast(&name, tr("The plugin could not be removed"), issues.iter().map(|i| i.to_string()).collect::<Vec<_>>().join("; "), true),
        }
        plugins::tidy(&base);
        self.sync_layer(cx);
    }
}

// ---------------------------------------------------------------- drawing

/// A plugin's panel, filling the page's card: a slim bar (its name, who wrote it), then its page.
pub fn panel_page(shell: &mut Shell, key: &'static str, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
    let Some(panel) = plugins::panel(key) else {
        return v_flex().size_full().items_center().justify_center().child(look::meta(p, tr("This plugin is off or was removed."))).into_any_element();
    };
    let layer = custom::current();
    let plugin = layer.plugins.iter().find(|q| q.id() == panel.plugin);
    let author = plugin.map(|q| q.author_words()).unwrap_or_default();
    let version = plugin.map(|q| q.manifest.version.clone()).unwrap_or_default();
    let id = panel.plugin.clone();
    let bar = h_flex()
        .flex_shrink_0()
        .h(px(40.))
        .px_4()
        .gap_2()
        .items_center()
        .border_b_1()
        .border_color(p.divider)
        .child(Icon::new(icon(panel.icon)).size(px(15.)).text_color(p.text_secondary))
        .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(Page::Plugin(key).title()))
        .child(controls::chip(p, tr_with("Plugin {version} · by {author}", &[("version", &version), ("author", &author)])))
        .child(div().flex_1())
        .child(controls::icon_button(SharedString::from(format!("plugin-reload-{key}")), p, L::RotateCcw, tr("Reload the plugin"), act(cx, move |this, _| {
            this.plugins.panes.remove(key);
        })))
        .child(controls::icon_button(SharedString::from(format!("plugin-manage-{key}")), p, L::Settings, tr("Manage the plugins"), act(cx, |this, cx| {
            this.ai.plugin_tab = 0;
            this.go(Page::Plugins, cx);
        })));
    if let Some(why) = shell.plugins.suspended.get(&id).cloned() {
        let restart = controls::button_of(SharedString::from(format!("plugin-restart-{key}")), p, ButtonKind::Primary, Some(L::RotateCcw), tr("Start it again"), act(cx, move |this, _| this.restart_plugin(&id)));
        let body = v_flex().flex_1().items_center().justify_center().gap_3().px_8().child(div().text_sm().font_weight(FontWeight::MEDIUM).child(tr("Stopped for this session"))).child(look::meta(p, why)).child(restart);
        return v_flex().size_full().child(bar).child(body).into_any_element();
    }
    shell.ensure_pane(key);
    let covered = shell.dialog_open || shell.commands.is_open() || shell.ai.consent.is_some() || shell.plugins.consent.is_some() || shell.plugins.ask_tool.is_some() || controls::ui(cx).popup.is_some() || controls::ui(cx).context;
    let page = match shell.plugins.panes.get_mut(key) {
        Some(pane) => pane.element(key, p, covered, window, cx),
        None => look::meta(p, tr("This plugin's page could not be made.")).into_any_element(),
    };
    v_flex().size_full().child(bar).child(div().flex_1().min_h_0().child(page)).into_any_element()
}

/// The consent dialog, the question before a destructive tool, and the toasts: drawn over the window by the shell.
pub fn overlays(shell: &Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let mut out = Vec::new();
    if let Some(consent) = &shell.plugins.consent {
        out.push(consent_dialog(consent, p, cx));
    } else if let Some(ask) = &shell.plugins.ask_tool {
        let text = tr_with(
            "{agent} asks to run “{tool}” of the plugin “{plugin}”. The plugin says this tool changes or removes something.",
            &[("agent", &ask.request.client), ("tool", &ask.tool), ("plugin", &ask.plugin_name)],
        );
        let refuse = act(cx, |this, _| {
            if let Some(ask) = this.plugins.take_tool_ask()
                && let Some(base) = custom::base()
            {
                rpc::answer(&base, &ask.request.id, &rpc::Reply::error("the person did not allow this call"));
            }
        });
        let refuse_too = act(cx, |this, _| {
            if let Some(ask) = this.plugins.take_tool_ask()
                && let Some(base) = custom::base()
            {
                rpc::answer(&base, &ask.request.id, &rpc::Reply::error("the person did not allow this call"));
            }
        });
        let allow = act_window(cx, |this, window, cx| {
            if let Some(ask) = this.plugins.take_tool_ask() {
                this.start_tool(ask.request, true, window, cx);
            }
        });
        out.push(controls::dialog(
            p,
            tr("Run this plugin's tool?"),
            &text,
            vec![controls::button("tool-refuse", p, tr("Refuse"), refuse), controls::button_of("tool-allow", p, ButtonKind::Primary, None, tr("Run it"), allow)],
            refuse_too,
        ));
    }
    if !shell.plugins.toasts.is_empty() {
        let toasts = shell.plugins.toasts.iter().map(|t| {
            let mark = Icon::new(if t.warn { L::TriangleAlert } else { L::Bell }).size(px(15.)).flex_shrink_0().text_color(if t.warn { p.danger } else { p.accent });
            controls::island(
                p,
                vec![
                    div().pl_2().child(mark).into_any_element(),
                    v_flex()
                        .px_1()
                        .py_1()
                        .min_w_0()
                        .max_w(px(320.))
                        .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(t.title.clone()))
                        .when(!t.body.is_empty(), |d| d.child(div().text_xs().text_color(p.text_secondary).child(t.body.clone())))
                        .child(div().text_xs().text_color(p.text_tertiary).child(t.from.clone()))
                        .into_any_element(),
                ],
            )
            .p_2()
            .into_any_element()
        });
        out.push(v_flex().absolute().right(px(16.)).bottom(px(16.)).gap_2().items_end().children(toasts.collect::<Vec<_>>()).into_any_element());
    }
    out
}

/// What a consent dialog shows: title, name, version, author, what it adds, what it may reach, which of those are new, its folder.
type Asked = (String, String, String, String, Vec<String>, Vec<Permission>, Vec<String>, String);

fn consent_dialog(consent: &Consent, p: &Palette, cx: &mut Context<Shell>) -> AnyElement {
    let layer = custom::current();
    // what is asked: the plugin's name, version, author, what it adds and what it may reach
    let warnings: usize;
    let (title, name, version, author, adds, perms, new_perms, folder): Asked = match consent {
        Consent::Install(pending) => {
            let base = custom::base();
            let draft = base.as_deref().and_then(|b| plugins::read_draft(b, &pending.id));
            let checked = draft.as_ref().map(|(files, _)| plugins::check(files, &pending.id, plugins::DRAFTS)).unwrap_or_default();
            let name = checked.manifest.as_ref().map(|m| checked.strings.text(&m.name)).unwrap_or(pending.id.clone());
            let adds = checked.manifest.as_ref().map(|m| contributions(m, &checked.strings)).unwrap_or_default();
            let perms = checked.manifest.as_ref().map(|m| m.permissions.clone()).unwrap_or_default();
            warnings = checked.issues.iter().filter(|i| !i.error).count();
            let title = if pending.update { tr_with("Update “{name}”?", &[("name", &name)]) } else { tr_with("Install “{name}”?", &[("name", &name)]) };
            let folder = base.map(|b| plugins::draft_dir(&b, &pending.id).display().to_string()).unwrap_or_default();
            (title, name, pending.version.clone(), pending.author.clone(), adds, perms, pending.new_permissions.clone(), folder)
        }
        Consent::Review(id) => {
            let Some(plugin) = layer.plugins.iter().find(|q| q.id() == id) else { return div().into_any_element() };
            let name = plugin.name();
            let new_perms = plugin.missing().iter().map(Permission::name).collect();
            warnings = plugin.warnings.len();
            let folder = custom::base().map(|b| custom::path_in(&b, &format!("{}/{id}", plugins::PLUGINS)).display().to_string()).unwrap_or_default();
            (tr_with("Allow “{name}”?", &[("name", &name)]), name, plugin.manifest.version.clone(), plugin.author(), contributions(&plugin.manifest, &plugin.strings), plugin.manifest.permissions.clone(), new_perms, folder)
        }
    };
    let by_agent = !author.is_empty() && author != "person" && author != "?";
    let who = if by_agent { tr_with("Written by an AI agent ({agent}). Its code runs in a box: it reaches only what you allow here.", &[("agent", &author)]) } else { tr("Its code runs in a box: it reaches only what you allow here.").to_string() };
    let perm_rows: Vec<AnyElement> = perms
        .iter()
        .map(|perm| {
            let new = perm.asked() && new_perms.contains(&perm.name());
            h_flex()
                .gap_2()
                .items_center()
                .child(Icon::new(if perm.asked() { L::ShieldCheck } else { L::Check }).size(px(13.)).text_color(if perm.sensitive() { p.danger } else { p.text_secondary }))
                .child(div().text_sm().child(perm.words()))
                .when(new, |d| d.child(controls::chip(p, tr("new"))))
                .into_any_element()
        })
        .collect();
    let body = v_flex()
        .gap_3()
        .child(div().text_sm().text_color(p.text_secondary).child(format!("{name} {version}")))
        .child(div().text_sm().text_color(p.text_secondary).child(who))
        .when(!adds.is_empty(), |d| d.child(v_flex().gap_1().child(div().text_xs().font_weight(FontWeight::SEMIBOLD).text_color(p.text_tertiary).child(tr("It adds"))).children(adds.into_iter().map(|a| div().text_sm().child(a)))))
        .child(
            v_flex()
                .gap_1()
                .child(div().text_xs().font_weight(FontWeight::SEMIBOLD).text_color(p.text_tertiary).child(tr("It may")))
                .when(perm_rows.is_empty(), |d| d.child(div().text_sm().child(tr("Nothing outside its own panel"))))
                .children(perm_rows),
        )
        .when(warnings > 0, |d| d.child(div().text_xs().text_color(look::ink(p, look::Hue::Amber)).child(tr_with("The app's check found {count} things its code tries that it is not allowed (another site, eval…): they will be blocked.", &[("count", &warnings)]))))
        .child(div().text_xs().text_color(p.text_tertiary).child(tr_with("Its code: {folder}", &[("folder", &folder)])))
        .into_any_element();
    let folder_path = folder.clone();
    let actions = vec![
        controls::button("consent-code", p, tr("Show the code"), move |_, cx| cx.open_url(&format!("file:///{}", folder_path.replace('\\', "/").trim_start_matches('/')))),
        div().flex_1().into_any_element(),
        controls::button("plugin-consent-cancel", p, tr("Don't allow"), act(cx, |this, _| this.deny_consent())),
        controls::button_of("plugin-consent-ok", p, ButtonKind::Primary, Some(L::ShieldCheck), tr("Allow"), act(cx, |this, cx| this.allow_consent(cx))),
    ];
    controls::dialog_with(p, &title, body, 480., actions, act(cx, |this, _| this.deny_consent()))
}

/// What a plugin adds, in plain words.
pub fn contributions(m: &plugins::Manifest, strings: &plugins::Strings) -> Vec<String> {
    let mut out: Vec<String> = m.panels.iter().map(|panel| tr_with("A page: “{title}”", &[("title", &strings.text(&panel.title))])).collect();
    out.extend(m.commands.iter().map(|c| match &c.key {
        Some(k) => tr_with("A command: “{title}” ({key})", &[("title", &strings.text(&c.title)), ("key", k)]),
        None => tr_with("A command: “{title}”", &[("title", &strings.text(&c.title))]),
    }));
    out.extend(m.tools.iter().map(|t| if t.destructive { tr_with("A tool for agents: {name} (asks you before each call)", &[("name", &t.name)]) } else { tr_with("A tool for agents: {name}", &[("name", &t.name)]) }));
    out
}

#[cfg(test)]
mod tests {
    // (not `super::*`: gpui's own `test` attribute would come with it)
    use super::{Duration, Instant, L, Permission, SILENT_TO_STOP, Watch, icon, needed, plugins, watch, webpane};
    use serde_json::json;

    #[test]
    fn a_page_is_stopped_for_a_ping_it_leaves_not_for_the_time_it_was_hidden() {
        let (second, hour) = (Duration::from_secs(1), Duration::from_secs(3600));
        assert_eq!(watch(None, second), Watch::Wait);
        assert_eq!(watch(None, hour), Watch::Ask, "shown again after an hour");
        assert_eq!(watch(Some(second), hour), Watch::Wait);
        assert_eq!(watch(Some(SILENT_TO_STOP + second), hour), Watch::Stop);
    }

    #[test]
    fn what_the_app_sends_waits_for_what_the_page_reads_as_it_starts() {
        let mut pane = webpane::WebPane::new("notes", false, "index.html", Default::default(), String::new());
        assert!(!pane.may_settle(true), "its bridge has not started");
        pane.ready = Some(Instant::now());
        assert!(!pane.may_settle(false), "it still asks for what it keeps");
        assert!(pane.may_settle(true));
    }

    #[test]
    fn each_bridge_method_needs_its_permission() {
        assert_eq!(needed("ui/initialize", &json!({})), Ok(None));
        assert_eq!(needed("bodyshell/storage.set", &json!({})), Ok(Some(Permission::Storage)));
        assert_eq!(needed("bodyshell/clipboard.read", &json!({})), Ok(Some(Permission::ClipboardRead)));
        assert_eq!(needed("bodyshell/settings.set", &json!({ "key": "theme" })), Ok(Some(Permission::SettingsWrite("theme".into()))));
        assert_eq!(needed("ui/message", &json!({})), Ok(Some(Permission::AgentPrompt)));
        assert!(needed("ui/open-link", &json!({})).is_err());
        assert!(needed("bodyshell/fs.read", &json!({})).is_err());
        assert!(needed("process/exec", &json!({})).is_err());
    }

    #[test]
    fn every_icon_a_manifest_may_name_is_drawn() {
        for name in plugins::ICONS {
            assert!(name == "puzzle" || icon(name) != L::Puzzle, "{name}");
        }
    }

    #[test]
    fn the_bridge_names_only_methods_the_app_answers() {
        for m in ["ui/initialize", "bodyshell/storage.get", "bodyshell/storage.set", "bodyshell/storage.remove", "bodyshell/storage.keys", "bodyshell/notify", "bodyshell/clipboard.write", "bodyshell/clipboard.read", "bodyshell/fs.pick", "bodyshell/command.run", "ui/message", "bodyshell/agent.context", "bodyshell/settings.set"] {
            assert!(webpane::BRIDGE.contains(&format!("\"{m}\"")), "{m}");
            assert!(needed(m, &json!({ "key": "theme" })).is_ok(), "{m}");
        }
    }
}
