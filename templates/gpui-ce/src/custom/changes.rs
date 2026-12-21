//! The change engine: every change to the user layer is validated, journaled with the files as they were, and can be
//! undone.
//!
//! A change is a set of whole files to write ([`ChangeSet`]), only among [`super::WRITABLE`], the lock file and the
//! installed plugins' files (`custom/plugins/<id>/…`). [`apply`] reads the files
//! as they would be, refuses the change if one has an error (the contrast of the text included), then writes an entry
//! in `custom/.history/NNNN-tool/`: `change.json` (who, what, why, each file's hash before and after), `before/` (each
//! file as it was) and `after/` (as the change left it). Only then are the files written, each one whole (beside it,
//! then moved over it).
//!
//! [`undo`] puts the files of an entry back as they were, through a new entry, so an undo is journaled (and can be
//! undone) like any change. A file changed since the entry is undone place by place when it is JSON or TOML: what the
//! entry changed goes back, what changed since stays; a place changed both by the entry and since is a conflict, and
//! nothing is undone.
//!
//! An agent's change waits for the person ([`Status::Pending`]): the running app shows it with Keep and Undo, and
//! undoes a risky one by itself if it is not kept in time. The journal keeps the last [`KEEP`] entries.

use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::{Issue, has_error, path_in};

/// How many entries the journal keeps.
pub const KEEP: usize = 200;

/// FNV-1a, 64 bits: to tell whether a file is still as an entry left it (not a protection against anyone).
pub struct Fnv(u64);

impl Fnv {
    pub fn new() -> Self {
        Fnv(0xcbf2_9ce4_8422_2325)
    }

    pub fn write(&mut self, bytes: &[u8]) {
        for b in bytes {
            self.0 ^= *b as u64;
            self.0 = self.0.wrapping_mul(0x0000_0100_0000_01b3);
        }
    }

    pub fn finish(&self) -> u64 {
        self.0
    }
}

impl Default for Fnv {
    fn default() -> Self {
        Self::new()
    }
}

/// A file's hash, as the journal writes it.
pub fn hash(text: &str) -> String {
    let mut h = Fnv::new();
    h.write(text.as_bytes());
    format!("{:016x}", h.finish())
}

/// Who made a change.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Author {
    Person,
    /// An agent, by the name its client gives (`claude-code`).
    Agent(String),
}

impl Author {
    fn name(&self) -> String {
        match self {
            Author::Person => "person".into(),
            Author::Agent(name) => name.clone(),
        }
    }
}

/// A file to write: its path among [`super::WRITABLE`], and its whole new text (`None` removes it).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Edit {
    pub path: String,
    pub after: Option<String>,
}

/// A change: files to write together, why, and by whom.
#[derive(Clone, Debug)]
pub struct ChangeSet {
    /// What made it: an MCP tool's name, `undo`, `appearance` ...
    pub tool: String,
    /// One line for the person, in their language if the agent can.
    pub summary: String,
    pub author: Author,
    pub edits: Vec<Edit>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    /// An agent's change the person has not kept or undone yet.
    Pending,
    Kept,
    Undone,
}

/// A file an entry changed: its path, and its hash before and after (`None`: absent).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct FileChange {
    pub path: String,
    pub before: Option<String>,
    pub after: Option<String>,
}

/// An entry of the journal (`change.json`).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    pub id: u32,
    /// Seconds since 1970.
    pub time: u64,
    /// `person`, or the agent's name.
    pub author: String,
    pub by_agent: bool,
    pub tool: String,
    pub summary: String,
    pub files: Vec<FileChange>,
    pub status: Status,
    /// Whether the change came with warnings (a low contrast ...): the running app undoes it by itself unless kept.
    #[serde(default)]
    pub risky: bool,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub warnings: Vec<String>,
    /// The entry this one undoes.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub undoes: Option<u32>,
    /// The entry that undid this one.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub undone_by: Option<u32>,
}

impl Entry {
    /// The entry as an agent reads it.
    pub fn to_json(&self) -> Value {
        serde_json::to_value(self).unwrap_or(Value::Null)
    }
}

/// What [`apply`] and [`undo`] give back: the entry written, and the warnings.
#[derive(Clone, Debug)]
pub struct Applied {
    pub entry: Entry,
    pub warnings: Vec<Issue>,
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

fn history(base: &Path) -> PathBuf {
    path_in(base, super::HISTORY)
}

/// The entries' folders, by id, oldest first.
fn entry_dirs(base: &Path) -> Vec<(u32, PathBuf)> {
    let mut dirs: Vec<(u32, PathBuf)> = std::fs::read_dir(history(base))
        .into_iter()
        .flatten()
        .flatten()
        .filter(|e| e.file_type().is_ok_and(|t| t.is_dir()))
        .filter_map(|e| {
            let name = e.file_name().to_string_lossy().into_owned();
            let id = name.split('-').next()?.parse::<u32>().ok()?;
            Some((id, e.path()))
        })
        .collect();
    dirs.sort_by_key(|(id, _)| *id);
    dirs
}

/// The newest entry's folder.
pub fn last_entry_dir(base: &Path) -> Option<PathBuf> {
    entry_dirs(base).pop().map(|(_, d)| d)
}

fn read_entry(dir: &Path) -> Option<Entry> {
    serde_json::from_str(&std::fs::read_to_string(dir.join("change.json")).ok()?).ok()
}

/// The journal, newest first.
pub fn list(base: &Path) -> Vec<Entry> {
    entry_dirs(base).into_iter().rev().filter_map(|(_, d)| read_entry(&d)).collect()
}

/// An entry and its folder.
pub fn get(base: &Path, id: u32) -> Option<(PathBuf, Entry)> {
    entry_dirs(base).into_iter().find(|(i, _)| *i == id).and_then(|(_, d)| read_entry(&d).map(|e| (d, e)))
}

fn write_entry(dir: &Path, entry: &Entry) -> std::io::Result<()> {
    let text = serde_json::to_string_pretty(entry).map_err(std::io::Error::other)? + "\n";
    write_whole(&dir.join("change.json"), &text)
}

/// Marks an entry kept or undone.
pub fn set_status(base: &Path, id: u32, status: Status) -> std::io::Result<()> {
    let (dir, mut entry) = get(base, id).ok_or_else(|| std::io::Error::new(std::io::ErrorKind::NotFound, format!("no entry {id}")))?;
    entry.status = status;
    write_entry(&dir, &entry)
}

/// Writes a file whole: beside it, then moved over it, so a crash never leaves half a file.
fn write_whole(path: &Path, text: &str) -> std::io::Result<()> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension(format!("{}.tmp", path.extension().map(|e| e.to_string_lossy().into_owned()).unwrap_or_default()));
    std::fs::write(&tmp, text)?;
    std::fs::rename(&tmp, path)
}

fn write_or_remove(base: &Path, rel: &str, text: Option<&str>) -> std::io::Result<()> {
    let path = path_in(base, rel);
    match text {
        Some(t) => write_whole(&path, t),
        None => match std::fs::remove_file(&path) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e),
            _ => Ok(()),
        },
    }
}

/// Held while a change is written, so the app and its MCP server never write the journal at once.
struct Lock(PathBuf);

impl Lock {
    fn take(base: &Path) -> Result<Lock, Issue> {
        let dir = history(base);
        std::fs::create_dir_all(&dir).map_err(|e| Issue::error(super::HISTORY, e.to_string()))?;
        let path = dir.join(".lock");
        for _ in 0..40 {
            match std::fs::OpenOptions::new().write(true).create_new(true).open(&path) {
                Ok(_) => return Ok(Lock(path)),
                Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {
                    // a lock left by a run that stopped mid-change is old: taken over
                    let stale = std::fs::metadata(&path).and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|age| age > Duration::from_secs(30));
                    if stale {
                        let _ = std::fs::remove_file(&path);
                    } else {
                        std::thread::sleep(Duration::from_millis(50));
                    }
                }
                Err(e) => return Err(Issue::error(super::HISTORY, e.to_string())),
            }
        }
        Err(Issue::error(super::HISTORY, "another change is being written; try again"))
    }
}

impl Drop for Lock {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.0);
    }
}

/// A file as it would be after a change: the change's text for it, else the disk's.
fn would_be(base: &Path, edits: &[Edit], rel: &str) -> Option<String> {
    match edits.iter().find(|e| e.path == rel) {
        Some(e) => e.after.clone(),
        None => super::read_text(base, rel),
    }
}

/// What is wrong with the layer as a change would leave it, for the parts the change touches.
pub fn validate(base: &Path, edits: &[Edit]) -> Vec<Issue> {
    let mut issues = Vec::new();
    for e in edits {
        let writable = super::WRITABLE.contains(&e.path.as_str()) || e.path == super::LOCK;
        // @bodyshell:if agents
        let writable = writable || super::plugins::plugin_path(&e.path).is_some();
        // @bodyshell:end
        if !writable {
            issues.push(Issue::error(&e.path, "a change may write only the user layer's files, its plugins and the settings"));
        }
    }
    if has_error(&issues) {
        return issues;
    }
    let touches = |paths: &[&str]| edits.iter().any(|e| paths.contains(&e.path.as_str()));
    let file = |rel: &str| would_be(base, edits, rel);
    if touches(&[super::TOKENS, super::TOKENS_DARK, super::TOKENS_LIGHT]) {
        let (shared, dark, light) = (file(super::TOKENS), file(super::TOKENS_DARK), file(super::TOKENS_LIGHT));
        let (tokens, found) = super::tokens::parse_files(shared.as_deref(), dark.as_deref(), light.as_deref());
        issues.extend(found);
        issues.extend(super::tokens::check_contrast(&tokens));
    }
    if touches(&[super::LAYOUT])
        && let Some(src) = file(super::LAYOUT)
    {
        issues.extend(super::layout::parse(&src).1);
    }
    if touches(&[super::KEYBINDINGS])
        && let Some(src) = file(super::KEYBINDINGS)
    {
        issues.extend(super::keys::parse(&src).1);
    }
    if touches(&[super::LABELS_EN, super::LABELS_FR]) {
        issues.extend(super::labels::parse(file(super::LABELS_EN).as_deref(), file(super::LABELS_FR).as_deref()).1);
    }
    if touches(&[super::SETTINGS])
        && let Some(src) = file(super::SETTINGS)
        && let Err(e) = toml::from_str::<crate::settings::Settings>(&src)
    {
        issues.push(Issue::error(super::SETTINGS, e.to_string()));
    }
    // @bodyshell:if agents
    issues.extend(super::plugins::validate_edits(base, edits));
    // @bodyshell:end
    issues
}

/// A folder name's part for a tool: `theme_patch` → `theme-patch`.
fn slug(tool: &str) -> String {
    let s: String = tool.chars().map(|c| if c.is_ascii_alphanumeric() { c.to_ascii_lowercase() } else { '-' }).collect();
    s.trim_matches('-').chars().take(32).collect()
}

/// Validates a change, journals it and writes its files. Refused (with the issues) when a file would have an error or
/// nothing would change.
pub fn apply(base: &Path, set: ChangeSet) -> Result<Applied, Vec<Issue>> {
    let issues = validate(base, &set.edits);
    if has_error(&issues) {
        return Err(issues);
    }
    write_change(base, set, issues, None)
}

fn write_change(base: &Path, set: ChangeSet, warnings: Vec<Issue>, undoes: Option<u32>) -> Result<Applied, Vec<Issue>> {
    let _lock = Lock::take(base).map_err(|e| vec![e])?;
    let befores: Vec<Option<String>> = set.edits.iter().map(|e| super::read_text(base, &e.path)).collect();
    if set.edits.iter().zip(&befores).all(|(e, b)| e.after == *b) {
        return Err(vec![Issue::error("", "nothing would change: the files already read so")]);
    }
    // the entry's folder: the next id (another process may take one at the same moment: then the one after)
    let mut id = entry_dirs(base).last().map_or(1, |(id, _)| id + 1);
    let dir = loop {
        let dir = history(base).join(format!("{id:04}-{}", slug(&set.tool)));
        match std::fs::create_dir(&dir) {
            Ok(()) => break dir,
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists && id < u32::MAX => id += 1,
            Err(e) => return Err(vec![Issue::error(super::HISTORY, e.to_string())]),
        }
    };
    let fail = |e: std::io::Error| {
        let _ = std::fs::remove_dir_all(&dir);
        vec![Issue::error(super::HISTORY, format!("the change could not be written: {e}"))]
    };
    let mut files = Vec::new();
    for (e, before) in set.edits.iter().zip(&befores) {
        if e.after == *before {
            continue;
        }
        if let Some(text) = before {
            write_whole(&path_in(&dir.join("before"), &e.path), text).map_err(fail)?;
        }
        if let Some(text) = &e.after {
            write_whole(&path_in(&dir.join("after"), &e.path), text).map_err(fail)?;
        }
        files.push(FileChange { path: e.path.clone(), before: before.as_deref().map(hash), after: e.after.as_deref().map(hash) });
    }
    let by_agent = matches!(set.author, Author::Agent(_));
    let entry = Entry {
        id,
        time: now(),
        author: set.author.name(),
        by_agent,
        tool: set.tool.clone(),
        summary: set.summary.trim().chars().take(200).collect(),
        files,
        status: if by_agent && undoes.is_none() { Status::Pending } else { Status::Kept },
        risky: by_agent && undoes.is_none() && !warnings.is_empty(),
        warnings: warnings.iter().map(|w| w.to_string()).collect(),
        undoes,
        undone_by: None,
    };
    write_entry(&dir, &entry).map_err(fail)?;
    // the files, each whole; one that cannot be written puts back those written before it
    let mut written: Vec<(&Edit, &Option<String>)> = Vec::new();
    for (e, before) in set.edits.iter().zip(&befores) {
        if e.after == *before {
            continue;
        }
        if let Err(err) = write_or_remove(base, &e.path, e.after.as_deref()) {
            for (done, was) in written {
                let _ = write_or_remove(base, &done.path, was.as_deref());
            }
            return Err(fail(err));
        }
        written.push((e, before));
    }
    prune(base);
    Ok(Applied { entry, warnings })
}

/// Removes the oldest entries beyond [`KEEP`].
fn prune(base: &Path) {
    let dirs = entry_dirs(base);
    if dirs.len() > KEEP {
        for (_, d) in &dirs[..dirs.len() - KEEP] {
            let _ = std::fs::remove_dir_all(d);
        }
    }
}

/// A document of a file, as JSON (TOML for the settings).
fn as_value(rel: &str, text: &str) -> Option<Value> {
    if rel == super::SETTINGS { toml::from_str::<Value>(text).ok() } else { serde_json::from_str(text).ok() }
}

/// A document written back as its file's text.
fn as_text(rel: &str, v: &Value) -> Option<String> {
    if rel == super::SETTINGS {
        // (through the settings themselves: the file reads as the app writes it)
        let s: crate::settings::Settings = serde_json::from_value(v.clone()).ok()?;
        toml::to_string_pretty(&s).ok()
    } else {
        serde_json::to_string_pretty(v).ok().map(|t| t + "\n")
    }
}

/// The entry an undo with no id undoes: the newest that is neither undone nor an undo itself.
pub fn last_undoable(base: &Path) -> Option<Entry> {
    list(base).into_iter().find(|e| e.status != Status::Undone && e.undoes.is_none())
}

/// Puts the files of an entry (by default the newest one not undone) back as they were, as a new entry.
pub fn undo(base: &Path, id: Option<u32>, author: Author) -> Result<Applied, Vec<Issue>> {
    let target = match id {
        Some(id) => get(base, id).map(|(_, e)| e).ok_or_else(|| vec![Issue::error("", format!("there is no entry {id} in the journal"))])?,
        None => last_undoable(base).ok_or_else(|| vec![Issue::error("", "there is no change to undo")])?,
    };
    if target.status == Status::Undone {
        return Err(vec![Issue::error("", format!("entry {} is already undone (by entry {})", target.id, target.undone_by.map_or("?".into(), |i| i.to_string())))]);
    }
    let (dir, _) = get(base, target.id).ok_or_else(|| vec![Issue::error("", "the entry's folder is gone")])?;
    let mut edits = Vec::new();
    let mut conflicts = Vec::new();
    for f in &target.files {
        let before = match f.before {
            Some(_) => match std::fs::read_to_string(path_in(&dir.join("before"), &f.path)) {
                Ok(t) => Some(t),
                Err(e) => return Err(vec![Issue::error(&f.path, format!("the journal lost this file's earlier text: {e}"))]),
            },
            None => None,
        };
        let current = super::read_text(base, &f.path);
        if current.as_deref().map(hash) == f.after {
            edits.push(Edit { path: f.path.clone(), after: before });
            continue;
        }
        // changed since: undone place by place, when the file is a document and it was one before and after
        let after_doc = std::fs::read_to_string(path_in(&dir.join("after"), &f.path)).ok().filter(|t| Some(hash(t)) == f.after);
        let merged = match (before.as_deref(), after_doc.as_deref(), current.as_deref()) {
            (Some(b), Some(a), Some(c)) => match (as_value(&f.path, b), as_value(&f.path, a), as_value(&f.path, c)) {
                (Some(b), Some(a), Some(c)) => match super::patch::revert(&b, &a, &c) {
                    Ok(v) => as_text(&f.path, &v).ok_or_else(|| vec![format!("{}: cannot be written back", f.path)]),
                    Err(places) => Err(places.into_iter().map(|p| format!("{}: {p}", f.path)).collect()),
                },
                _ => Err(vec![format!("{}: changed since, and not readable as a document", f.path)]),
            },
            _ => Err(vec![format!("{}: changed since", f.path)]),
        };
        match merged {
            Ok(text) => edits.push(Edit { path: f.path.clone(), after: Some(text) }),
            Err(c) => conflicts.extend(c),
        }
    }
    if !conflicts.is_empty() {
        return Err(vec![Issue::error(
            "",
            format!("entry {} cannot be undone: these places changed since, by a later change or by hand: {}. Undo the later changes first.", target.id, conflicts.join(", ")),
        )]);
    }
    let set = ChangeSet { tool: "undo".into(), summary: format!("Undo: {}", target.summary), author, edits };
    let applied = write_change(base, set, Vec::new(), Some(target.id))?;
    if let Some((dir, mut t)) = get(base, target.id) {
        t.status = Status::Undone;
        t.undone_by = Some(applied.entry.id);
        let _ = write_entry(&dir, &t);
    }
    Ok(applied)
}

#[cfg(test)]
mod tests {
    use super::super::test_dir::TempDir;
    use super::*;

    fn change(path: &str, after: Option<&str>) -> ChangeSet {
        ChangeSet { tool: "test_tool".into(), summary: "a test".into(), author: Author::Agent("tester".into()), edits: vec![Edit { path: path.into(), after: after.map(str::to_string) }] }
    }

    #[test]
    fn a_change_is_journaled_and_undone() {
        let dir = TempDir::new("changes");
        let base = &dir.0;
        let layout = r#"{ "hidden": ["about"] }"#;
        let applied = apply(base, change(super::super::LAYOUT, Some(layout))).unwrap();
        assert_eq!(applied.entry.id, 1);
        assert_eq!(applied.entry.status, Status::Pending, "an agent's change waits for the person");
        assert_eq!(super::super::read_text(base, super::super::LAYOUT).as_deref(), Some(layout));
        assert!(apply(base, change(super::super::LAYOUT, Some(layout))).is_err(), "nothing would change");
        let undone = undo(base, None, Author::Person).unwrap();
        assert_eq!(undone.entry.undoes, Some(1));
        assert_eq!(undone.entry.status, Status::Kept);
        assert_eq!(super::super::read_text(base, super::super::LAYOUT), None, "the file did not exist before");
        let entries = list(base);
        assert_eq!(entries.iter().map(|e| (e.id, e.status)).collect::<Vec<_>>(), [(2, Status::Kept), (1, Status::Undone)]);
        assert!(undo(base, Some(1), Author::Person).is_err(), "undone once");
        // an undo is undone like any change: the layout comes back
        undo(base, Some(2), Author::Person).unwrap();
        assert_eq!(super::super::read_text(base, super::super::LAYOUT).as_deref(), Some(layout));
    }

    #[test]
    fn a_change_with_an_error_is_refused_and_writes_nothing() {
        let dir = TempDir::new("refused");
        let base = &dir.0;
        let err = apply(base, change(super::super::LAYOUT, Some(r#"{ "hidden": ["appearance"] }"#))).unwrap_err();
        assert!(err.iter().any(|i| i.error), "{err:?}");
        assert!(list(base).is_empty());
        assert_eq!(super::super::read_text(base, super::super::LAYOUT), None);
        let err = apply(base, change("custom/../../outside.txt", Some("x"))).unwrap_err();
        assert!(err[0].message.contains("only the user layer"), "{err:?}");
        let err = apply(base, change("custom/plugins/.drafts/x/index.html", Some("x"))).unwrap_err();
        assert!(err[0].message.contains("only the user layer"), "a draft is never written by a change: {err:?}");
    }

    #[test]
    fn undoing_keeps_what_the_person_changed_since_elsewhere() {
        let dir = TempDir::new("settings-undo");
        let base = &dir.0;
        let s = crate::settings::Settings::default();
        std::fs::write(base.join("settings.toml"), toml::to_string_pretty(&s).unwrap()).unwrap();
        let dark = toml::to_string_pretty(&crate::settings::Settings { theme: Some(crate::settings::ThemePref::Dark), ..s.clone() }).unwrap();
        apply(base, change(super::super::SETTINGS, Some(&dark))).unwrap();
        // the person changes the text size afterwards, in the app
        let mine = toml::to_string_pretty(&crate::settings::Settings { theme: Some(crate::settings::ThemePref::Dark), font_scale: Some(112), ..s.clone() }).unwrap();
        std::fs::write(base.join("settings.toml"), &mine).unwrap();
        undo(base, Some(1), Author::Person).unwrap();
        let now: crate::settings::Settings = toml::from_str(&std::fs::read_to_string(base.join("settings.toml")).unwrap()).unwrap();
        assert_eq!((now.theme, now.font_scale), (None, Some(112)), "the theme goes back, the text size stays");
        // a place changed both by the change and since is a conflict
        let dark_scaled = toml::to_string_pretty(&crate::settings::Settings { theme: Some(crate::settings::ThemePref::Dark), font_scale: Some(112), ..s.clone() }).unwrap();
        apply(base, change(super::super::SETTINGS, Some(&dark_scaled))).unwrap();
        let theirs = toml::to_string_pretty(&crate::settings::Settings { theme: Some(crate::settings::ThemePref::Light), font_scale: Some(112), ..s }).unwrap();
        std::fs::write(base.join("settings.toml"), theirs).unwrap();
        let err = undo(base, None, Author::Person).unwrap_err();
        assert!(err[0].message.contains("settings.toml: theme"), "{err:?}");
    }

    #[test]
    fn the_journal_keeps_its_last_entries() {
        let dir = TempDir::new("prune");
        let base = &dir.0;
        for i in 0..(KEEP + 3) {
            apply(base, change(super::super::KEYBINDINGS, Some(&format!("{{ \"bindings\": [], \"$schema\": \"{i}\" }}")))).unwrap();
        }
        let entries = list(base);
        assert_eq!(entries.len(), KEEP);
        assert_eq!(entries.last().unwrap().id, 4);
    }
}
