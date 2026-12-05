//! The artifacts on the disk: one folder each, in the app's local data folder (`%LOCALAPPDATA%\bodyshell-gpui-ce\
//! artifacts` on Windows, `~/.local/share/bodyshell-gpui-ce/artifacts` on Linux; `BODYSHELL_ARTIFACTS_DIR` points it
//! elsewhere). The folder is local rather than roaming: images make it heavy.
//!
//! ```text
//! artifacts/
//!   plan-de-lancement-7f3a/
//!     artifact.toml   title, kind, language, who made it, its versions (author, time, file)
//!     v001.html
//!     v002.html
//!     assets/         the attachments, shared by the versions
//!       logo.svg
//!   .corbeille/       what was deleted from the app, to take back by hand
//! ```
//!
//! It also makes the one-file export: the page with its attachments and the app's scripts set inside it.

use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use super::{Artifact, Attachment, Kind, Meta, Version, YOU, kinds, now};
use crate::i18n::tr_with;

const META: &str = "artifact.toml";
const ASSETS: &str = "assets";
const TRASH: &str = ".corbeille";

/// The largest file an artifact takes as an attachment.
pub const MAX_ATTACHMENT: u64 = 25 * 1024 * 1024;

pub struct Store {
    root: PathBuf,
}

/// A new artifact for [`Store::write_new`]: its folder's name (one is made from the title when `None`), its
/// description without its versions, each version (author, time, text), and its attachments.
pub struct New<'a> {
    pub id: Option<&'a str>,
    pub meta: Meta,
    pub versions: Vec<(String, u64, String)>,
    pub assets: &'a [(&'a str, &'a [u8])],
}

impl Store {
    /// The folder the app keeps its artifacts in.
    pub fn default_root() -> Option<PathBuf> {
        match std::env::var_os("BODYSHELL_ARTIFACTS_DIR") {
            Some(dir) if !dir.is_empty() => Some(PathBuf::from(dir)),
            _ => dirs::data_local_dir().map(|d| d.join(crate::settings::APP_DIR).join("artifacts")),
        }
    }

    pub fn new(root: PathBuf) -> Self {
        Self { root }
    }

    pub fn root(&self) -> &Path {
        &self.root
    }

    /// Whether there is no artifact folder yet (the first launch).
    pub fn is_empty(&self) -> bool {
        match fs::read_dir(&self.root) {
            Ok(entries) => !entries.flatten().any(|e| e.path().join(META).is_file()),
            Err(_) => true,
        }
    }

    /// Every artifact, the most recently changed first. A folder that does not read is left out (and said in the log).
    pub fn load_all(&self) -> Vec<Artifact> {
        let Ok(entries) = fs::read_dir(&self.root) else { return Vec::new() };
        let mut all: Vec<Artifact> = entries
            .flatten()
            .filter(|e| e.path().is_dir() && !e.file_name().to_string_lossy().starts_with('.'))
            .filter_map(|e| match self.load(&e.path()) {
                Ok(a) => Some(a),
                Err(err) => {
                    log::warn!("artifact folder {} left out: {err}", e.path().display());
                    None
                }
            })
            .collect();
        all.sort_by(|a, b| b.updated().cmp(&a.updated()).then_with(|| a.meta.title.cmp(&b.meta.title)));
        all
    }

    /// The artifact in a folder.
    pub fn load(&self, dir: &Path) -> io::Result<Artifact> {
        let meta: Meta = toml::from_str(&fs::read_to_string(dir.join(META))?).map_err(io::Error::other)?;
        let texts = meta
            .versions
            .iter()
            .map(|v| {
                fs::read_to_string(dir.join(&v.file)).unwrap_or_else(|e| {
                    log::warn!("version {} of {} unreadable: {e}", v.file, dir.display());
                    String::new()
                })
            })
            .collect();
        let id = dir.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
        Ok(Artifact { id, dir: dir.to_path_buf(), meta, texts, assets: read_assets(dir) })
    }

    /// Makes an artifact you start: one version, by you, now.
    pub fn create(&self, title: &str, kind: Kind, lang: &str, text: &str, assets: &[(&str, &[u8])]) -> io::Result<Artifact> {
        let at = now();
        let meta = Meta { title: title.to_string(), kind, lang: lang.to_string(), by: YOU.to_string(), created: at, demo: false, versions: Vec::new() };
        self.write_new(New { id: None, meta, versions: vec![(YOU.to_string(), at, text.to_string())], assets })
    }

    /// Writes a new artifact's folder (replacing one of the same name, for the demonstration's), and loads it.
    pub fn write_new(&self, new: New<'_>) -> io::Result<Artifact> {
        let id = match new.id {
            Some(id) => id.to_string(),
            None => self.fresh_id(&new.meta.title),
        };
        let dir = self.root.join(&id);
        if dir.exists() {
            fs::remove_dir_all(&dir)?;
        }
        fs::create_dir_all(dir.join(ASSETS))?;
        let mut meta = new.meta;
        meta.versions.clear();
        for (i, (author, at, text)) in new.versions.iter().enumerate() {
            let file = version_file(i + 1, &meta.lang);
            fs::write(dir.join(&file), text)?;
            meta.versions.push(Version { author: author.clone(), at: *at, file });
        }
        for (name, bytes) in new.assets {
            fs::write(dir.join(ASSETS).join(clean_name(name)), bytes)?;
        }
        write_meta(&dir, &meta)?;
        self.load(&dir)
    }

    /// Keeps a text as a new version, by `author`, now.
    pub fn add_version(&self, a: &mut Artifact, author: &str, text: &str) -> io::Result<()> {
        let file = version_file(a.meta.versions.len() + 1, &a.meta.lang);
        fs::write(a.dir.join(&file), text)?;
        let mut meta = a.meta.clone();
        meta.versions.push(Version { author: author.to_string(), at: now(), file });
        write_meta(&a.dir, &meta)?;
        a.meta = meta;
        a.texts.push(text.to_string());
        Ok(())
    }

    pub fn rename(&self, a: &mut Artifact, title: &str) -> io::Result<()> {
        let mut meta = a.meta.clone();
        meta.title = title.to_string();
        write_meta(&a.dir, &meta)?;
        a.meta = meta;
        Ok(())
    }

    /// Keeps `bytes` under `assets/`, named after `wanted` (cleaned, and numbered when taken); gives the name kept,
    /// or why not, in words for the person.
    pub fn attach(&self, a: &mut Artifact, wanted: &str, bytes: &[u8]) -> Result<String, String> {
        if bytes.len() as u64 > MAX_ATTACHMENT {
            return Err(too_large(wanted));
        }
        let taken: Vec<String> = a.assets.iter().map(|x| x.name.clone()).collect();
        let name = unique_name(&taken, &clean_name(wanted));
        let assets = a.dir.join(ASSETS);
        fs::create_dir_all(&assets).and_then(|_| fs::write(assets.join(&name), bytes)).map_err(|e| tr_with("“{name}” could not be copied: {e}", &[("name", &name), ("e", &e)]))?;
        a.assets = read_assets(&a.dir);
        Ok(name)
    }

    /// The same, for a file on the disk (refused before it is read when it is too large).
    pub fn attach_file(&self, a: &mut Artifact, path: &Path) -> Result<String, String> {
        let name = path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| "file".into());
        let size = fs::metadata(path).map_err(|e| tr_with("“{name}” cannot be read: {e}", &[("name", &name), ("e", &e)]))?.len();
        if path.is_dir() {
            return Err(tr_with("“{name}” is a folder: only files can be attached.", &[("name", &name)]));
        }
        if size > MAX_ATTACHMENT {
            return Err(too_large(&name));
        }
        let bytes = fs::read(path).map_err(|e| tr_with("“{name}” cannot be read: {e}", &[("name", &name), ("e", &e)]))?;
        self.attach(a, &name, &bytes)
    }

    pub fn remove_attachment(&self, a: &mut Artifact, name: &str) -> io::Result<()> {
        if a.assets.iter().any(|x| x.name == name) {
            fs::remove_file(a.dir.join(ASSETS).join(name))?;
        }
        a.assets = read_assets(&a.dir);
        Ok(())
    }

    /// Renames an attachment; gives its new name (cleaned, numbered when taken).
    pub fn rename_attachment(&self, a: &mut Artifact, old: &str, wanted: &str) -> Result<String, String> {
        if !a.assets.iter().any(|x| x.name == old) {
            return Err(tr_with("“{old}” is no longer attached.", &[("old", &old)]));
        }
        let mut wanted = clean_name(wanted);
        // the extension stays: a page names the file by it, and the preview serves it by it
        if extension(&wanted).is_empty() && !extension(old).is_empty() {
            wanted = format!("{wanted}.{}", extension(old));
        }
        if wanted == old {
            return Ok(wanted);
        }
        let taken: Vec<String> = a.assets.iter().map(|x| x.name.clone()).filter(|n| n != old).collect();
        let name = unique_name(&taken, &wanted);
        let assets = a.dir.join(ASSETS);
        fs::rename(assets.join(old), assets.join(&name)).map_err(|e| tr_with("“{old}” could not be renamed: {e}", &[("old", &old), ("e", &e)]))?;
        a.assets = read_assets(&a.dir);
        Ok(name)
    }

    /// Moves an artifact's folder to `.corbeille` (out of the gallery, still on the disk).
    pub fn trash(&self, a: &Artifact) -> io::Result<()> {
        let trash = self.root.join(TRASH);
        fs::create_dir_all(&trash)?;
        fs::rename(&a.dir, trash.join(format!("{}-{}", a.id, now())))
    }

    /// Writes the demonstration's artifacts: all of them on the first launch; again (over the old ones, yours are
    /// not touched) when the gallery's "Reset" of the examples asks.
    pub fn seed(&self) -> io::Result<()> {
        for old in super::demo::OLD_IDS {
            if let Ok(a) = self.load(&self.root.join(old))
                && a.meta.demo
            {
                self.trash(&a)?;
            }
        }
        let now = now();
        for seed in super::demo::seeds() {
            let created = now.saturating_sub(seed.age_minutes * 60);
            let versions = seed
                .versions
                .iter()
                .enumerate()
                .map(|(i, (author, text))| {
                    // (the versions a few minutes apart, the newest `age_minutes` ago)
                    let back = (seed.versions.len() - 1 - i) as u64 * 7 * 60;
                    (author.to_string(), created.saturating_sub(back), text.clone())
                })
                .collect();
            let meta = Meta { title: seed.title.to_string(), kind: seed.kind, lang: seed.lang.to_string(), by: seed.by.to_string(), created, demo: true, versions: Vec::new() };
            let a = self.write_new(New { id: Some(seed.id), meta, versions, assets: seed.assets })?;
            // the gallery's tile, taken beforehand (the preview takes it again when the page is opened)
            if let Some(thumb) = seed.thumb {
                fs::write(a.dir.join(super::picture::THUMB), thumb)?;
            }
        }
        Ok(())
    }

    /// A folder name for a title that no artifact has: its words, and four hexadecimal digits.
    fn fresh_id(&self, title: &str) -> String {
        let base = slug(title);
        let mut n = now() ^ u64::from(std::process::id()) ^ (std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.subsec_nanos()) as u64);
        loop {
            let id = format!("{base}-{:04x}", n & 0xffff);
            if !self.root.join(&id).exists() {
                return id;
            }
            n = n.wrapping_mul(6_364_136_223_846_793_005).wrapping_add(1_442_695_040_888_963_407) >> 7;
        }
    }
}

fn write_meta(dir: &Path, meta: &Meta) -> io::Result<()> {
    let text = toml::to_string_pretty(meta).map_err(io::Error::other)?;
    // (written beside, then put in place: a crash never leaves half a file)
    let tmp = dir.join(format!("{META}.tmp"));
    fs::write(&tmp, text)?;
    fs::rename(&tmp, dir.join(META))
}

fn read_assets(dir: &Path) -> Vec<Attachment> {
    let Ok(entries) = fs::read_dir(dir.join(ASSETS)) else { return Vec::new() };
    let mut all: Vec<Attachment> = entries
        .flatten()
        .filter_map(|e| {
            let meta = e.metadata().ok()?;
            meta.is_file().then(|| Attachment { name: e.file_name().to_string_lossy().into_owned(), size: meta.len() })
        })
        .collect();
    all.sort_by_key(|a| a.name.to_lowercase());
    all
}

fn too_large(name: &str) -> String {
    tr_with("“{name}” is over {mb} MB, the largest size of an attachment.", &[("name", &name), ("mb", &(MAX_ATTACHMENT / (1024 * 1024)))])
}

/// A version's file name: `v003.html`. Pure.
pub fn version_file(n: usize, lang: &str) -> String {
    let ext = match lang {
        "html" => "html",
        "markdown" => "md",
        "rust" => "rs",
        "javascript" => "js",
        "css" => "css",
        _ => "txt",
    };
    format!("v{n:03}.{ext}")
}

/// A title's words, for a folder name: lower case, accents taken off, dashes between. Pure.
pub fn slug(title: &str) -> String {
    let mut out = String::new();
    for c in title.chars().flat_map(|c| c.to_lowercase()) {
        let c = match c {
            'à' | 'â' | 'ä' | 'á' | 'ã' => 'a',
            'é' | 'è' | 'ê' | 'ë' => 'e',
            'î' | 'ï' | 'í' => 'i',
            'ô' | 'ö' | 'ó' | 'õ' => 'o',
            'ù' | 'û' | 'ü' | 'ú' => 'u',
            'ç' => 'c',
            'ÿ' => 'y',
            'œ' => 'o',
            'æ' => 'a',
            c => c,
        };
        if c.is_ascii_alphanumeric() {
            out.push(c);
        } else if !out.ends_with('-') && !out.is_empty() {
            out.push('-');
        }
    }
    let out: String = out.trim_end_matches('-').chars().take(40).collect();
    let out = out.trim_end_matches('-').to_string();
    if out.is_empty() { "artifact".to_string() } else { out }
}

/// A file's name as an attachment keeps it: only its last part, letters, digits, `-`, `_` and `.`, other signs
/// turned to dashes, the extension in lower case. Pure.
pub fn clean_name(name: &str) -> String {
    let last = name.rsplit(['/', '\\']).next().unwrap_or(name);
    let mut out = String::new();
    for c in last.chars() {
        if c.is_alphanumeric() || c == '_' || c == '.' || c == '-' {
            out.push(c);
        } else if !out.ends_with('-') {
            out.push('-');
        }
    }
    let out = out.replace("-.", ".");
    let out = out.trim_matches(|c| c == '-' || c == '.').to_string();
    let out: String = out.chars().take(80).collect();
    if out.is_empty() {
        return "file".to_string();
    }
    match out.rsplit_once('.') {
        Some((stem, ext)) if !stem.is_empty() => format!("{stem}.{}", ext.to_lowercase()),
        _ => out,
    }
}

/// `name`, or `name-2`, `name-3`… before its extension, whichever is not in `taken`. Pure.
pub fn unique_name(taken: &[String], name: &str) -> String {
    if !taken.iter().any(|t| t.eq_ignore_ascii_case(name)) {
        return name.to_string();
    }
    let (stem, ext) = match name.rsplit_once('.') {
        Some((stem, ext)) if !stem.is_empty() => (stem, format!(".{ext}")),
        _ => (name, String::new()),
    };
    (2..).map(|n| format!("{stem}-{n}{ext}")).find(|c| !taken.iter().any(|t| t.eq_ignore_ascii_case(c))).unwrap_or_default()
}

fn extension(name: &str) -> &str {
    match name.rsplit_once('.') {
        Some((stem, ext)) if !stem.is_empty() => ext,
        _ => "",
    }
}

/// A file's media type, by its extension. Pure.
pub fn mime_for(name: &str) -> &'static str {
    match extension(name).to_ascii_lowercase().as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "avif" => "image/avif",
        "bmp" => "image/bmp",
        "ico" => "image/x-icon",
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "mov" => "video/quicktime",
        "mp3" => "audio/mpeg",
        "wav" => "audio/wav",
        "ogg" => "audio/ogg",
        "m4a" => "audio/mp4",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "css" => "text/css; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "json" => "application/json",
        "csv" => "text/csv; charset=utf-8",
        "txt" | "md" => "text/plain; charset=utf-8",
        "html" | "htm" => "text/html; charset=utf-8",
        "pdf" => "application/pdf",
        _ => "application/octet-stream",
    }
}

/// What the editor inserts for an attachment: an image, a video or a sound for HTML that shows them, a link for the
/// rest; in Markdown, an image or a link. Pure.
pub fn snippet_for(name: &str, lang: &str) -> String {
    let mime = mime_for(name);
    let stem = match name.rsplit_once('.') {
        Some((stem, _)) if !stem.is_empty() => stem,
        _ => name,
    };
    let alt = stem.replace(['-', '_'], " ");
    if lang == "markdown" {
        return if mime.starts_with("image/") { format!("![{alt}](assets/{name})") } else { format!("[{name}](assets/{name})") };
    }
    if mime.starts_with("image/") {
        format!("<img src=\"assets/{name}\" alt=\"{alt}\">")
    } else if mime.starts_with("video/") {
        format!("<video src=\"assets/{name}\" controls></video>")
    } else if mime.starts_with("audio/") {
        format!("<audio src=\"assets/{name}\" controls></audio>")
    } else {
        format!("<a href=\"assets/{name}\">{name}</a>")
    }
}

/// Whether any of `texts` names the attachment. Pure.
pub fn uses_attachment(texts: &[String], name: &str) -> bool {
    let needle = format!("assets/{name}");
    texts.iter().any(|t| t.contains(&needle))
}

/// The artifact's page as one file that stands alone: its attachments as `data:` addresses, the app's scripts set
/// inside it. For "Download" and "Open in the browser".
pub fn export_html(html: &str, a: &Artifact) -> String {
    inline(
        html,
        |name| {
            // (only an attachment the artifact has: a name never reaches past its folder)
            a.assets.iter().any(|x| x.name == name).then(|| fs::read(a.dir.join(ASSETS).join(name)).ok()).flatten().map(|bytes| (mime_for(name), bytes))
        },
        kinds::runtime,
    )
}

/// Sets inside `html` what it loads by a relative address: `runtime/<name>` scripts (from `runtime`) and
/// `assets/<name>` files (from `asset`, as `data:` addresses), wherever an attribute or a CSS `url()` names them.
/// What neither knows stays as it was. Pure, given its two lookups.
pub fn inline(html: &str, asset: impl Fn(&str) -> Option<(&'static str, Vec<u8>)>, runtime: impl Fn(&str) -> Option<&'static str>) -> String {
    let html = inline_scripts(html, runtime);
    let mut out = String::with_capacity(html.len());
    let mut rest = html.as_str();
    while let Some(at) = rest.find("assets/") {
        let (before, from) = rest.split_at(at);
        // a relative address starts right after a quote, a parenthesis, an equals sign, or `./`
        let lead = before.trim_end_matches("./");
        let opener = lead.chars().last();
        let starts_address = matches!(opener, Some('"' | '\'' | '(' | '='));
        if !starts_address {
            out.push_str(before);
            out.push_str("assets/");
            rest = &from["assets/".len()..];
            continue;
        }
        let end = from.find(|c: char| matches!(c, '"' | '\'' | ')' | '>' | '?' | '#') || c.is_whitespace()).unwrap_or(from.len());
        let name = super::preview::percent_decode(&from["assets/".len()..end]);
        match asset(&name) {
            Some((mime, bytes)) => {
                out.push_str(lead);
                out.push_str(&format!("data:{mime};base64,{}", base64(&bytes)));
                // (a query or a fragment after the name means nothing to a data: address)
                let tail = &from[end..];
                let skip = if tail.starts_with(['?', '#']) { tail.find(|c: char| matches!(c, '"' | '\'' | ')' | '>') || c.is_whitespace()).unwrap_or(tail.len()) } else { 0 };
                rest = &tail[skip..];
            }
            None => {
                out.push_str(before);
                out.push_str(&from[..end]);
                rest = &from[end..];
            }
        }
    }
    out.push_str(rest);
    out
}

/// Replaces each `<script src="runtime/x.js"></script>` with the script itself.
fn inline_scripts(html: &str, runtime: impl Fn(&str) -> Option<&'static str>) -> String {
    let mut out = String::with_capacity(html.len());
    let mut rest = html;
    loop {
        let lower = rest.to_ascii_lowercase();
        let Some(start) = lower.find("<script") else { break };
        let Some(tag_end) = lower[start..].find('>').map(|i| start + i + 1) else { break };
        let tag = &rest[start..tag_end];
        let close = lower[tag_end..].find("</script>").map(|i| tag_end + i);
        let src = attribute(tag, "src");
        match (src.as_deref().and_then(|s| s.strip_prefix("runtime/").or_else(|| s.strip_prefix("./runtime/"))).and_then(&runtime), close) {
            (Some(code), Some(close)) if rest[tag_end..close].trim().is_empty() => {
                out.push_str(&rest[..start]);
                out.push_str("<script>\n");
                out.push_str(&code.replace("</script", "<\\/script"));
                out.push_str("\n</script>");
                rest = &rest[close + "</script>".len()..];
            }
            _ => {
                out.push_str(&rest[..tag_end]);
                rest = &rest[tag_end..];
            }
        }
    }
    out.push_str(rest);
    out
}

/// An attribute's value in a tag (`src="x"`, `src='x'` or `src=x`). Pure.
fn attribute(tag: &str, name: &str) -> Option<String> {
    let lower = tag.to_ascii_lowercase();
    let mut from = 0;
    while let Some(i) = lower[from..].find(name).map(|i| from + i) {
        let before_ok = lower[..i].ends_with(|c: char| c.is_whitespace());
        let after = lower[i + name.len()..].trim_start();
        if before_ok && after.starts_with('=') {
            let value = tag[tag.len() - after.len() + 1..].trim_start();
            return Some(match value.chars().next() {
                Some(q @ ('"' | '\'')) => value[1..].split(q).next().unwrap_or("").to_string(),
                _ => value.split(|c: char| c.is_whitespace() || c == '>').next().unwrap_or("").to_string(),
            });
        }
        from = i + name.len();
    }
    None
}

/// Standard base64, with padding. Pure.
pub fn base64(bytes: &[u8]) -> String {
    const ABC: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = (u32::from(chunk[0]) << 16) | (u32::from(*chunk.get(1).unwrap_or(&0)) << 8) | u32::from(*chunk.get(2).unwrap_or(&0));
        out.push(ABC[(n >> 18) as usize & 63] as char);
        out.push(ABC[(n >> 12) as usize & 63] as char);
        out.push(if chunk.len() > 1 { ABC[(n >> 6) as usize & 63] as char } else { '=' });
        out.push(if chunk.len() > 2 { ABC[n as usize & 63] as char } else { '=' });
    }
    out
}

#[cfg(test)]
mod tests {
    use std::path::PathBuf;

    use super::{Kind, Store, base64, clean_name, inline, slug, snippet_for, unique_name, uses_attachment, version_file};

    /// A store in a folder of its own under the system's temporary folder.
    fn store(name: &str) -> Store {
        let root: PathBuf = std::env::temp_dir().join(format!("bodyshell-store-test-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        std::fs::create_dir_all(&root).unwrap();
        Store::new(root)
    }

    #[test]
    fn keeps_versions_and_attachments() {
        let s = store("versions");
        assert!(s.is_empty());
        let mut a = s.create("Launch plan", Kind::Document, "html", "<p>one</p>", &[("logo.svg", b"<svg/>")]).unwrap();
        assert!(a.id.starts_with("launch-plan-"));
        assert!(!s.is_empty());
        s.add_version(&mut a, "Claude", "<p>two</p>").unwrap();
        let name = s.attach(&mut a, "My photo.PNG", &[1, 2, 3]).unwrap();
        assert_eq!(name, "My-photo.png");
        assert_eq!(s.attach(&mut a, "My photo.PNG", &[4]).unwrap(), "My-photo-2.png");
        let again = s.load(&a.dir).unwrap();
        assert_eq!(again.texts, vec!["<p>one</p>".to_string(), "<p>two</p>".to_string()]);
        assert_eq!(again.meta.versions[1].author, "Claude");
        assert_eq!(again.meta.versions[1].file, "v002.html");
        assert_eq!(again.assets.iter().map(|x| x.name.as_str()).collect::<Vec<_>>(), vec!["logo.svg", "My-photo-2.png", "My-photo.png"]);
        let renamed = s.rename_attachment(&mut a, "My-photo-2.png", "lake view").unwrap();
        assert_eq!(renamed, "lake-view.png");
        s.remove_attachment(&mut a, "My-photo.png").unwrap();
        assert_eq!(a.assets.len(), 2);
        s.rename(&mut a, "Launch").unwrap();
        assert_eq!(s.load_all()[0].meta.title, "Launch");
        s.trash(&a).unwrap();
        assert!(s.load_all().is_empty());
    }

    #[test]
    fn refuses_what_is_too_large() {
        let s = store("large");
        let mut a = s.create("x", Kind::Document, "html", "", &[]).unwrap();
        let big = vec![0u8; (super::MAX_ATTACHMENT + 1) as usize];
        assert!(s.attach(&mut a, "huge.bin", &big).is_err());
        assert!(a.assets.is_empty());
    }

    #[test]
    fn seeds_the_demonstration() {
        let s = store("seed");
        s.seed().unwrap();
        let all = s.load_all();
        assert!(all.len() >= 7);
        assert!(all.iter().all(|a| a.meta.demo && !a.texts.is_empty()));
        assert!(all.iter().filter(|a| a.is_html()).all(|a| a.dir.join(crate::artifacts::picture::THUMB).is_file()), "each page comes with its tile");
        // written again, it replaces itself
        s.seed().unwrap();
        assert_eq!(s.load_all().len(), all.len());
        // an example of the first versions (its folder named in French) goes to the trash
        let old = s.root.join(crate::artifacts::demo::OLD_IDS[1]);
        std::fs::rename(&all[0].dir, &old).unwrap();
        s.seed().unwrap();
        assert_eq!(s.load_all().len(), all.len());
        assert!(!old.exists());
    }

    #[test]
    fn names_things() {
        assert_eq!(slug("Launch plan: café & crème 2026!"), "launch-plan-cafe-creme-2026");
        assert_eq!(slug("…"), "artifact");
        assert_eq!(clean_name("C:\\Users\\x\\Screen shot (2) é.PNG"), "Screen-shot-2-é.png");
        assert_eq!(clean_name("../../etc/passwd"), "passwd");
        assert_eq!(clean_name("..."), "file");
        assert_eq!(unique_name(&["a.png".into(), "a-2.png".into()], "A.png"), "A-3.png", "taken whatever the case, the name keeps its own");
        assert_eq!(version_file(3, "markdown"), "v003.md");
        assert_eq!(snippet_for("lake-view.png", "html"), "<img src=\"assets/lake-view.png\" alt=\"lake view\">");
        assert_eq!(snippet_for("plan.pdf", "html"), "<a href=\"assets/plan.pdf\">plan.pdf</a>");
        assert_eq!(snippet_for("x.png", "markdown"), "![x](assets/x.png)");
        assert!(uses_attachment(&["<img src=\"assets/x.png\">".into()], "x.png"));
    }

    #[test]
    fn encodes_base64() {
        assert_eq!(base64(b""), "");
        assert_eq!(base64(b"f"), "Zg==");
        assert_eq!(base64(b"fo"), "Zm8=");
        assert_eq!(base64(b"foobar"), "Zm9vYmFy");
    }

    #[test]
    fn exports_one_file() {
        let html = "<img src=\"assets/logo.svg\"><div style=\"background:url('./assets/fond.png')\"></div><a href=\"assets/absent.pdf\">x</a> assets/texte\n<script src=\"runtime/slides.js\"></script><script src=\"runtime/autre.js\"></script>";
        let out = inline(
            html,
            |name| match name {
                "logo.svg" => Some(("image/svg+xml", b"<svg/>".to_vec())),
                "fond.png" => Some(("image/png", vec![1])),
                _ => None,
            },
            |name| (name == "slides.js").then_some("go()"),
        );
        assert!(out.contains("<img src=\"data:image/svg+xml;base64,PHN2Zy8+\">"), "{out}");
        assert!(out.contains("url('data:image/png;base64,AQ==')"), "{out}");
        assert!(out.contains("href=\"assets/absent.pdf\""), "{out}");
        assert!(out.contains(" assets/texte"), "{out}");
        assert!(out.contains("<script>\ngo()\n</script>"), "{out}");
        assert!(out.contains("<script src=\"runtime/autre.js\"></script>"), "{out}");
    }
}
