//! What the Artifacts page shows and changes: the gallery's tab, search and filter, the artifact open and its version,
//! the text being edited, the preview, the attachments, and the actions on the disk (keep a version, rename, attach,
//! export, put in the trash). Kept on the shell (`Shell::artifacts`); the page (`pages::artifacts`) draws it.

use std::cell::Cell;
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::rc::Rc;
use std::sync::Arc;
use std::time::{Duration, Instant};

use gpui_kit::component::input::{EditorState, InputEvent, InputState};
use gpui_kit::*;

use super::picture::{self, THUMB};
use super::preview::{HtmlPreview, Request};
use super::source::{self, PageEdit};
use super::store::{self, Store};
use super::{Artifact, Kind, YOU};
use crate::app::Shell;
use crate::i18n::{tr, tr_key, tr_with};

/// How long a notice stays at the page's foot.
const NOTICE_FOR: Duration = Duration::from_secs(6);

/// How the open artifact is shown.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum View {
    /// The page (or the Markdown) as it reads.
    Preview,
    /// Its text, to edit.
    Code,
    /// Both, the code at the left (HTML only).
    Split,
}

/// What a dialog asks before it is done.
#[derive(Clone, PartialEq, Eq, Debug)]
pub enum Confirm {
    /// Put the open artifact in the trash.
    Delete,
    /// Write the demonstration's artifacts again.
    Reset,
    /// Take off an attachment the page still names.
    RemoveAsset(String),
    /// Put an artifact of the gallery in the trash, by its id (its card's menu).
    Trash(String),
}

/// The tabs of the gallery.
pub const TABS: [&str; 3] = [tr_key("All"), tr_key("Yours"), tr_key("By the agents")];

pub struct ArtifactsState {
    pub store: Store,
    /// Every artifact, the most recently changed first.
    pub items: Vec<Artifact>,
    /// The artifact open in the editor, by its id; the gallery when `None`.
    pub open: Option<String>,
    /// The version shown, in the open artifact's list.
    pub version: usize,
    pub version_menu: bool,
    pub view: View,
    /// The text being edited.
    pub doc: Entity<EditorState>,
    /// The request to the agent, in the island.
    pub ask: Entity<InputState>,
    pub search: Entity<InputState>,
    /// The title, while it is renamed.
    pub title_input: Entity<InputState>,
    pub renaming: bool,
    /// An attachment's name, while it is renamed.
    pub asset_input: Entity<InputState>,
    pub renaming_asset: Option<String>,
    pub preview: HtmlPreview,
    /// The gallery's tab (see [`TABS`]).
    pub tab: usize,
    /// The gallery's filter by kind.
    pub filter: Option<Kind>,
    /// The gallery as a list rather than a grid.
    pub list_mode: bool,
    /// The gallery's settings panel.
    pub settings_open: bool,
    /// The editor's attachments panel.
    pub attachments_open: bool,
    /// The code's share of the width, side by side.
    pub split: f32,
    /// Where the side-by-side body lies, measured as it is drawn (for the divider's drag).
    pub split_bounds: Rc<Cell<Bounds<Pixels>>>,
    /// Whether the divider is being dragged (the preview hides meanwhile, or it would take the pointer).
    pub dragging: bool,
    /// A word at the page's foot, and whether it tells of a failure.
    pub notice: Option<(String, bool)>,
    notice_at: Option<Instant>,
    pub confirm: Option<Confirm>,
    /// The edits not kept yet of the artifacts left, by id, so you find them again.
    drafts: HashMap<String, String>,
    /// The gallery's tiles: a picture of each HTML artifact's page (`thumb.png` in its folder), by id.
    pub thumbs: HashMap<String, Arc<RenderImage>>,
    /// The artifacts whose tile is made from the next picture of their page (opened, or a version kept).
    thumb_due: HashSet<String>,
}

impl ArtifactsState {
    pub fn new(window: &mut Window, cx: &mut Context<Shell>) -> (Self, Vec<Subscription>) {
        let root = Store::default_root().unwrap_or_else(|| std::env::temp_dir().join(crate::settings::APP_DIR).join("artifacts"));
        let store = Store::new(root);
        if store.is_empty()
            && let Err(e) = store.seed()
        {
            log::warn!("the demonstration's artifacts were not written in {}: {e}", store.root().display());
        }
        let items = store.load_all();
        let thumbs = items.iter().filter_map(|a| Some((a.id.clone(), load_thumb(&a.dir)?))).collect();
        let doc = cx.new(|cx| EditorState::new(window, cx).language("html").line_number(true));
        let ask = cx.new(|cx| InputState::new(window, cx).placeholder(tr("Ask the agent for a change…")));
        let search = cx.new(|cx| InputState::new(window, cx).placeholder(tr("Search")));
        let title_input = cx.new(|cx| InputState::new(window, cx));
        let asset_input = cx.new(|cx| InputState::new(window, cx));
        let subs = vec![
            cx.subscribe_in(&doc, window, |_: &mut Shell, _, event: &InputEvent, _, cx| {
                // the preview and the "edited" mark follow the text
                if matches!(event, InputEvent::Change) {
                    cx.notify();
                }
            }),
            cx.subscribe_in(&ask, window, |this: &mut Shell, _, event: &InputEvent, window, cx| {
                if matches!(event, InputEvent::PressEnter { .. }) {
                    this.artifacts.ask_agent(window, cx);
                    cx.notify();
                }
            }),
            cx.subscribe_in(&search, window, |_: &mut Shell, _, event: &InputEvent, _, cx| {
                if matches!(event, InputEvent::Change) {
                    cx.notify();
                }
            }),
            cx.subscribe_in(&title_input, window, |this: &mut Shell, _, event: &InputEvent, _, cx| match event {
                InputEvent::PressEnter { .. } => {
                    this.artifacts.commit_rename(cx);
                    cx.notify();
                }
                InputEvent::Blur if this.artifacts.renaming => {
                    this.artifacts.commit_rename(cx);
                    cx.notify();
                }
                _ => {}
            }),
            cx.subscribe_in(&asset_input, window, |this: &mut Shell, _, event: &InputEvent, window, cx| {
                if matches!(event, InputEvent::PressEnter { .. }) {
                    this.artifacts.commit_asset_rename(window, cx);
                    cx.notify();
                }
            }),
        ];
        let state = Self {
            store,
            items,
            open: None,
            version: 0,
            version_menu: false,
            view: View::Preview,
            doc,
            ask,
            search,
            title_input,
            renaming: false,
            asset_input,
            renaming_asset: None,
            preview: HtmlPreview::new(),
            tab: 0,
            filter: None,
            list_mode: false,
            settings_open: false,
            attachments_open: false,
            split: 0.45,
            split_bounds: Rc::new(Cell::new(Bounds::default())),
            dragging: false,
            notice: None,
            notice_at: None,
            confirm: None,
            drafts: HashMap::new(),
            thumbs,
            thumb_due: HashSet::new(),
        };
        (state, subs)
    }

    // ---------------------------------------------------------------- reading

    /// The open artifact.
    pub fn current(&self) -> Option<&Artifact> {
        let id = self.open.as_deref()?;
        self.items.iter().find(|a| a.id == id)
    }

    /// The text in the editor.
    pub fn text(&self, cx: &App) -> String {
        self.doc.read(cx).value().to_string()
    }

    /// Whether the text in the editor differs from the version shown.
    pub fn edited(&self, cx: &App) -> bool {
        self.current().is_some_and(|a| self.doc.read(cx).value().as_ref() != a.text(self.version))
    }

    /// What the gallery shows: the tab's, the filter's and the search's artifacts.
    pub fn visible(&self, cx: &App) -> Vec<&Artifact> {
        let query = fold(self.search.read(cx).value().trim());
        self.items
            .iter()
            .filter(|a| match self.tab {
                1 => a.by_you(),
                2 => !a.by_you(),
                _ => true,
            })
            .filter(|a| self.filter.is_none_or(|k| a.meta.kind == k))
            .filter(|a| query.is_empty() || fold(&a.meta.title).contains(&query) || fold(a.meta.kind.one()).contains(&query))
            .collect()
    }

    /// Whether GPUI draws something over the editor's body (a menu, a dialog, a drag), so the web view must hide.
    pub fn covers_preview(&self) -> bool {
        self.version_menu || self.confirm.is_some() || self.dragging
    }

    /// Says a word at the page's foot for a few seconds.
    pub fn say(&mut self, text: impl Into<String>, failure: bool) {
        self.notice = Some((text.into(), failure));
        self.notice_at = Some(Instant::now());
    }

    // ---------------------------------------------------------------- the ticker

    /// Moves what runs by itself: the preview's notes and the changes its page made, its reload, the tiles made from
    /// its pictures, the notice's end. Whether to draw again.
    pub fn tick(&mut self, window: &mut Window, cx: &mut Context<Shell>) -> bool {
        let mut changed = self.preview.tick(cx);
        // (the page's changes first: Ctrl+S in the page sends what is being typed, then asks for the version)
        for edit in self.preview.take_edits() {
            self.apply_page_edit(&edit, window, cx);
            changed = true;
        }
        for request in self.preview.take_requests() {
            match request {
                Request::Save => self.save(cx),
                Request::Escape => {
                    self.escape();
                }
                Request::Attach(paths) => self.attach_paths(paths, false, window, cx),
            }
            changed = true;
        }
        for (id, png) in self.preview.take_pictures() {
            // (not while the page shows its typing mode, outlined: the next picture after it will do)
            if !self.preview.typing() && self.thumb_due.remove(&id) && self.make_thumb(&id, png.as_slice(), window, cx) {
                changed = true;
            }
        }
        if let Some(at) = self.notice_at
            && at.elapsed() >= NOTICE_FOR
        {
            self.notice = None;
            self.notice_at = None;
            changed = true;
        }
        changed
    }

    /// A change the page made to its own source (a sheet's cells, a whiteboard's boxes, a block typed in the
    /// preview) goes into the editor's text, as the smallest edit (the code keeps its scroll, Ctrl+Z undoes it). The
    /// page already shows it: it is served without a reload.
    fn apply_page_edit(&mut self, edit: &PageEdit, window: &mut Window, cx: &mut Context<Shell>) {
        if self.open.is_none() {
            return;
        }
        let old = self.text(cx);
        let Some(new) = edit.apply(&old) else {
            let what = match edit {
                PageEdit::Data { id, .. } => tr_with("the data block “{id}”", &[("id", id)]),
                PageEdit::Block { index, .. } => tr_with("the editable block no. {n}", &[("n", &(index + 1))]),
            };
            self.say(tr_with("The page's change could not go back into the code: {what} is no longer there.", &[("what", &what)]), true);
            return;
        };
        if new == old {
            return;
        }
        self.preview.accept(&new);
        let (range, text) = source::smallest_change(&old, &new);
        let text = text.to_string();
        self.doc.update(cx, |d, cx| {
            d.set_selected_range(range, cx);
            d.replace(text, window, cx);
        });
    }

    /// Makes an artifact's tile from a picture of its page, writes it in its folder, and shows it in the gallery.
    /// Whether it did.
    fn make_thumb(&mut self, id: &str, png: &[u8], window: &mut Window, cx: &mut App) -> bool {
        let Some(dir) = self.items.iter().find(|a| a.id == id).map(|a| a.dir.clone()) else { return false };
        let Some(tile) = picture::thumbnail(png) else { return false };
        if let Err(e) = std::fs::write(dir.join(THUMB), &tile) {
            log::warn!("the tile of {id} was not written: {e}");
        }
        let Some(image) = picture::render_image(&tile) else { return false };
        if let Some(old) = self.thumbs.insert(id.to_string(), image) {
            cx.drop_image(old, Some(window));
        }
        true
    }

    /// The page's typing mode: its blocks marked `data-edit` may be typed in, in the preview.
    pub fn set_typing(&mut self, on: bool) {
        self.preview.set_typing(on);
        if on && self.view == View::Code {
            self.view = View::Preview;
        }
    }

    // ---------------------------------------------------------------- opening

    /// Opens an artifact in the editor, on its newest version (or on the edit you left it with).
    pub fn open(&mut self, id: &str, window: &mut Window, cx: &mut Context<Shell>) {
        self.keep_draft(cx);
        let Some(a) = self.items.iter().find(|a| a.id == id) else { return };
        let last = a.texts.len().saturating_sub(1);
        let lang = a.meta.lang.clone();
        let text = self.drafts.remove(id).unwrap_or_else(|| a.text(last).to_string());
        let html = a.is_html();
        if html {
            self.thumb_due.insert(id.to_string());
        }
        self.preview.set_typing(false);
        self.open = Some(id.to_string());
        self.version = last;
        self.doc.update(cx, |d, cx| {
            // (prose wraps; a page's code and source code keep their lines, and scroll)
            d.set_soft_wrap(lang == "markdown", window, cx);
            d.set_highlighter(lang, cx);
            d.set_value(text, window, cx);
        });
        if self.view == View::Split && !html {
            self.view = View::Preview;
        }
        self.version_menu = false;
        self.renaming = false;
        self.renaming_asset = None;
        self.confirm = None;
    }

    /// Back to the gallery (an edit not kept is kept as a draft).
    pub fn close(&mut self, cx: &mut Context<Shell>) {
        self.keep_draft(cx);
        self.open = None;
        self.version_menu = false;
        self.renaming = false;
        self.renaming_asset = None;
        self.attachments_open = false;
    }

    /// Keeps the open artifact's edit, when there is one, for when it opens again.
    fn keep_draft(&mut self, cx: &App) {
        if let Some(id) = self.open.clone()
            && self.edited(cx)
        {
            self.drafts.insert(id, self.text(cx));
        }
    }

    /// Shows a version: its text goes into the editor (an edit not kept is dropped).
    pub fn show_version(&mut self, version: usize, window: &mut Window, cx: &mut Context<Shell>) {
        let Some(a) = self.current() else { return };
        let version = version.min(a.texts.len().saturating_sub(1));
        let text = a.text(version).to_string();
        self.version = version;
        self.doc.update(cx, |d, cx| d.set_value(text, window, cx));
        self.version_menu = false;
    }

    /// Puts the version shown back in the editor.
    pub fn revert(&mut self, window: &mut Window, cx: &mut Context<Shell>) {
        self.show_version(self.version, window, cx);
    }

    // ---------------------------------------------------------------- versions

    /// Keeps the text being edited as a new version, by you.
    pub fn save(&mut self, cx: &mut Context<Shell>) {
        if !self.edited(cx) {
            return;
        }
        let text = self.text(cx);
        let Some(a) = find_mut(&mut self.items, self.open.as_deref()) else { return };
        match self.store.add_version(a, YOU, &text) {
            Ok(()) => {
                let n = a.texts.len();
                if a.is_html() {
                    self.thumb_due.insert(a.id.clone());
                }
                self.version = n - 1;
                self.resort();
                self.say(tr_with("Version {n} saved.", &[("n", &n)]), false);
            }
            Err(e) => self.say(tr_with("The version could not be saved: {e}", &[("e", &e)]), true),
        }
    }

    /// The agent answers a request with a new version (a demonstration: it adds a note under the request).
    pub fn ask_agent(&mut self, window: &mut Window, cx: &mut Context<Shell>) {
        let request = self.ask.read(cx).value().trim().to_string();
        if request.is_empty() || self.open.is_none() {
            return;
        }
        let mut text = self.text(cx);
        let html = self.current().is_some_and(Artifact::is_html);
        if html {
            let block = format!(
                "<p style=\"margin: 24px auto; max-width: 720px; padding: 12px 16px; border-radius: 10px; background: #6d5efc22; font: 14px system-ui, sans-serif\">{}</p>\n",
                escape_html(&tr_with("Changed by the agent at your request: “{request}”", &[("request", &request)]))
            );
            let at = text.rfind("</body>").unwrap_or(text.len());
            text.insert_str(at, &block);
        } else {
            text.push_str(&format!("\n\n> {}\n", tr_with("Changed by the agent at your request: “{request}”", &[("request", &request)])));
        }
        let Some(a) = find_mut(&mut self.items, self.open.as_deref()) else { return };
        match self.store.add_version(a, "Claude", &text) {
            Ok(()) => {
                self.version = a.texts.len() - 1;
                self.resort();
                self.doc.update(cx, |d, cx| d.set_value(text, window, cx));
                self.ask.update(cx, |i, cx| i.set_value("", window, cx));
            }
            Err(e) => self.say(tr_with("The agent's answer could not be saved: {e}", &[("e", &e)]), true),
        }
    }

    /// The most recently changed first, as the gallery lists them.
    fn resort(&mut self) {
        self.items.sort_by(|a, b| b.updated().cmp(&a.updated()).then_with(|| a.meta.title.cmp(&b.meta.title)));
    }

    // ---------------------------------------------------------------- making and naming

    /// Makes an artifact of a kind from its starting page, and opens it beside its code.
    pub fn create(&mut self, kind: Kind, window: &mut Window, cx: &mut Context<Shell>) {
        let taken: Vec<&str> = self.items.iter().map(|a| a.meta.title.as_str()).collect();
        let title = numbered_title(&taken, kind.new_title());
        let made = match kind {
            Kind::Markdown => self.store.create(&title, kind, "markdown", &format!("# {title}\n\n{}\n", tr("Write here.")), &[]),
            Kind::Code => self.store.create(&title, kind, "rust", "fn main() {\n    println!(\"Hello\");\n}\n", &[]),
            _ => match kind.starter() {
                Some(s) => self.store.create(&title, kind, "html", s.html, s.assets),
                None => return,
            },
        };
        match made {
            Ok(a) => {
                let (id, html) = (a.id.clone(), a.is_html());
                self.items.insert(0, a);
                self.view = if html { View::Split } else { View::Code };
                self.open(&id, window, cx);
            }
            Err(e) => self.say(tr_with("The artifact could not be made in {dir}: {e}", &[("dir", &self.store.root().display()), ("e", &e)]), true),
        }
    }

    /// Puts the title in its field, to rename it.
    pub fn start_rename(&mut self, window: &mut Window, cx: &mut Context<Shell>) {
        let Some(title) = self.current().map(|a| a.meta.title.clone()) else { return };
        self.renaming = true;
        self.title_input.update(cx, |i, cx| {
            i.set_value(title, window, cx);
            i.focus(window, cx);
        });
    }

    /// Keeps the title typed (an empty one changes nothing).
    pub fn commit_rename(&mut self, cx: &mut Context<Shell>) {
        if !self.renaming {
            return;
        }
        self.renaming = false;
        let title = self.title_input.read(cx).value().trim().to_string();
        let Some(a) = find_mut(&mut self.items, self.open.as_deref()) else { return };
        if title.is_empty() || title == a.meta.title {
            return;
        }
        if let Err(e) = self.store.rename(a, &title) {
            self.say(tr_with("The title could not change: {e}", &[("e", &e)]), true);
        }
    }

    // ---------------------------------------------------------------- attachments

    /// Joins files to the open artifact. `insert`: their snippets go into the text at the caret too (a paste in the
    /// code); otherwise the attachments panel opens on them.
    pub fn attach_paths(&mut self, paths: Vec<PathBuf>, insert: bool, window: &mut Window, cx: &mut Context<Shell>) {
        let Some(a) = find_mut(&mut self.items, self.open.as_deref()) else { return };
        let (mut kept, mut failed) = (Vec::new(), Vec::new());
        for path in paths {
            match self.store.attach_file(a, &path) {
                Ok(name) => kept.push(name),
                Err(why) => failed.push(why),
            }
        }
        self.after_attach(kept, failed, insert, window, cx);
    }

    /// Joins an image from the clipboard (named `collage.png`, numbered when taken), and puts it at the caret.
    pub fn attach_image(&mut self, image: &Image, window: &mut Window, cx: &mut Context<Shell>) {
        let Some(a) = find_mut(&mut self.items, self.open.as_deref()) else { return };
        let wanted = format!("collage.{}", image.format.extension());
        let (kept, failed) = match self.store.attach(a, &wanted, &image.bytes) {
            Ok(name) => (vec![name], vec![]),
            Err(why) => (vec![], vec![why]),
        };
        self.after_attach(kept, failed, true, window, cx);
    }

    fn after_attach(&mut self, kept: Vec<String>, failed: Vec<String>, insert: bool, window: &mut Window, cx: &mut Context<Shell>) {
        if let Some(why) = failed.first() {
            let more = if failed.len() > 1 { tr_with(" (and {n} more)", &[("n", &(failed.len() - 1))]) } else { String::new() };
            self.say(format!("{why}{more}"), true);
        } else if !kept.is_empty() {
            let names = kept.iter().map(|n| tr_with("“{name}”", &[("name", n)])).collect::<Vec<_>>().join(", ");
            let said = match (insert, kept.len() > 1) {
                (true, false) => tr_with("{name} attached and inserted in the code.", &[("name", &names)]),
                (true, true) => tr_with("{names} attached and inserted in the code.", &[("names", &names)]),
                (false, false) => tr_with("{name} attached. “Insert” puts it in the code.", &[("name", &names)]),
                (false, true) => tr_with("{names} attached. “Insert” puts them in the code.", &[("names", &names)]),
            };
            self.say(said, false);
        }
        if insert {
            for name in &kept {
                self.insert_asset(name, window, cx);
            }
        } else if !kept.is_empty() {
            self.attachments_open = true;
        }
    }

    /// Puts an attachment's snippet in the text: at the caret, or before the end of the page's body when the caret
    /// has not moved from the start. The code shows, so you see where it went.
    pub fn insert_asset(&mut self, name: &str, window: &mut Window, cx: &mut Context<Shell>) {
        let Some(lang) = self.current().map(|a| a.meta.lang.clone()) else { return };
        let snippet = store::snippet_for(name, &lang);
        self.doc.update(cx, |d, cx| {
            if d.cursor() == 0 {
                let text = d.value().to_string();
                let at = if lang == "html" { text.rfind("</body>").unwrap_or(text.len()) } else { text.len() };
                d.set_selected_range(at..at, cx);
            }
            d.insert(format!("{snippet}\n"), window, cx);
        });
        if self.view == View::Preview {
            self.view = if lang == "html" { View::Split } else { View::Code };
        }
    }

    /// Opens the system's picker to join files.
    pub fn pick_files(&mut self, window: &mut Window, cx: &mut Context<Shell>) {
        let picked = cx.prompt_for_paths(PathPromptOptions { files: true, directories: false, multiple: true, prompt: Some(tr("Attach").into()) });
        let target = Window::window_handle(window);
        cx.spawn(async move |this, cx| {
            let Ok(Ok(Some(paths))) = picked.await else { return };
            let _ = cx.update_window(target, |_, window, cx| {
                let _ = this.update(cx, |shell, cx| {
                    shell.artifacts.attach_paths(paths, false, window, cx);
                    cx.notify();
                });
            });
        })
        .detach();
    }

    /// Takes an attachment off, after asking when a version or the text being edited still names it.
    pub fn remove_asset(&mut self, name: &str, asked: bool, cx: &mut Context<Shell>) {
        let text = self.text(cx);
        let Some(a) = self.current() else { return };
        let mut texts = a.texts.clone();
        texts.push(text);
        if !asked && store::uses_attachment(&texts, name) {
            self.confirm = Some(Confirm::RemoveAsset(name.to_string()));
            return;
        }
        self.confirm = None;
        let Some(a) = find_mut(&mut self.items, self.open.as_deref()) else { return };
        match self.store.remove_attachment(a, name) {
            Ok(()) => self.say(tr_with("“{name}” removed.", &[("name", &name)]), false),
            Err(e) => self.say(tr_with("“{name}” could not be removed: {e}", &[("name", &name), ("e", &e)]), true),
        }
    }

    /// Puts an attachment's name in its field, to rename it.
    pub fn start_asset_rename(&mut self, name: &str, window: &mut Window, cx: &mut Context<Shell>) {
        self.renaming_asset = Some(name.to_string());
        let name = name.to_string();
        self.asset_input.update(cx, |i, cx| {
            i.set_value(name, window, cx);
            i.focus(window, cx);
        });
    }

    /// Keeps the name typed; the text being edited follows (`assets/old` becomes `assets/new`).
    pub fn commit_asset_rename(&mut self, window: &mut Window, cx: &mut Context<Shell>) {
        let Some(old) = self.renaming_asset.take() else { return };
        let wanted = self.asset_input.read(cx).value().trim().to_string();
        if wanted.is_empty() || wanted == old {
            return;
        }
        let Some(a) = find_mut(&mut self.items, self.open.as_deref()) else { return };
        match self.store.rename_attachment(a, &old, &wanted) {
            Ok(new) => {
                let text = self.text(cx);
                let (from, to) = (format!("assets/{old}"), format!("assets/{new}"));
                if text.contains(&from) {
                    let text = text.replace(&from, &to);
                    self.doc.update(cx, |d, cx| d.replace_all(text, window, cx));
                    self.say(tr_with("“{old}” is now called “{new}”. The code follows: save to keep it.", &[("old", &old), ("new", &new)]), false);
                } else {
                    self.say(tr_with("“{old}” is now called “{new}”.", &[("old", &old), ("new", &new)]), false);
                }
            }
            Err(why) => self.say(why, true),
        }
    }

    /// Opens an attachment with the system's application for it.
    pub fn open_asset(&self, name: &str, cx: &App) {
        if let Some(a) = self.current() {
            cx.open_with_system(&a.dir.join("assets").join(name));
        }
    }

    // ---------------------------------------------------------------- out of the app

    /// The page as one file that stands alone (HTML), or the text as it is.
    fn exported(&self, cx: &App) -> Option<(String, String)> {
        let a = self.current()?;
        let text = self.text(cx);
        let ext = match a.meta.lang.as_str() {
            "html" => "html",
            "markdown" => "md",
            "rust" => "rs",
            "javascript" => "js",
            "css" => "css",
            _ => "txt",
        };
        let file = format!("{}.{ext}", store::slug(&a.meta.title));
        let body = if a.is_html() { store::export_html(&text, a) } else { text };
        Some((file, body))
    }

    /// Asks where to write the exported file, and writes it.
    pub fn download(&mut self, window: &mut Window, cx: &mut Context<Shell>) {
        let Some((file, body)) = self.exported(cx) else { return };
        let folder = dirs::download_dir().or_else(dirs::home_dir).unwrap_or_else(std::env::temp_dir);
        let asked = cx.prompt_for_new_path(&folder, Some(&file));
        let target = Window::window_handle(window);
        cx.spawn(async move |this, cx| {
            let Ok(Ok(Some(path))) = asked.await else { return };
            let written = std::fs::write(&path, body);
            let _ = cx.update_window(target, |_, _, cx| {
                let _ = this.update(cx, |shell, cx| {
                    match written {
                        Ok(()) => shell.artifacts.say(tr_with("Saved in {path}.", &[("path", &path.display())]), false),
                        Err(e) => shell.artifacts.say(tr_with("{path} could not be written: {e}", &[("path", &path.display()), ("e", &e)]), true),
                    }
                    cx.notify();
                });
            });
        })
        .detach();
    }

    /// Opens the page in the default browser, as one file written in the temporary folder.
    pub fn open_in_browser(&mut self, cx: &mut Context<Shell>) {
        let Some((file, body)) = self.exported(cx) else { return };
        let dir = std::env::temp_dir().join(crate::settings::APP_DIR);
        let path = dir.join(file);
        match std::fs::create_dir_all(&dir).and_then(|_| std::fs::write(&path, body)) {
            Ok(()) => cx.open_with_system(&path),
            Err(e) => self.say(tr_with("The page could not be written for the browser: {e}", &[("e", &e)]), true),
        }
    }

    /// Opens a folder in the system's file manager: the open artifact's, or the gallery's.
    pub fn open_folder(&self, cx: &App) {
        let dir: &Path = self.current().map_or(self.store.root(), |a| a.dir.as_path());
        if std::fs::create_dir_all(dir).is_ok() {
            cx.open_with_system(dir);
        }
    }

    pub fn copy(&mut self, cx: &mut Context<Shell>) {
        cx.write_to_clipboard(ClipboardItem::new_string(self.text(cx)));
        self.say(tr("Text copied."), false);
    }

    // ---------------------------------------------------------------- the trash and the demonstration

    /// Puts the open artifact in the trash (a folder beside the others, to take it back by hand).
    pub fn delete(&mut self, cx: &mut Context<Shell>) {
        if let Some(id) = self.open.clone() {
            self.trash(&id);
        }
        self.confirm = None;
        let _ = cx;
    }

    /// Puts an artifact in the trash, by its id; closes it first when it is the open one.
    pub fn trash(&mut self, id: &str) {
        self.confirm = None;
        let Some(a) = self.items.iter().find(|a| a.id == id) else { return };
        let (id, title) = (a.id.clone(), a.meta.title.clone());
        match self.store.trash(a) {
            Ok(()) => {
                self.drafts.remove(&id);
                self.thumbs.remove(&id);
                self.items.retain(|a| a.id != id);
                if self.open.as_deref() == Some(id.as_str()) {
                    self.open = None;
                    self.version_menu = false;
                    self.attachments_open = false;
                }
                self.say(tr_with("“{title}” is in the trash (the artifacts' .corbeille folder).", &[("title", &title)]), false);
            }
            Err(e) => self.say(tr_with("“{title}” could not go to the trash: {e}", &[("title", &title), ("e", &e)]), true),
        }
    }

    /// Opens an artifact's folder in the system's file manager, by its id.
    pub fn open_folder_of(&self, id: &str, cx: &App) {
        if let Some(a) = self.items.iter().find(|a| a.id == id) {
            cx.open_with_system(&a.dir);
        }
    }

    /// Writes the demonstration's artifacts again (yours stay as they are).
    pub fn reset_demo(&mut self) {
        self.confirm = None;
        match self.store.seed() {
            Ok(()) => {
                self.items = self.store.load_all();
                self.drafts.retain(|id, _| !id.starts_with("demo-"));
                for a in self.items.iter().filter(|a| a.meta.demo) {
                    match load_thumb(&a.dir) {
                        Some(image) => self.thumbs.insert(a.id.clone(), image),
                        None => self.thumbs.remove(&a.id),
                    };
                }
                self.say(tr("The examples are back as they first were."), false);
            }
            Err(e) => self.say(tr_with("The examples could not be written again: {e}", &[("e", &e)]), true),
        }
    }

    /// Escape: closes what is open over the page, a question before the rest. Whether something was.
    pub fn escape(&mut self) -> bool {
        if self.confirm.take().is_some() {
            return true;
        }
        let open = self.version_menu || self.renaming || self.renaming_asset.is_some() || self.attachments_open || self.settings_open;
        self.version_menu = false;
        self.renaming = false;
        self.renaming_asset = None;
        self.attachments_open = false;
        self.settings_open = false;
        open
    }
}

/// An artifact's tile, read from its folder.
fn load_thumb(dir: &Path) -> Option<Arc<RenderImage>> {
    picture::render_image(&std::fs::read(dir.join(THUMB)).ok()?)
}

/// The artifact `id` among `items`, to change it (a function of its own, so `self.store` stays at hand).
fn find_mut<'a>(items: &'a mut [Artifact], id: Option<&str>) -> Option<&'a mut Artifact> {
    let id = id?;
    items.iter_mut().find(|a| a.id == id)
}

/// Text set into HTML as it reads (`&`, `<`, `>`, `"`). Pure.
pub fn escape_html(text: &str) -> String {
    text.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;")
}

/// A title no artifact has: `base`, then `base 2`, `base 3`… Pure.
pub fn numbered_title(taken: &[&str], base: &str) -> String {
    if !taken.contains(&base) {
        return base.to_string();
    }
    (2..).map(|n| format!("{base} {n}")).find(|t| !taken.contains(&t.as_str())).unwrap_or_default()
}

/// Text folded for a search: lower case, without accents. Pure.
pub fn fold(text: &str) -> String {
    text.chars()
        .flat_map(char::to_lowercase)
        .map(|c| match c {
            'à' | 'â' | 'ä' | 'á' => 'a',
            'é' | 'è' | 'ê' | 'ë' => 'e',
            'î' | 'ï' | 'í' => 'i',
            'ô' | 'ö' | 'ó' => 'o',
            'ù' | 'û' | 'ü' | 'ú' => 'u',
            'ç' => 'c',
            'ÿ' => 'y',
            other => other,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{escape_html, fold, numbered_title};

    #[test]
    fn numbers_titles() {
        assert_eq!(numbered_title(&["Other"], "New document"), "New document");
        assert_eq!(numbered_title(&["New document"], "New document"), "New document 2");
        assert_eq!(numbered_title(&["New document", "New document 2"], "New document"), "New document 3");
    }

    #[test]
    fn folds_for_search() {
        assert_eq!(fold("Café Crème"), "cafe creme");
        assert!(fold("Sales dashboard").contains(&fold("BOARD")));
    }

    #[test]
    fn escapes() {
        assert_eq!(escape_html("<a & \"b\">"), "&lt;a &amp; &quot;b&quot;&gt;");
    }
}
