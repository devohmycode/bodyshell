//! The user layer: what the person, or an AI agent working for them, changes in the app without touching its code.
//!
//! It is a folder of plain files beside the settings, `<settings folder>/custom/`:
//!
//! | File | What it changes | Module |
//! | --- | --- | --- |
//! | `theme/tokens.json` | Shapes, fonts and colours, as design tokens (DTCG 2025.10) | [`tokens`] |
//! | `theme/tokens.dark.json`, `theme/tokens.light.json` | Colours of one mode only | [`tokens`] |
//! | `layout.json` | The navigation pane: groups, order, hidden pages, the start page | [`layout`] |
//! | `keybindings.json` | Keyboard shortcuts for the app's actions | [`keys`] |
//! | `locales/en.json`, `locales/fr.json` | The interface's words, renamed in English and in French | [`labels`] |
//! | `plugins/<id>/` | The installed plugins (`plugins/.drafts/` the agent's drafts) | [`plugins`] |
//! | `bodyshell.lock.json` | The app, the formats' version, and each plugin's files and permissions granted | [`plugins`] |
//! | `AGENTS.md` | What an agent opening the folder should know (written by the app) | |
//! | `.history/` | The journal of changes, each with the files as they were before | [`changes`] |
//!
//! The precedence of the look is: built in, then the theme folder (`themes`), then this layer, then the person's own
//! choices in Settings > Appearance (`settings.toml`).
//!
//! Every change made through the app or its MCP server ([`mcp`]) goes through the change engine ([`changes`]): it is
//! validated, written, journaled and can be undone. The running app reads the folder again when a file changes
//! ([`stamp`]). With the safe mode on (`--safe-mode`, Shift held at launch, or after a start that did not finish), the
//! layer is not read at all.

pub mod changes;
pub mod keys;
pub mod labels;
pub mod layout;
pub mod mcp;
pub mod patch;
// @bodyshell:if agents
pub mod plugins;
pub mod rpc;
// @bodyshell:end
pub mod tokens;

use std::fmt;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, OnceLock, RwLock};

/// The layer's folder, under the settings folder.
pub const DIR: &str = "custom";
/// The layer's files, relative to the settings folder (with `/` on every platform).
pub const TOKENS: &str = "custom/theme/tokens.json";
pub const TOKENS_DARK: &str = "custom/theme/tokens.dark.json";
pub const TOKENS_LIGHT: &str = "custom/theme/tokens.light.json";
pub const LAYOUT: &str = "custom/layout.json";
pub const KEYBINDINGS: &str = "custom/keybindings.json";
pub const LABELS_EN: &str = "custom/locales/en.json";
pub const LABELS_FR: &str = "custom/locales/fr.json";
pub const AGENTS_MD: &str = "custom/AGENTS.md";
pub const HISTORY: &str = "custom/.history";
pub const LOCK: &str = "custom/bodyshell.lock.json";
/// The person's settings: a change may write it too (the theme, the language ...), journaled like the rest.
pub const SETTINGS: &str = "settings.toml";

/// The files a change may write. Nothing else is ever written by the change engine.
pub const WRITABLE: [&str; 8] = [TOKENS, TOKENS_DARK, TOKENS_LIGHT, LAYOUT, KEYBINDINGS, LABELS_EN, LABELS_FR, SETTINGS];

/// The version of the layer's file formats. A layer written for a later version is still read, with a warning.
pub const LAYER_VERSION: u32 = 1;

/// Something a file of the layer gets wrong: an error (the change is refused; at start-up the part is left out) or a
/// warning (it is applied, and said).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Issue {
    pub error: bool,
    /// Where: a file, a token, a binding.
    pub at: String,
    pub message: String,
}

impl Issue {
    pub fn error(at: impl Into<String>, message: impl Into<String>) -> Self {
        Self { error: true, at: at.into(), message: message.into() }
    }

    pub fn warning(at: impl Into<String>, message: impl Into<String>) -> Self {
        Self { error: false, at: at.into(), message: message.into() }
    }
}

impl fmt::Display for Issue {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let kind = if self.error { "error" } else { "warning" };
        if self.at.is_empty() { write!(f, "{kind}: {}", self.message) } else { write!(f, "{kind}: {}: {}", self.at, self.message) }
    }
}

/// Whether a list of issues holds an error.
pub fn has_error(issues: &[Issue]) -> bool {
    issues.iter().any(|i| i.error)
}

/// The layer as read: each part, and what could not be read.
#[derive(Clone, Debug, Default)]
pub struct Layer {
    pub tokens: tokens::Tokens,
    pub layout: layout::Layout,
    pub keys: keys::Keymap,
    pub labels: labels::Labels,
    // @bodyshell:if agents
    /// The installed plugins (each in its state: on, off, waiting for the person).
    pub plugins: Vec<plugins::Installed>,
    // @bodyshell:end
    /// What could not be read (errors are left out of the layer), for the Appearance page and the log.
    pub issues: Vec<Issue>,
}

/// The settings folder, where the layer's paths start.
pub fn base() -> Option<PathBuf> {
    crate::settings::app_dir()
}

/// A path of the layer (`custom/layout.json`) under a settings folder.
pub fn path_in(base: &Path, rel: &str) -> PathBuf {
    rel.split('/').fold(base.to_path_buf(), |p, part| p.join(part))
}

/// A file's text, or none when it is missing (or unreadable, which is logged).
pub fn read_text(base: &Path, rel: &str) -> Option<String> {
    try_read_text(base, rel).unwrap_or_else(|e| {
        log::warn!("custom: {rel}: {e}");
        None
    })
}

/// A file's text, none when it is missing, or why it cannot be read.
pub fn try_read_text(base: &Path, rel: &str) -> std::io::Result<Option<String>> {
    match std::fs::read_to_string(path_in(base, rel)) {
        Ok(t) => Ok(Some(t)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e),
    }
}

/// A JSON file's value: none when missing, an issue when it is no JSON object.
pub fn parse_json(rel: &str, text: &str) -> Result<serde_json::Value, Issue> {
    match serde_json::from_str::<serde_json::Value>(text) {
        Ok(v @ serde_json::Value::Object(_)) => Ok(v),
        Ok(_) => Err(Issue::error(rel, "the file must hold a JSON object")),
        Err(e) => Err(Issue::error(rel, format!("not valid JSON: {e}"))),
    }
}

/// Reads the whole layer from a settings folder. What cannot be read is left out and listed in `issues`.
pub fn read(base: &Path) -> Layer {
    let mut layer = Layer::default();
    let text = |rel: &str| read_text(base, rel);
    // @bodyshell:if agents
    // the plugins first: their panels are pages of the layout, their commands actions of the keys
    let (installed, issues) = plugins::read_installed(base);
    plugins::register(&installed);
    // (the built-in pane holds the panels of the plugins that run: made again now they are known)
    layer.layout = layout::Layout::default();
    layer.plugins = installed;
    layer.issues.extend(issues);
    // @bodyshell:end
    let (shared, dark, light) = (text(TOKENS), text(TOKENS_DARK), text(TOKENS_LIGHT));
    let (t, issues) = tokens::parse_files(shared.as_deref(), dark.as_deref(), light.as_deref());
    layer.tokens = t;
    layer.issues.extend(issues);
    if let Some(src) = text(LAYOUT) {
        let (l, issues) = layout::parse(&src);
        layer.layout = l;
        layer.issues.extend(issues);
    }
    if let Some(src) = text(KEYBINDINGS) {
        let (k, issues) = keys::parse(&src);
        layer.keys = k;
        layer.issues.extend(issues);
    }
    // @bodyshell:if agents
    let issues = layer.keys.add_asked(&keys::asked());
    layer.issues.extend(issues);
    // @bodyshell:end
    let (en, fr) = (text(LABELS_EN), text(LABELS_FR));
    if en.is_some() || fr.is_some() {
        let (l, issues) = labels::parse(en.as_deref(), fr.as_deref());
        layer.labels = l;
        layer.issues.extend(issues);
    }
    if let Some(src) = text(LOCK)
        && let Ok(v) = serde_json::from_str::<serde_json::Value>(&src)
        && let Some(n) = v.get("layerVersion").and_then(|n| n.as_u64())
        && n > LAYER_VERSION as u64
    {
        layer.issues.push(Issue::warning(LOCK, format!("written for layer version {n}; this app reads version {LAYER_VERSION}")));
    }
    layer
}

static LAYER: RwLock<Option<Arc<Layer>>> = RwLock::new(None);
static SAFE_MODE: AtomicBool = AtomicBool::new(false);

/// The layer in use (empty in the safe mode, or before [`reload`]).
pub fn current() -> Arc<Layer> {
    static EMPTY: OnceLock<Arc<Layer>> = OnceLock::new();
    LAYER.read().ok().and_then(|l| l.clone()).unwrap_or_else(|| EMPTY.get_or_init(|| Arc::new(Layer::default())).clone())
}

/// Whether the layer is off for this run.
pub fn safe_mode() -> bool {
    SAFE_MODE.load(Ordering::Relaxed)
}

/// Turns the safe mode on (the layer is put away) or off (it is read again).
pub fn set_safe_mode(on: bool) {
    SAFE_MODE.store(on, Ordering::Relaxed);
    reload();
}

/// Reads the layer again from the disk (none in the safe mode) and puts it in use: the style and the colours, the words.
pub fn reload() {
    let layer = match (safe_mode(), base()) {
        (false, Some(base)) => read(&base),
        _ => {
            // @bodyshell:if agents
            // (no plugin runs in the safe mode)
            plugins::register(&[]);
            // @bodyshell:end
            Layer::default()
        }
    };
    for issue in &layer.issues {
        log::warn!("custom: {issue}");
    }
    install(layer);
}

/// Puts a layer in use.
pub fn install(layer: Layer) {
    crate::theme::set_layer_style(layer.tokens.font.clone(), layer.tokens.style.clone());
    labels::install(&layer.labels);
    if let Ok(mut l) = LAYER.write() {
        *l = Some(Arc::new(layer));
    }
}

/// Puts the layer's colours over a palette (after the theme folder's): its shared ones, then those of the palette's
/// mode.
pub fn apply_colors(p: &mut crate::theme::Palette) {
    let layer = current();
    layer.tokens.apply_colors(p);
}

/// A fingerprint of the files the running app follows: the layer's, the settings and the journal. It changes when one
/// of them is written, created or removed.
pub fn stamp(base: &Path) -> u64 {
    let mut h = changes::Fnv::new();
    let mut add = |path: PathBuf| {
        if let Ok(m) = std::fs::metadata(&path) {
            h.write(path.to_string_lossy().as_bytes());
            h.write(&m.len().to_le_bytes());
            if let Ok(t) = m.modified()
                && let Ok(d) = t.duration_since(std::time::UNIX_EPOCH)
            {
                h.write(&d.as_nanos().to_le_bytes());
            }
        }
    };
    for rel in WRITABLE.iter().chain([&LOCK]) {
        add(path_in(base, rel));
    }
    // @bodyshell:if agents
    // the plugins' files, the drafts and the consents waiting
    fn walk(dir: &Path, depth: usize, add: &mut dyn FnMut(PathBuf)) {
        let Ok(entries) = std::fs::read_dir(dir) else { return };
        for e in entries.flatten() {
            let path = e.path();
            if e.file_type().is_ok_and(|t| t.is_dir()) {
                if depth < 6 {
                    walk(&path, depth + 1, add);
                }
            } else {
                add(path);
            }
        }
    }
    let plugins = path_in(base, plugins::PLUGINS);
    add(plugins.clone());
    walk(&plugins, 0, &mut add);
    // @bodyshell:end
    h.write(&journal_stamp(base).to_le_bytes());
    h.finish()
}

/// A fingerprint of the journal: its folder changes when an entry comes or goes, the newest entry's file when its state
/// changes. (An older entry's state changes only with a new entry, or by the app itself.)
pub fn journal_stamp(base: &Path) -> u64 {
    let mut h = changes::Fnv::new();
    let history = path_in(base, HISTORY);
    let last = changes::last_entry_dir(base).map(|d| d.join("change.json"));
    for path in std::iter::once(history).chain(last) {
        if let Ok(m) = std::fs::metadata(&path) {
            h.write(path.to_string_lossy().as_bytes());
            h.write(&m.len().to_le_bytes());
            if let Ok(t) = m.modified()
                && let Ok(d) = t.duration_since(std::time::UNIX_EPOCH)
            {
                h.write(&d.as_nanos().to_le_bytes());
            }
        }
    }
    h.finish()
}

/// Makes the folder ready for an agent: the folder itself, its `AGENTS.md` and its lock file, when they are missing.
pub fn prepare(base: &Path) {
    let write_if_missing = |rel: &str, text: &str| {
        let path = path_in(base, rel);
        if !path.exists() {
            if let Some(dir) = path.parent() {
                let _ = std::fs::create_dir_all(dir);
            }
            if let Err(e) = std::fs::write(&path, text) {
                log::warn!("custom: could not write {rel}: {e}");
            }
        }
    };
    write_if_missing(AGENTS_MD, AGENTS_TEXT);
    write_if_missing(LOCK, &lock_text());
}

/// What the lock file says: the app the layer was written for and the version of its formats.
pub fn lock_text() -> String {
    let v = serde_json::json!({ "app": crate::APP_ID, "appVersion": env!("CARGO_PKG_VERSION"), "layerVersion": LAYER_VERSION });
    serde_json::to_string_pretty(&v).unwrap_or_default() + "\n"
}

/// The `AGENTS.md` the app writes into the folder, for an agent that opens it without the app's MCP server.
pub const AGENTS_TEXT: &str = include_str!("agents.md");

/// The start of a run: the safe mode when it is asked for (an argument, an environment variable, Shift held) or when
/// the last start did not finish; then the layer read and put in use. Returns why the safe mode is on, if it is.
pub fn start(args_safe: bool) -> Option<SafeReason> {
    let asked = args_safe || std::env::var_os("BODYSHELL_SAFE_MODE").is_some_and(|v| !v.is_empty() && v != "0") || crate::platform::shift_held();
    let reason = if asked {
        Some(SafeReason::Asked)
    } else if base().is_some_and(|b| path_in(&b, STARTING).exists()) {
        Some(SafeReason::LastStartFailed)
    } else {
        None
    };
    SAFE_MODE.store(reason.is_some(), Ordering::Relaxed);
    if let Some(base) = base() {
        prepare(&base);
        // removed once the window has drawn (see `started`): found at the next start, it means this one did not finish
        let _ = std::fs::write(path_in(&base, STARTING), b"");
    }
    reload();
    reason
}

/// Marks the start as finished: the window has drawn with the layer in use, or has answered the person, who closes it.
pub fn started() {
    if let Some(base) = base() {
        let _ = std::fs::remove_file(path_in(&base, STARTING));
    }
}

/// Present while the app starts (see [`start`]).
const STARTING: &str = "custom/.starting";

/// Why the safe mode is on.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SafeReason {
    /// The person asked for it.
    Asked,
    /// The last start did not reach its first frame.
    LastStartFailed,
}

#[cfg(test)]
pub(crate) mod test_dir {
    use std::path::PathBuf;
    use std::sync::atomic::{AtomicUsize, Ordering};

    /// A new empty folder for a test, removed when dropped.
    pub struct TempDir(pub PathBuf);

    impl TempDir {
        pub fn new(name: &str) -> Self {
            static N: AtomicUsize = AtomicUsize::new(0);
            let dir = std::env::temp_dir().join(format!("bodyshell-test-{}-{name}-{}", std::process::id(), N.fetch_add(1, Ordering::Relaxed)));
            let _ = std::fs::remove_dir_all(&dir);
            std::fs::create_dir_all(&dir).unwrap();
            Self(dir)
        }
    }

    impl Drop for TempDir {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::test_dir::TempDir;
    use super::*;

    #[test]
    fn a_missing_layer_is_an_empty_one_and_a_broken_file_says_why() {
        let dir = TempDir::new("layer");
        let layer = read(&dir.0);
        assert!(layer.issues.is_empty());
        assert!(layer.layout.is_default());
        std::fs::create_dir_all(dir.0.join("custom")).unwrap();
        std::fs::write(path_in(&dir.0, LAYOUT), "{ not json").unwrap();
        let layer = read(&dir.0);
        assert!(layer.issues.iter().any(|i| i.error && i.at == LAYOUT), "{:?}", layer.issues);
        assert!(layer.layout.is_default(), "a layout that cannot be read leaves the built-in one");
    }

    #[test]
    fn the_stamp_follows_the_files() {
        let dir = TempDir::new("stamp");
        let before = stamp(&dir.0);
        assert_eq!(before, stamp(&dir.0));
        std::fs::create_dir_all(dir.0.join("custom")).unwrap();
        std::fs::write(path_in(&dir.0, LAYOUT), "{}").unwrap();
        assert_ne!(before, stamp(&dir.0));
    }

    /// The skill's schemas and guides name what the code reads.
    #[test]
    fn the_skill_speaks_of_what_the_code_reads() {
        use serde_json::Value;
        macro_rules! schema {
            ($name:literal) => {
                serde_json::from_str::<Value>(include_str!(concat!("../../skills/bodyshell-customize/assets/schemas/", $name))).expect($name)
            };
        }
        let strings = |v: &Value| -> Vec<String> { v.as_array().unwrap().iter().map(|x| x.as_str().unwrap().to_string()).collect() };
        let ids: Vec<String> = crate::app::Page::ALL.iter().map(|p| p.id().to_string()).collect();
        let layout = schema!("layout.schema.json");
        assert_eq!(strings(&layout["properties"]["startPage"]["anyOf"][0]["enum"]), ids);
        let movable: Vec<String> = ids.iter().filter(|i| *i != "appearance").cloned().collect();
        assert_eq!(strings(&layout["properties"]["hidden"]["items"]["anyOf"][0]["enum"]), movable);
        assert_eq!(strings(&layout["properties"]["groups"]["items"]["properties"]["pages"]["items"]["anyOf"][0]["enum"]), movable);
        // a plugin's panel and command, as the layout and the keys name them
        let plugin_page = layout["properties"]["hidden"]["items"]["anyOf"][1]["pattern"].as_str().unwrap().to_string();
        assert!(plugin_page.starts_with("^plugin:"));
        let keys = schema!("keybindings.schema.json");
        let mut actions: Vec<String> = ids.iter().map(|i| format!("page.{i}")).collect();
        actions.extend(["palette.toggle", "pane.toggle"].map(String::from));
        actions.extend((1..=9).map(|n| format!("pane.entry-{n}")));
        actions.extend(["theme.toggle", "history.undo", "layer.reload"].map(String::from));
        assert!(actions.iter().all(|a| keys::Action::parse(a).is_some()));
        // (one action, a plugin's, a list of them, or none at all)
        let action = &keys["properties"]["bindings"]["items"]["properties"]["action"]["oneOf"];
        assert_eq!(strings(&action[0]["enum"]), actions);
        assert_eq!(strings(&action[2]["items"]["anyOf"][0]["enum"]), actions);
        assert_eq!(action[3]["const"], "none");
        // (a plugin's command, or one of its panels as a page)
        let plugin_action = plugin_page.replacen("^", "^(page\\.)?", 1);
        assert_eq!(action[1]["pattern"].as_str(), Some(plugin_action.as_str()));
        assert_eq!(action[2]["items"]["anyOf"][1]["pattern"].as_str(), Some(plugin_action.as_str()));
        assert_eq!(keys::ACTIONS.iter().filter(|(n, _)| !n.starts_with("plugin:")).count(), 8, "page.<id>, palette.toggle, pane.toggle, pane.entry-<n>, the three others above and none (and plugin:<plugin>/<command>)");
        let tokens_schema = schema!("tokens.schema.json");
        let style = tokens_schema["x-bodyshell-styleTokens"].as_object().unwrap();
        assert_eq!(style.len(), tokens::STYLE_TOKENS.len());
        for spec in tokens::STYLE_TOKENS {
            assert_eq!(style[spec.name], spec.kind.dtcg_type(), "{}", spec.name);
        }
        let colors = tokens_schema["x-bodyshell-colorTokens"].as_object().unwrap();
        assert_eq!(colors.len(), crate::themes::COLOR_KEYS.len());
        for key in crate::themes::COLOR_KEYS {
            assert_eq!(colors[&tokens::color_token(key)], *key);
        }
        let skill = include_str!("../../skills/bodyshell-customize/SKILL.md");
        let front = skill.strip_prefix("---\n").and_then(|s| s.split_once("\n---\n")).map(|(f, _)| f).expect("a frontmatter");
        assert!(front.lines().any(|l| l == "name: bodyshell-customize"), "the name is the folder's");
        let description = front.lines().find_map(|l| l.strip_prefix("description: ")).unwrap();
        assert!(!description.is_empty() && description.len() <= 1024);
        let tokens_guide = include_str!("../../skills/bodyshell-customize/references/tokens.md");
        for spec in tokens::STYLE_TOKENS {
            assert!(tokens_guide.contains(&format!("`{}`", spec.name)), "the tokens guide leaves out {}", spec.name);
        }
    }

    #[test]
    fn the_folder_is_prepared_once() {
        let dir = TempDir::new("prepare");
        prepare(&dir.0);
        let agents = std::fs::read_to_string(path_in(&dir.0, AGENTS_MD)).unwrap();
        assert!(agents.contains("bodyshell-customize"));
        std::fs::write(path_in(&dir.0, AGENTS_MD), "mine").unwrap();
        prepare(&dir.0);
        assert_eq!(std::fs::read_to_string(path_in(&dir.0, AGENTS_MD)).unwrap(), "mine", "a file the person changed is kept");
        let lock: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path_in(&dir.0, LOCK)).unwrap()).unwrap();
        assert_eq!(lock["layerVersion"], LAYER_VERSION);
    }
}
