//! The preview of an HTML artifact.
//!
//! On Windows and macOS it is the system's web view (WebView2, WKWebView), set into the window as a native child
//! through `gpui_ce_components_webview`. A native child draws over everything GPUI paints at its place, so the page
//! never lays a menu, a dialog or an island over it: while one is open the view is hidden (`end_frame`), and the
//! island sits in a band under the preview. (On Windows, gpui-ce's own DirectComposition tree is put below the
//! window's child windows: see `vendor/gpui_ce_windows`.)
//!
//! WebView2 is made by a message loop of its own, which also runs whatever the app has waiting (its ticker, its
//! timers). Made while GPUI draws, those would find the app already borrowed and stop it; so the view is made by a
//! task of its own, between two updates (`start_making`), and the page shows a word of waiting until it is there.
//!
//! The page comes through a private protocol, `bodyshell://`, at `a/<artifact>/index.html`: the text being edited,
//! the artifact's own attachments (`assets/…`, read from its folder) and the app's scripts (`runtime/…`), nothing
//! else, under a content security policy. A link out of the page opens in the default browser; files dropped on it
//! become attachments; Ctrl+S and Escape pressed in it reach the app, as do the app's shortcuts (`web_keys`). A sheet, a whiteboard or a document typed in
//! the preview sends its change back (`data:` and `edit:` messages, see `source`): the editor's text follows without
//! the page reloading. Elsewhere (Linux, where the crate has no web view), the kit's HTML text view draws a plain
//! reading of it.
//!
//! On Windows the view takes a picture of the page now and then (WebView2's `CapturePreview`): GPUI draws it in the
//! view's place while a menu or a dialog is open, so the glass over it frosts the page itself, and the gallery makes
//! its tile from it.

// (on Linux the web view's half of this module is left out, and what it alone uses goes unused)
#![cfg_attr(not(any(windows, target_os = "macos")), allow(dead_code))]

use std::cell::{Cell, RefCell};
use std::path::PathBuf;
use std::rc::Rc;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use gpui_kit::component::text::TextView;
use gpui_kit::component::{h_flex, v_flex};
use gpui_kit::*;

use super::picture;
use super::source::PageEdit;
use crate::ai::look;
use crate::app::Shell;
use crate::theme::Palette;
use crate::i18n::{tr, tr_with};

/// The private protocol's name.
pub const SCHEME: &str = "bodyshell";

/// How long the preview waits after the last keystroke before it reloads the page.
const RELOAD_AFTER: Duration = Duration::from_millis(300);
/// How long after a page loads its first picture is taken (its fonts and images in place).
const PICTURE_AFTER_LOAD: Duration = Duration::from_millis(1200);
/// How long after the page moved (a scroll, a click, a key) a picture is taken.
const PICTURE_AFTER_MOVE: Duration = Duration::from_millis(250);
/// How often a picture is taken anyway while the page shows (an animation, a clock).
const PICTURE_EVERY: Duration = Duration::from_secs(5);

/// What a page may load: itself, its attachments and the app's scripts, inline styles and scripts, and (when the
/// setting allows it) scripts, styles and fonts from three public CDNs as Claude's artifacts do, and images from the
/// web; no other connection. Pure.
pub fn csp(cdns: bool) -> String {
    const CDNS: &str = "https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com";
    if cdns {
        format!(
            "default-src 'self'; script-src 'self' 'unsafe-inline' {CDNS}; style-src 'self' 'unsafe-inline' {CDNS} https://fonts.googleapis.com; \
             font-src 'self' data: {CDNS} https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' data: blob:; connect-src 'self'"
        )
    } else {
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; \
         media-src 'self' data: blob:; connect-src 'self'"
            .to_string()
    }
}

/// Run in every page before its own scripts: keeps the scroll position across the reloads that follow typing, tells
/// the app about script errors, hands it Ctrl+S (keep a version, after the page's own scripts sent what is being
/// typed: the `bodyshell-commit` event) and Escape, says when the page moved (for its picture), and in the preview's
/// typing mode (`?edition`) lets the blocks marked `data-edit` be typed in, each change sent back as
/// `edit:<n>` and the block's HTML.
const INIT_SCRIPT: &str = r#"(() => {
  const key = "bodyshell-scroll:" + location.pathname;
  const say = (m) => { try { window.ipc.postMessage(m); } catch (_) {} };
  addEventListener("beforeunload", () => { try { sessionStorage.setItem(key, String(scrollY)); } catch (_) {} });
  addEventListener("load", () => { try { const y = Number(sessionStorage.getItem(key)) || 0; if (y) scrollTo(0, y); } catch (_) {} });
  addEventListener("error", (e) => say("error:" + e.message + (e.lineno ? " (line " + e.lineno + ")" : "")));
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "s" || e.key === "S")) {
      e.preventDefault();
      dispatchEvent(new Event("bodyshell-commit"));
      say("key:save");
    } else if (e.key === "Escape") say("key:escape");
  }, true);
  let moved = 0;
  const seen = () => { clearTimeout(moved); moved = setTimeout(() => say("seen"), 200); };
  for (const type of ["scroll", "pointerup", "keyup", "resize"]) addEventListener(type, seen, { capture: true, passive: true });
  if (!/[?&]edition\b/.test(location.search)) return;
  addEventListener("DOMContentLoaded", () => {
    const all = Array.from(document.querySelectorAll("[data-edit]"));
    const css = document.createElement("style");
    css.textContent = "[data-edit]{outline:1.5px dashed #8b6cf27a;outline-offset:6px;border-radius:2px;cursor:text}" +
      "[data-edit]:hover{outline-color:#8b6cf2c0}[data-edit]:focus{outline:2px solid #8b6cf2;outline-offset:6px}";
    document.head.appendChild(css);
    try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch (_) {}
    all.forEach((el, i) => {
      // (a block inside another goes back with it)
      if (el.parentElement && el.parentElement.closest("[data-edit]")) return;
      el.contentEditable = "true";
      el.spellcheck = true;
      let timer = 0;
      const send = () => { clearTimeout(timer); timer = 0; say("edit:" + i + "\n" + el.innerHTML); };
      el.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(send, 400); });
      el.addEventListener("blur", () => { if (timer) send(); });
      addEventListener("bodyshell-commit", () => { if (timer) send(); });
    });
  });
})();"#;

/// What the page and the web view tell the app; the ticker reads them (`tick`).
#[derive(Clone, Debug, PartialEq)]
pub enum Note {
    /// A message the page sent (`window.ipc.postMessage`).
    Message(String),
    /// A script error in the page.
    Error(String),
    /// A link to open outside, in the default browser.
    Open(String),
    /// A key the app answers: `save` (Ctrl+S) or `escape`.
    Key(String),
    /// Files dropped on the page.
    Dropped(Vec<PathBuf>),
    /// A change the page made to its own source, and the artifact whose page made it (from the message's address).
    Edit { page: Option<String>, edit: PageEdit },
    /// The page moved (a scroll, a click, a key): its picture is due.
    Moved,
    /// A picture of the page (PNG; empty when it could not be taken), and the artifact it shows.
    Captured { page: String, png: Vec<u8> },
}

/// What the page's state answers to, after the ticker read the notes (see [`HtmlPreview::take_requests`]).
#[derive(Clone, Debug, PartialEq)]
pub enum Request {
    Save,
    Escape,
    Attach(Vec<PathBuf>),
}

/// What the private protocol serves: the artifact shown, its page as it is being edited, its attachments.
#[derive(Default)]
pub struct Served {
    pub id: String,
    pub html: String,
    /// The artifact's folder, where its attachments are read.
    pub dir: Option<PathBuf>,
    /// The names of its attachments: the only files under `assets/` that are served.
    pub assets: Vec<String>,
    pub cdns: bool,
}

/// What an address of the protocol is.
#[derive(Debug, PartialEq)]
pub enum Target {
    Page,
    /// An attachment, by its name.
    Asset(String),
    /// One of the app's scripts.
    Runtime(&'static str),
}

pub struct HtmlPreview {
    served: Rc<RefCell<Served>>,
    notes: Arc<Mutex<Vec<Note>>>,
    #[cfg(any(windows, target_os = "macos"))]
    view: Option<Entity<gpui_webview::WebView>>,
    /// The web view's data folder, kept for as long as the view.
    #[cfg(any(windows, target_os = "macos"))]
    _context: Option<wry::WebContext>,
    /// Why the web view could not be made, when it could not (the plain reading is shown instead).
    pub failure: Option<String>,
    /// Whether a task is making the web view (see `start_making`).
    making: bool,
    /// Whether the frame being built draws the preview (see `begin_frame` and `end_frame`).
    wanted: bool,
    /// Whether it draws something in the page's place, under a menu or a dialog.
    covered: bool,
    /// Whether the page waits for the keyboard (see `web_keys`).
    keyboard: Rc<Cell<bool>>,
    /// When the page's text last changed, for the reload that follows.
    changed_at: Option<Instant>,
    /// Another artifact to show: the address to load.
    load: Option<String>,
    /// The theme the page was given.
    dark: Option<bool>,
    /// What the page's state is asked to do.
    requests: Vec<Request>,
    /// The last message the page sent.
    pub message: Option<String>,
    /// The last script error in the page, until the next reload.
    pub error: Option<String>,
    /// The changes the page made to its source, for the editor's text (see `take_edits`).
    edits: Vec<PageEdit>,
    /// Whether the page shows in its typing mode (its `data-edit` blocks may be typed in).
    typing: bool,
    /// The last picture of the page (PNG), and the artifact it shows.
    picture: Option<(String, Arc<Vec<u8>>)>,
    /// That picture read for GPUI, drawn in the view's place while it hides (read when it is first drawn, so a
    /// page that keeps changing is not read again and again).
    snapshot: Option<(String, Arc<RenderImage>)>,
    /// Which picture `snapshot` was read from.
    snapshot_of: Option<Arc<Vec<u8>>>,
    /// The pictures taken, for the gallery's tiles (see `take_pictures`).
    pictures: Vec<(String, Arc<Vec<u8>>)>,
    /// When the next picture is due.
    picture_at: Option<Instant>,
    /// When the last picture was asked for.
    pictured_at: Option<Instant>,
    /// Whether a picture is being taken.
    picturing: bool,
}

impl HtmlPreview {
    pub fn new() -> Self {
        Self {
            served: Rc::new(RefCell::new(Served::default())),
            notes: Arc::new(Mutex::new(Vec::new())),
            #[cfg(any(windows, target_os = "macos"))]
            view: None,
            #[cfg(any(windows, target_os = "macos"))]
            _context: None,
            failure: None,
            making: false,
            wanted: false,
            covered: false,
            keyboard: Rc::default(),
            changed_at: None,
            load: None,
            dark: None,
            requests: Vec::new(),
            message: None,
            error: None,
            edits: Vec::new(),
            typing: false,
            picture: None,
            snapshot: None,
            snapshot_of: None,
            pictures: Vec::new(),
            picture_at: None,
            pictured_at: None,
            picturing: false,
        }
    }

    /// Gives the page to show: the artifact's id and folder, the text being edited, its attachments' names, whether
    /// CDNs are allowed. Another artifact loads at once; a change of text reloads a moment later; a change of
    /// attachments or of the setting reloads too.
    pub fn set_page(&mut self, id: &str, html: &str, dir: &std::path::Path, assets: Vec<String>, cdns: bool) {
        let mut served = self.served.borrow_mut();
        if served.id != id {
            served.id = id.to_string();
            served.html = html.to_string();
            served.dir = Some(dir.to_path_buf());
            served.assets = assets;
            served.cdns = cdns;
            self.load = Some(self.url(id));
            self.changed_at = None;
            self.message = None;
            self.error = None;
            return;
        }
        let mut changed = false;
        if served.html != html {
            served.html = html.to_string();
            changed = true;
        }
        if served.assets != assets || served.cdns != cdns {
            served.assets = assets;
            served.cdns = cdns;
            changed = true;
        }
        if changed {
            self.changed_at = Some(Instant::now());
        }
    }

    /// The text the page shows (for the plain reading).
    pub fn html(&self) -> String {
        self.served.borrow().html.clone()
    }

    /// Takes the page's text as it is after a change the page made itself: served from now on, without a reload
    /// (the page already shows it).
    pub fn accept(&mut self, html: &str) {
        self.served.borrow_mut().html = html.to_string();
    }

    /// The page's typing mode: its `data-edit` blocks may be typed in (the page loads again, with `?edition`).
    pub fn set_typing(&mut self, on: bool) {
        if self.typing != on {
            self.typing = on;
            let id = self.served.borrow().id.clone();
            if !id.is_empty() {
                self.load = Some(self.url(&id));
            }
        }
    }

    pub fn typing(&self) -> bool {
        self.typing
    }

    /// Whether the page shows in the system's web view (its scripts run), rather than as a plain reading.
    pub fn live(&self) -> bool {
        cfg!(any(windows, target_os = "macos")) && self.failure.is_none()
    }

    /// The address of an artifact's page, in the typing mode or not.
    fn url(&self, id: &str) -> String {
        if self.typing { format!("{}?edition", page_url(id)) } else { page_url(id) }
    }

    /// Starts a frame: the preview is not wanted until the page draws it.
    pub fn begin_frame(&mut self) {
        self.wanted = false;
        self.covered = false;
    }

    /// Ends a frame: shows the web view when the page drew the preview, hides it otherwise (another page, the code,
    /// a menu or a dialog over it).
    pub fn end_frame(&mut self, window: &Window, cx: &mut App) {
        #[cfg(any(windows, target_os = "macos"))]
        if let Some(view) = &self.view {
            super::web_keys::settle(view, self.wanted, self.covered, &self.keyboard, window, cx);
        }
        #[cfg(not(any(windows, target_os = "macos")))]
        let _ = (window, cx);
    }

    /// Gives the page the app's theme (its `prefers-color-scheme`), when it changed.
    pub fn set_dark(&mut self, dark: bool, cx: &mut App) {
        if self.dark == Some(dark) {
            return;
        }
        self.dark = Some(dark);
        #[cfg(windows)]
        if let Some(view) = &self.view {
            use wry::WebViewExtWindows as _;
            let theme = if dark { wry::Theme::Dark } else { wry::Theme::Light };
            if let Err(e) = view.read(cx).raw().set_theme(theme) {
                log::warn!("the preview's theme did not change: {e}");
            }
        }
        #[cfg(not(windows))]
        let _ = cx;
    }

    /// Gives the keyboard back to the window, after a press outside the page (the web view keeps it otherwise).
    pub fn give_back_focus(&self, cx: &App) {
        #[cfg(any(windows, target_os = "macos"))]
        if let Some(view) = &self.view
            && view.read(cx).visible()
        {
            let _ = view.read(cx).raw().focus_parent();
        }
        #[cfg(not(any(windows, target_os = "macos")))]
        let _ = cx;
    }

    /// Reads what the page sent, opens the links it asked for, loads another artifact or reloads once typing has
    /// paused, takes the page's picture when it is due. Whether the app should be drawn again.
    pub fn tick(&mut self, cx: &mut App) -> bool {
        let notes = std::mem::take(&mut *self.notes.lock().unwrap_or_else(|e| e.into_inner()));
        let mut changed = false;
        for note in notes {
            match note {
                Note::Message(text) => {
                    self.message = Some(text);
                    changed = true;
                }
                Note::Error(text) => {
                    self.error = Some(text);
                    changed = true;
                }
                Note::Open(url) => cx.open_url(&url),
                Note::Key(key) => match key.as_str() {
                    "save" => self.requests.push(Request::Save),
                    "escape" => self.requests.push(Request::Escape),
                    _ => {}
                },
                Note::Dropped(paths) => self.requests.push(Request::Attach(paths)),
                Note::Edit { page, edit } => {
                    // (a page left a moment ago changes nothing)
                    if page.as_deref().is_none_or(|p| p == self.served.borrow().id) {
                        self.edits.push(edit);
                        changed = true;
                    }
                }
                Note::Moved => self.picture_in(PICTURE_AFTER_MOVE),
                Note::Captured { page, png } => {
                    self.picturing = false;
                    if !png.is_empty() {
                        let png = Arc::new(png);
                        self.picture = Some((page.clone(), png.clone()));
                        self.pictures.push((page, png));
                    }
                }
            }
        }
        if let Some(url) = self.load.take() {
            if self.navigate(&url, cx) {
                self.picture_in(PICTURE_AFTER_LOAD);
            } else {
                // (no view yet: it opens on the artifact shown when it is made)
                self.load = None;
            }
        }
        if let Some(at) = self.changed_at
            && at.elapsed() >= RELOAD_AFTER
        {
            self.changed_at = None;
            if self.error.take().is_some() {
                changed = true;
            }
            self.reload(cx);
            self.picture_in(PICTURE_AFTER_LOAD);
        }
        self.picture_if_due(cx);
        changed || !self.requests.is_empty()
    }

    /// What the page's state must do (a key pressed in the page, files dropped on it), taken once.
    pub fn take_requests(&mut self) -> Vec<Request> {
        std::mem::take(&mut self.requests)
    }

    /// The changes the page made to its source, taken once.
    pub fn take_edits(&mut self) -> Vec<PageEdit> {
        std::mem::take(&mut self.edits)
    }

    /// The pictures taken of the page (PNG) and the artifact each shows, taken once.
    pub fn take_pictures(&mut self) -> Vec<(String, Arc<Vec<u8>>)> {
        std::mem::take(&mut self.pictures)
    }

    /// Asks for a picture in `after` (or sooner, if one was due sooner).
    fn picture_in(&mut self, after: Duration) {
        let at = Instant::now() + after;
        self.picture_at = Some(self.picture_at.map_or(at, |due| due.min(at)));
    }

    /// Takes the page's picture when one is due, or when the last one is old, while the view shows.
    fn picture_if_due(&mut self, cx: &mut App) {
        if self.picturing || !self.shows(cx) {
            return;
        }
        let stale = self.pictured_at.is_none_or(|at| at.elapsed() >= PICTURE_EVERY);
        if self.picture_at.is_some_and(|at| Instant::now() >= at) || stale {
            self.picture_at = None;
            self.pictured_at = Some(Instant::now());
            self.picturing = self.capture(cx);
        }
    }

    /// Whether the web view is there and shows.
    fn shows(&self, cx: &App) -> bool {
        #[cfg(any(windows, target_os = "macos"))]
        if let Some(view) = &self.view {
            return view.read(cx).visible();
        }
        let _ = cx;
        false
    }

    /// Asks the web view for a picture of the page; it comes back as a note. Whether it was asked.
    fn capture(&self, cx: &App) -> bool {
        #[cfg(windows)]
        if let Some(view) = &self.view {
            use wry::WebViewExtWindows as _;
            let webview = view.read(cx).raw().webview();
            let notes = self.notes.clone();
            let page = self.served.borrow().id.clone();
            return match capture_png(&webview, move |png| push(&notes, Note::Captured { page, png })) {
                Ok(()) => true,
                Err(e) => {
                    log::warn!("no picture of the preview: {e}");
                    false
                }
            };
        }
        let _ = cx;
        false
    }

    /// The page's last picture, read for GPUI, when it shows the artifact `id` (read again only when it changed;
    /// the one before leaves the window's atlas).
    fn snapshot_of(&mut self, id: &str, window: &mut Window, cx: &mut App) -> Option<Arc<RenderImage>> {
        let (page, png) = self.picture.clone().filter(|(page, _)| page == id)?;
        let fresh = self.snapshot_of.as_ref().is_some_and(|of| Arc::ptr_eq(of, &png)) && self.snapshot.as_ref().is_some_and(|(p, _)| *p == page);
        if !fresh {
            let image = picture::render_image(&png)?;
            if let Some((_, old)) = self.snapshot.replace((page, image)) {
                cx.drop_image(old, Some(window));
            }
            self.snapshot_of = Some(png);
        }
        self.snapshot.as_ref().map(|(_, image)| image.clone())
    }

    /// Loads an address in the view; false when there is no view yet.
    fn navigate(&self, url: &str, cx: &mut App) -> bool {
        #[cfg(any(windows, target_os = "macos"))]
        if let Some(view) = &self.view {
            if let Err(e) = view.read(cx).raw().load_url(url) {
                log::warn!("the preview did not load {url}: {e}");
            }
            return true;
        }
        let _ = (url, cx);
        false
    }

    fn reload(&self, cx: &mut App) {
        #[cfg(any(windows, target_os = "macos"))]
        if let Some(view) = &self.view
            && let Err(e) = view.read(cx).raw().reload()
        {
            log::warn!("the preview did not reload: {e}");
        }
        #[cfg(not(any(windows, target_os = "macos")))]
        let _ = cx;
    }

    /// The preview, filling the room it is given. `covered`: something GPUI draws lies over it (a menu, a dialog),
    /// so the web view stays hidden and a quiet stand-in takes its place.
    pub fn element(&mut self, p: &Palette, covered: bool, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
        #[cfg(any(windows, target_os = "macos"))]
        {
            if self.view.is_none() && self.failure.is_none() && !self.making {
                self.start_making(p.dark, window, cx);
            }
            if let Some(view) = &self.view {
                if covered {
                    self.covered = true;
                    // the page's last picture in its place, or a quiet word
                    let id = self.served.borrow().id.clone();
                    if let Some(image) = self.snapshot_of(&id, window, cx) {
                        return img(ImageSource::Render(image)).size_full().object_fit(ObjectFit::Cover).into_any_element();
                    }
                    return stand_in(p, tr("Preview hidden while the menu is open"));
                }
                self.wanted = true;
                return div().size_full().child(view.clone()).into_any_element();
            }
            if self.making {
                return stand_in(p, tr("Opening the preview…"));
            }
        }
        let _ = (covered, window, cx);
        self.plain(p)
    }

    /// The plain reading of the page, drawn by GPUI: headings, paragraphs, lists, tables and links, without its
    /// styles, scripts or attachments.
    fn plain(&self, p: &Palette) -> AnyElement {
        let html = self.html();
        let why = match &self.failure {
            Some(e) => tr_with("Plain preview: the system's web view could not open ({e}).", &[("e", e)]),
            None => tr("Plain preview, without styles, scripts or images: this system has no web view. “Open in the browser” shows the real page.").to_string(),
        };
        v_flex()
            .size_full()
            .child(h_flex().flex_shrink_0().px_4().py_2().border_b_1().border_color(p.divider).child(look::meta(p, why)))
            .child(div().id("html-plain").flex_1().min_h_0().overflow_y_scroll().p_6().child(TextView::html("html-plain-text", html).selectable(true)))
            .into_any_element()
    }

    /// Makes the web view in a task of its own: WebView2 runs a message loop while it is made, and the app's waiting
    /// tasks run in it, so it must not be made while the app is borrowed (as it is while the page draws).
    #[cfg(any(windows, target_os = "macos"))]
    fn start_making(&mut self, dark: bool, window: &mut Window, cx: &mut Context<Shell>) {
        use wry::raw_window_handle::HasWindowHandle;
        let parent = match HasWindowHandle::window_handle(window) {
            Ok(handle) => Parent(handle.as_raw()),
            Err(e) => {
                self.failure = Some(e.to_string());
                return;
            }
        };
        self.making = true;
        // (under Windows, a page takes the keyboard as it opens)
        self.keyboard.set(cfg!(windows));
        self.dark = Some(dark);
        let url = self.url(&self.served.borrow().id);
        let (served, notes) = (self.served.clone(), self.notes.clone());
        #[cfg(windows)]
        let keyboard = self.keyboard.clone();
        let target = Window::window_handle(window);
        cx.spawn(async move |this, cx| {
            // (here, between two updates, nothing holds the app)
            let made = make_view(&parent, served, notes, dark, &url);
            #[cfg(windows)]
            if let Ok((view, _)) = &made {
                super::web_keys::follow(view, target, &this, &keyboard, cx);
            }
            let _ = cx.update_window(target, |_, window, cx| {
                let _ = this.update(cx, |shell, cx| {
                    shell.artifacts.preview.attach(made, window, cx);
                    cx.notify();
                });
            });
        })
        .detach();
    }

    /// Takes the web view the task made, or why it could not be made.
    #[cfg(any(windows, target_os = "macos"))]
    fn attach(&mut self, made: Result<(wry::WebView, wry::WebContext), String>, window: &mut Window, cx: &mut App) {
        self.making = false;
        match made {
            Ok((webview, context)) => {
                #[cfg(windows)]
                fit_scale(&webview, window);
                self.view = Some(cx.new(|cx| gpui_webview::WebView::new(webview, window, cx)));
                self._context = Some(context);
                // (another artifact may have been opened while the view was made)
                self.load = Some(self.url(&self.served.borrow().id));
            }
            Err(e) => {
                log::warn!("no web view for the preview: {e}");
                self.failure = Some(e);
            }
        }
    }
}

/// The window the web view is set into, by its raw handle (taken while the page drew, used a moment later while the
/// window is still there).
#[cfg(any(windows, target_os = "macos"))]
pub(crate) struct Parent(pub(crate) wry::raw_window_handle::RawWindowHandle);

#[cfg(any(windows, target_os = "macos"))]
impl wry::raw_window_handle::HasWindowHandle for Parent {
    fn window_handle(&self) -> Result<wry::raw_window_handle::WindowHandle<'_>, wry::raw_window_handle::HandleError> {
        // SAFETY: the handle is the app's own window, which lives as long as the app; it is only used right away
        Ok(unsafe { wry::raw_window_handle::WindowHandle::borrow_raw(self.0) })
    }
}

/// Makes the web view inside `parent`, empty-sized until the page lays it out, on the page served by `served`.
#[cfg(any(windows, target_os = "macos"))]
fn make_view(parent: &Parent, served: Rc<RefCell<Served>>, notes: Arc<Mutex<Vec<Note>>>, dark: bool, url: &str) -> Result<(wry::WebView, wry::WebContext), String> {
    let (notes_ipc, notes_nav, notes_new, notes_drop) = (notes.clone(), notes.clone(), notes.clone(), notes);
    let mut context = wry::WebContext::new(data_dir());
    // the page's own background while it loads, so the view does not flash white in the dark theme
    let background = if dark { (22, 22, 27, 255) } else { (246, 245, 251, 255) };
    let nowhere = wry::Rect { position: wry::dpi::LogicalPosition::new(0.0, 0.0).into(), size: wry::dpi::LogicalSize::new(0.0, 0.0).into() };
    let builder = wry::WebViewBuilder::new_with_web_context(&mut context)
        .with_bounds(nowhere)
        // (asked for as it is made, the keyboard is refused in a minimized window, and there is no view at all)
        .with_focused(false)
        .with_background_color(background)
        .with_initialization_script(INIT_SCRIPT)
        .with_custom_protocol(SCHEME.to_string(), move |_, request| respond(&served.borrow(), request.uri().path()))
        .with_ipc_handler(move |request| {
            let note = match parse_note(request.body()) {
                Note::Edit { edit, .. } => Note::Edit { page: page_id(request.uri().path()), edit },
                note => note,
            };
            push(&notes_ipc, note);
        })
        .with_navigation_handler(move |url| {
            if is_own(&url) {
                true
            } else {
                push(&notes_nav, Note::Open(url));
                false
            }
        })
        .with_new_window_req_handler(move |url, _| {
            push(&notes_new, Note::Open(url));
            wry::NewWindowResponse::Deny
        })
        // files dropped on the page become attachments (and the view does not open them itself)
        .with_drag_drop_handler(move |event| {
            if let wry::DragDropEvent::Drop { paths, .. } = event
                && !paths.is_empty()
            {
                push(&notes_drop, Note::Dropped(paths));
            }
            true
        })
        .with_url(url);
    #[cfg(windows)]
    let builder = {
        use wry::WebViewBuilderExtWindows as _;
        builder.with_theme(if dark { wry::Theme::Dark } else { wry::Theme::Light })
    };
    let webview = builder.build_as_child(parent).map_err(|e| e.to_string())?;
    Ok((webview, context))
}

/// Gives a view just made the scale of its window, when that is minimized. WebView2 takes the scale of the nearest screen,
/// which for such a window may be another one than its own: the page would come back too large, or too small.
#[cfg(windows)]
pub(crate) fn fit_scale(webview: &wry::WebView, window: &Window) {
    use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2Controller3;
    use windows_061::core::Interface as _;
    use wry::WebViewExtWindows as _;
    if window.visibility() == WindowVisibility::Visible {
        return;
    }
    // SAFETY: a COM call on the window's thread, on a view that is alive
    let fitted = webview.controller().cast::<ICoreWebView2Controller3>().and_then(|view| unsafe { view.SetRasterizationScale(window.scale_factor().into()) });
    if let Err(e) = fitted {
        log::warn!("a web page may come back at another scale than its window's: {e}");
    }
}

/// Asks WebView2 for a PNG of the page, into a stream in memory; `done` gets its bytes (none when it failed).
#[cfg(windows)]
pub(crate) fn capture_png(webview: &webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2, done: impl FnOnce(Vec<u8>) + 'static) -> windows_061::core::Result<()> {
    use webview2_com::CapturePreviewCompletedHandler;
    use webview2_com::Microsoft::Web::WebView2::Win32::COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG;
    use windows_061::Win32::Foundation::HGLOBAL;
    use windows_061::Win32::System::Com::StructuredStorage::CreateStreamOnHGlobal;
    // SAFETY: COM calls on the window's thread (the ticker's), with a stream that lives as long as the handler
    unsafe {
        let stream = CreateStreamOnHGlobal(HGLOBAL::default(), true)?;
        let kept = stream.clone();
        let handler = CapturePreviewCompletedHandler::create(Box::new(move |result| {
            done(if result.is_ok() { read_stream(&kept).unwrap_or_default() } else { Vec::new() });
            Ok(())
        }));
        webview.CapturePreview(COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG, &stream, &handler)
    }
}

/// The bytes of a stream in memory, from its start.
#[cfg(windows)]
unsafe fn read_stream(stream: &windows_061::Win32::System::Com::IStream) -> Option<Vec<u8>> {
    use windows_061::Win32::System::Com::{STREAM_SEEK_END, STREAM_SEEK_SET};
    let mut size = 0u64;
    // SAFETY: the stream is ours, alive, and the buffer is as long as what is read into it
    unsafe {
        stream.Seek(0, STREAM_SEEK_END, Some(&mut size)).ok()?;
        stream.Seek(0, STREAM_SEEK_SET, None).ok()?;
        let len = u32::try_from(size).ok()?;
        let mut bytes = vec![0u8; len as usize];
        let mut read = 0u32;
        stream.Read(bytes.as_mut_ptr().cast(), len, Some(&mut read)).ok().ok()?;
        bytes.truncate(read as usize);
        Some(bytes)
    }
}

impl Default for HtmlPreview {
    fn default() -> Self {
        Self::new()
    }
}

/// What takes the view's place while it opens, or while a menu or a dialog is over it.
fn stand_in(p: &Palette, text: &'static str) -> AnyElement {
    div().size_full().flex().items_center().justify_center().bg(p.tile_bg).child(look::meta(p, text)).into_any_element()
}

/// The web view's data folder (cookies, cache), with the app's other local data, instead of a folder beside the
/// executable.
#[cfg(any(windows, target_os = "macos"))]
fn data_dir() -> Option<std::path::PathBuf> {
    dirs::data_local_dir().map(|d| d.join(crate::settings::APP_DIR).join("webview"))
}

fn push(notes: &Arc<Mutex<Vec<Note>>>, note: Note) {
    notes.lock().unwrap_or_else(|e| e.into_inner()).push(note);
}

/// Where the pages are served from. (WebView2 only takes `http(s)` addresses: wry maps `bodyshell://` to
/// `http://bodyshell.localhost/` there.)
pub fn page_base() -> &'static str {
    if cfg!(windows) { "http://bodyshell.localhost/" } else { "bodyshell://localhost/" }
}

/// An artifact's page. Pure.
pub fn page_url(id: &str) -> String {
    format!("{}a/{id}/index.html", page_base())
}

/// Whether an address is the protocol's own (the view follows it) rather than somewhere outside (the browser opens
/// it). Pure.
pub fn is_own(url: &str) -> bool {
    url.starts_with(page_base()) || url == "about:blank"
}

/// A message from the page: `error:` starts a script error, `key:` a key for the app, `data:` and `edit:` a change
/// of its source (whose page is told by the message's address, see `page_id`), `seen` a move; anything else is a
/// message. Pure.
pub fn parse_note(body: &str) -> Note {
    if let Some(error) = body.strip_prefix("error:") {
        // (the page says where in English; the interface may say it in its language)
        return Note::Error(error.trim().replace(" (line ", tr(" (line ")));
    }
    if let Some(key) = body.strip_prefix("key:") {
        return Note::Key(key.trim().to_string());
    }
    if body == "seen" {
        return Note::Moved;
    }
    if let Some(edit) = PageEdit::parse(body) {
        return Note::Edit { page: None, edit };
    }
    Note::Message(body.to_string())
}

/// The artifact whose page an address of the protocol is (its path: `/a/<id>/…`). Pure.
pub fn page_id(path: &str) -> Option<String> {
    let rest = path.trim_start_matches('/').strip_prefix("a/")?;
    let id = rest.split('/').next()?;
    (!id.is_empty()).then(|| percent_decode(id))
}

/// What an address of the protocol (its path) is: the page of the artifact shown, one of its attachments, one of
/// the app's scripts; `None` for anything else, another artifact included. Only the names in `Served` reach the
/// disk. Pure.
pub fn resolve(served: &Served, path: &str) -> Option<Target> {
    if served.id.is_empty() {
        return None;
    }
    let path = percent_decode(path.trim_start_matches('/'));
    let rest = path.strip_prefix("a/")?.strip_prefix(served.id.as_str())?.strip_prefix('/')?;
    match rest {
        "" | "index.html" => Some(Target::Page),
        _ => {
            if let Some(name) = rest.strip_prefix("assets/") {
                return served.assets.iter().find(|n| n.as_str() == name).map(|n| Target::Asset(n.clone()));
            }
            rest.strip_prefix("runtime/").and_then(super::kinds::runtime).map(Target::Runtime)
        }
    }
}

#[cfg(any(windows, target_os = "macos"))]
fn respond(served: &Served, path: &str) -> wry::http::Response<std::borrow::Cow<'static, [u8]>> {
    use std::borrow::Cow;
    use wry::http::Response;
    let builder = Response::builder().header("Content-Security-Policy", csp(served.cdns)).header("Cache-Control", "no-store");
    let found: Option<(String, Vec<u8>)> = match resolve(served, path) {
        Some(Target::Page) => Some(("text/html; charset=utf-8".to_string(), served.html.clone().into_bytes())),
        Some(Target::Asset(name)) => served.dir.as_ref().and_then(|dir| std::fs::read(dir.join("assets").join(&name)).ok()).map(|bytes| (super::store::mime_for(&name).to_string(), bytes)),
        Some(Target::Runtime(code)) => Some(("text/javascript; charset=utf-8".to_string(), code.as_bytes().to_vec())),
        None => None,
    };
    let response = match found {
        Some((mime, body)) => builder.status(200).header("Content-Type", mime).body(Cow::Owned(body)),
        None => builder.status(404).header("Content-Type", "text/plain; charset=utf-8").body(Cow::Borrowed(&b"Not found"[..])),
    };
    response.unwrap_or_else(|_| Response::new(Cow::Borrowed(&[][..])))
}

/// Decodes `%XX` sequences of a URL's path (an attachment's name with spaces or accents). Pure.
pub fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%'
            && i + 2 < bytes.len()
            && let (Some(h), Some(l)) = (hex(bytes[i + 1]), hex(bytes[i + 2]))
        {
            out.push(h * 16 + l);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn hex(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::{Note, Served, Target, csp, is_own, page_base, page_id, page_url, parse_note, percent_decode, resolve};
    use crate::artifacts::source::PageEdit;

    fn served() -> Served {
        Served { id: "plan-7f3a".into(), html: "<p>Hello</p>".into(), dir: None, assets: vec!["logo.svg".into(), "my image.png".into()], cdns: true }
    }

    #[test]
    fn serves_the_page_its_attachments_and_the_scripts() {
        let s = served();
        assert_eq!(resolve(&s, "/a/plan-7f3a/index.html"), Some(Target::Page));
        assert_eq!(resolve(&s, "/a/plan-7f3a/"), Some(Target::Page));
        assert_eq!(resolve(&s, "/a/plan-7f3a/assets/logo.svg"), Some(Target::Asset("logo.svg".into())));
        assert_eq!(resolve(&s, "/a/plan-7f3a/assets/my%20image.png"), Some(Target::Asset("my image.png".into())));
        assert!(matches!(resolve(&s, "/a/plan-7f3a/runtime/slides.js"), Some(Target::Runtime(_))));
    }

    #[test]
    fn serves_nothing_else() {
        let s = served();
        assert!(resolve(&s, "/a/plan-7f3a/assets/absent.png").is_none());
        assert!(resolve(&s, "/a/plan-7f3a/assets/../artifact.toml").is_none());
        assert!(resolve(&s, "/a/plan-7f3a/%2e%2e/%2e%2e/secret").is_none());
        assert!(resolve(&s, "/a/plan-7f3a/logo.svg").is_none());
        assert!(resolve(&s, "/a/plan-7f3a/runtime/absent.js").is_none());
        assert!(resolve(&s, "/a/other-0000/index.html").is_none());
        assert!(resolve(&s, "/a/plan-7f3ab/index.html").is_none());
        assert!(resolve(&s, "/index.html").is_none());
        assert!(resolve(&s, "/C:/Windows/win.ini").is_none());
        assert!(resolve(&Served::default(), "/a//index.html").is_none());
    }

    #[test]
    fn decodes_percent_sequences() {
        assert_eq!(percent_decode("caf%C3%A9%20menu.png"), "café menu.png");
        assert_eq!(percent_decode("100%"), "100%");
        assert_eq!(percent_decode("%zz"), "%zz");
    }

    #[test]
    fn reads_what_the_page_says() {
        assert_eq!(parse_note("Hello"), Note::Message("Hello".into()));
        assert_eq!(parse_note("error: x is not defined (line 3)"), Note::Error("x is not defined (line 3)".into()));
        assert_eq!(parse_note("key:save"), Note::Key("save".into()));
        assert_eq!(parse_note("seen"), Note::Moved);
        assert_eq!(parse_note("data:sheet\n{}"), Note::Edit { page: None, edit: PageEdit::Data { id: "sheet".into(), json: "{}".into() } });
        assert_eq!(parse_note("edit:0\n<b>x</b>"), Note::Edit { page: None, edit: PageEdit::Block { index: 0, html: "<b>x</b>".into() } });
    }

    #[test]
    fn tells_whose_page_a_message_comes_from() {
        assert_eq!(page_id("/a/plan-7f3a/index.html").as_deref(), Some("plan-7f3a"));
        assert_eq!(page_id("/a/caf%C3%A9-0001/index.html").as_deref(), Some("café-0001"));
        assert_eq!(page_id("/index.html"), None);
        assert_eq!(page_id("/a//index.html"), None);
    }

    #[test]
    fn keeps_its_own_addresses() {
        assert!(is_own(&page_url("plan-7f3a")));
        assert!(is_own(&format!("{}a/plan-7f3a/index.html#suite", page_base())));
        assert!(!is_own("https://example.com/"));
        assert!(!is_own("file:///C:/Windows/win.ini"));
    }

    #[test]
    fn cuts_the_cdns_off() {
        assert!(csp(true).contains("https://cdn.jsdelivr.net"));
        assert!(!csp(false).contains("https:"));
        assert!(csp(false).contains("connect-src 'self'"));
    }
}
