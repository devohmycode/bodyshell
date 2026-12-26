//! Artifacts: the documents, pages and code an agent writes, which you read, edit and keep, as in Claude's desktop
//! app. Each one is a folder on the disk (see [`store`]) with its versions and its attachments, so an HTML page can
//! show an image by `<img src="assets/photo.png">`.
//!
//! - [`kinds`]: the six kinds of the gallery (and Markdown and code), and the page each starts from;
//! - [`store`]: the folders on the disk, the attachments, the one-file export;
//! - [`preview`]: the system's web view that shows an HTML artifact, and its private protocol;
//! - `web_keys`: the app's shortcuts pressed in a page, this one or a plugin's;
//! - [`source`]: the changes made in the page (a sheet, a whiteboard, a document typed in) that go back to its code;
//! - [`picture`]: the pictures of the pages (the gallery's tiles, the preview frozen under a menu);
//! - [`state`]: what the Artifacts page shows and changes;
//! - [`demo`]: the artifacts written on the first launch, so the gallery is not empty.

pub mod demo;
pub mod kinds;
pub mod picture;
pub mod preview;
pub mod source;
pub mod state;
pub mod store;
#[cfg(any(windows, target_os = "macos"))]
pub mod web_keys;

use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use crate::i18n::{tr, tr_key, tr_with};

pub use kinds::Kind;

/// The author of what you write yourself (an agent's name otherwise: "Claude", "Codex"), as kept on the disk;
/// [`author_name`] says it in the interface's language.
pub const YOU: &str = tr_key("You");

/// Whether an author is you (`"Vous"` is how the first versions of the app wrote it).
pub fn is_you(author: &str) -> bool {
    author == YOU || author == "Vous"
}

/// An author as the interface names it: you in its language, an agent by its name.
pub fn author_name(author: &str) -> &str {
    if is_you(author) { tr(YOU) } else { author }
}

/// One version: who wrote it, when (seconds since 1970, UTC), and its file in the artifact's folder.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Version {
    pub author: String,
    pub at: u64,
    pub file: String,
}

/// What `artifact.toml` holds.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Meta {
    pub title: String,
    pub kind: Kind,
    /// `html`, `markdown`, or the language of a piece of code (`rust`), for the editor's colours.
    pub lang: String,
    /// Who made it: you, or an agent.
    pub by: String,
    pub created: u64,
    /// Written by the app as an example (the gallery's "Reset" of the examples writes these again).
    #[serde(default)]
    pub demo: bool,
    #[serde(default)]
    pub versions: Vec<Version>,
}

/// A file kept with an artifact, under its `assets/` folder, shared by all its versions.
#[derive(Clone, Debug, PartialEq)]
pub struct Attachment {
    pub name: String,
    pub size: u64,
}

/// An artifact as loaded from its folder: its description, the text of each version (oldest first), its files.
#[derive(Clone, Debug)]
pub struct Artifact {
    /// Its folder's name.
    pub id: String,
    pub dir: PathBuf,
    pub meta: Meta,
    pub texts: Vec<String>,
    pub assets: Vec<Attachment>,
}

impl Artifact {
    pub fn is_html(&self) -> bool {
        self.meta.lang == "html"
    }

    /// When it last changed: its newest version's time.
    pub fn updated(&self) -> u64 {
        self.meta.versions.last().map_or(self.meta.created, |v| v.at)
    }

    /// Who wrote the newest version.
    pub fn last_author(&self) -> &str {
        self.meta.versions.last().map_or(self.meta.by.as_str(), |v| v.author.as_str())
    }

    pub fn by_you(&self) -> bool {
        is_you(&self.meta.by)
    }

    /// The text of a version (the newest when `version` is past the end).
    pub fn text(&self, version: usize) -> &str {
        self.texts.get(version).or(self.texts.last()).map_or("", |t| t.as_str())
    }

    /// The language's name, for the header.
    pub fn lang_name(&self) -> &'static str {
        match self.meta.lang.as_str() {
            "html" => "HTML",
            "markdown" => "Markdown",
            "rust" => "Rust",
            "javascript" => "JavaScript",
            "css" => "CSS",
            _ => tr("Text"),
        }
    }
}

/// The time now, in seconds since 1970 (UTC).
pub fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs())
}

/// When something happened, as the gallery says it: "just now", "5 min ago", "3 h ago", "yesterday", "4 d ago",
/// then the date, in the interface's language.
pub fn when(at: u64, now: u64) -> String {
    let ago = now.saturating_sub(at);
    match ago {
        0..60 => tr("just now").to_string(),
        60..3_600 => tr_with("{n} min ago", &[("n", &(ago / 60))]),
        3_600..86_400 => tr_with("{n} h ago", &[("n", &(ago / 3_600))]),
        86_400..172_800 => tr("yesterday").to_string(),
        172_800..604_800 => tr_with("{n} d ago", &[("n", &(ago / 86_400))]),
        _ => {
            let (y, m, d) = civil_date(at / 86_400);
            const MONTHS: [&str; 12] = [
                tr_key("Jan"),
                tr_key("Feb"),
                tr_key("Mar"),
                tr_key("Apr"),
                tr_key("May"),
                tr_key("Jun"),
                tr_key("Jul"),
                tr_key("Aug"),
                tr_key("Sep"),
                tr_key("Oct"),
                tr_key("Nov"),
                tr_key("Dec"),
            ];
            format!("{d} {} {y}", tr(MONTHS[(m - 1) as usize]))
        }
    }
}

/// The date of a day counted from 1970-01-01 (Howard Hinnant's `civil_from_days`). Pure.
fn civil_date(days: u64) -> (i64, u32, u32) {
    let z = days as i64 + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    let y = yoe + era * 400 + i64::from(m <= 2);
    (y, m, d)
}

#[cfg(test)]
mod tests {
    use super::{civil_date, when};

    #[test]
    fn says_when() {
        let now = 1_764_670_000;
        assert_eq!(when(now - 10, now), "just now");
        assert_eq!(when(now - 300, now), "5 min ago");
        assert_eq!(when(now - 3 * 3_600, now), "3 h ago");
        assert_eq!(when(now - 30 * 3_600, now), "yesterday");
        assert_eq!(when(now - 4 * 86_400, now), "4 d ago");
        // 2025-12-02 is day 20424
        assert_eq!(when(20_424 * 86_400, now + 400 * 86_400), "2 Dec 2025");
    }

    #[test]
    fn counts_days() {
        assert_eq!(civil_date(0), (1970, 1, 1));
        assert_eq!(civil_date(20_424), (2025, 12, 2));
        assert_eq!(civil_date(11_016), (2000, 2, 29));
    }
}
