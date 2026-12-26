//! A plugin's page in the system's web view: one per panel shown (and one for a draft's preview).
//!
//! Like the artifacts' preview (`crate::artifacts::preview`), the view is a native child of the window, made by a task
//! of its own between two updates, shown only when the frame draws it and hidden under a menu or a dialog. Unlike it,
//! the page is a plugin's: its files are served from a copy taken when the pane is made (nothing is read from the disk
//! at request time), under the plugin's own origin and content security policy, with the bridge (`bridge.js`) run
//! before its scripts. It may not navigate away nor open a window; what it sends comes back through [`WebPane::take`].
//! The app's shortcuts work while it has the keyboard (`crate::artifacts::web_keys`).

// (on Linux there is no web view: the pane says so, and what only the view uses goes unused)
#![cfg_attr(not(any(windows, target_os = "macos")), allow(dead_code))]

use std::cell::{Cell, RefCell};
use std::rc::Rc;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use gpui_kit::component::v_flex;
use gpui_kit::*;

use crate::ai::look;
use crate::app::Shell;
use crate::custom::plugins::{self, Files};
use crate::i18n::tr;
use crate::theme::Palette;

/// The bridge, run in every plugin page before its own scripts.
pub const BRIDGE: &str = include_str!("bridge.js");

/// How long what the app sends may wait for a page that started and never stops talking.
const SETTLE_WAIT: Duration = Duration::from_secs(2);

/// What the page or its view told the app.
#[derive(Clone, Debug, PartialEq)]
pub enum Inbound {
    /// A JSON-RPC message from the bridge.
    Message(String),
    /// An address the page tried to leave for (refused).
    Refused(String),
    /// A picture of the page (PNG; empty when none could be taken).
    Captured(Vec<u8>),
}

/// What a pane serves: the plugin's files and its policy.
#[derive(Default)]
struct Served {
    files: Files,
    csp: String,
}

pub struct WebPane {
    pub plugin: String,
    pub draft: bool,
    pub entry: String,
    served: Rc<RefCell<Served>>,
    inbox: Arc<Mutex<Vec<Inbound>>>,
    #[cfg(any(windows, target_os = "macos"))]
    view: Option<Entity<gpui_webview::WebView>>,
    #[cfg(any(windows, target_os = "macos"))]
    _context: Option<wry::WebContext>,
    /// Why the view could not be made.
    pub failure: Option<String>,
    making: bool,
    /// Whether the frame being built draws the page.
    wanted: bool,
    /// Whether it draws something in the page's place, under a menu or a dialog.
    covered: bool,
    /// Whether the page waits for the keyboard (see `crate::artifacts::web_keys`).
    keyboard: Rc<Cell<bool>>,
    /// When the page's bridge said it started (`ui/notifications/initialized`).
    pub ready: Option<Instant>,
    /// The page has what it asked for as it started: what the app sends goes to it at once.
    settled: bool,
    /// The app's messages for the page, sent once it is settled.
    outbox: Vec<String>,
    /// The theme and language the page was last given.
    pub given: Option<(bool, crate::i18n::Lang)>,
    /// When the page was asked whether it answers (none once it has), and when it last did.
    pub pinged: Option<Instant>,
    pub ponged: Instant,
    pub made_at: Option<Instant>,
}

impl WebPane {
    pub fn new(plugin: &str, draft: bool, entry: &str, files: Files, csp: String) -> Self {
        Self {
            plugin: plugin.to_string(),
            draft,
            entry: entry.to_string(),
            served: Rc::new(RefCell::new(Served { files, csp })),
            inbox: Arc::new(Mutex::new(Vec::new())),
            #[cfg(any(windows, target_os = "macos"))]
            view: None,
            #[cfg(any(windows, target_os = "macos"))]
            _context: None,
            failure: None,
            making: false,
            wanted: false,
            covered: false,
            keyboard: Rc::default(),
            ready: None,
            settled: false,
            outbox: Vec::new(),
            given: None,
            pinged: None,
            ponged: Instant::now(),
            made_at: None,
        }
    }

    /// The page's address.
    pub fn url(&self) -> String {
        format!("{}/{}", plugins::origin(&self.plugin, self.draft), self.entry)
    }

    /// Whether the page runs in the system's web view.
    pub fn live(&self) -> bool {
        cfg!(any(windows, target_os = "macos")) && self.failure.is_none()
    }

    /// New files (a draft written again): served from now on, and the page loads again.
    pub fn reload_with(&mut self, files: Files, csp: String, cx: &mut App) {
        *self.served.borrow_mut() = Served { files, csp };
        self.ready = None;
        self.settled = false;
        self.given = None;
        #[cfg(any(windows, target_os = "macos"))]
        if let Some(view) = &self.view {
            let _ = view.read(cx).raw().load_url(&self.url());
        }
        #[cfg(not(any(windows, target_os = "macos")))]
        let _ = cx;
    }

    /// The page's bridge started (again, when the page loaded itself again).
    pub fn started(&mut self) {
        self.ready = Some(Instant::now());
        self.settled = false;
        self.ponged = Instant::now();
        self.pinged = None;
    }

    /// Sends a message of the app's own (a command, a tool's call, the theme): now when the page is settled, else once
    /// it is.
    pub fn send(&mut self, message: String, cx: &mut App) {
        if self.settled {
            self.eval(&message, cx);
        } else {
            self.outbox.push(message);
        }
    }

    /// Answers a request of the page, at once: it says it is ready only after the answer to its first one.
    pub fn answer(&self, message: &str, cx: &mut App) {
        self.eval(message, cx);
    }

    /// Sends what waited, once the page may have it. `quiet`: the page sent nothing since the last look.
    pub fn settle(&mut self, quiet: bool, cx: &mut App) {
        if !self.settled && self.may_settle(quiet) {
            self.settled = true;
            for m in std::mem::take(&mut self.outbox) {
                self.eval(&m, cx);
            }
        }
    }

    /// Whether the page started and asks for nothing more. A tool's call that came before the page has read what it
    /// keeps would write over it.
    pub fn may_settle(&self, quiet: bool) -> bool {
        self.ready.is_some_and(|t| quiet || t.elapsed() > SETTLE_WAIT)
    }

    fn eval(&self, message: &str, cx: &mut App) {
        #[cfg(any(windows, target_os = "macos"))]
        if let Some(view) = &self.view
            && let Err(e) = view.read(cx).raw().evaluate_script(&format!("window.__bodyshellReceive && window.__bodyshellReceive({message});"))
        {
            log::warn!("plugin {}: a message did not reach its page: {e}", self.plugin);
        }
        #[cfg(not(any(windows, target_os = "macos")))]
        let _ = (message, cx);
    }

    /// What the page sent since the last call.
    pub fn take(&self) -> Vec<Inbound> {
        std::mem::take(&mut *self.inbox.lock().unwrap_or_else(|e| e.into_inner()))
    }

    pub fn begin_frame(&mut self) {
        self.wanted = false;
        self.covered = false;
    }

    /// Shows the view when the frame drew it, hides it otherwise.
    pub fn end_frame(&mut self, window: &Window, cx: &mut App) {
        #[cfg(any(windows, target_os = "macos"))]
        if let Some(view) = &self.view {
            crate::artifacts::web_keys::settle(view, self.wanted, self.covered, &self.keyboard, window, cx);
        }
        #[cfg(not(any(windows, target_os = "macos")))]
        let _ = (window, cx);
    }

    /// Whether the view shows now.
    pub fn shows(&self, cx: &App) -> bool {
        #[cfg(any(windows, target_os = "macos"))]
        if let Some(view) = &self.view {
            return view.read(cx).visible();
        }
        let _ = cx;
        false
    }

    /// Asks the view for a picture of the page; it comes back as [`Inbound::Captured`]. Whether it was asked.
    pub fn capture(&self, cx: &App) -> bool {
        #[cfg(windows)]
        if let Some(view) = &self.view {
            use wry::WebViewExtWindows as _;
            let webview = view.read(cx).raw().webview();
            let inbox = self.inbox.clone();
            return crate::artifacts::preview::capture_png(&webview, move |png| inbox.lock().unwrap_or_else(|e| e.into_inner()).push(Inbound::Captured(png))).is_ok();
        }
        let _ = cx;
        false
    }

    /// The pane, filling the room it is given. `covered`: something GPUI draws lies over it, so the view hides.
    pub fn element(&mut self, key: &str, p: &Palette, covered: bool, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
        #[cfg(any(windows, target_os = "macos"))]
        {
            if self.view.is_none() && self.failure.is_none() {
                // (under Windows, a page takes the keyboard as it opens)
                self.keyboard.set(cfg!(windows));
                if !self.making {
                    self.start_making(key, p, window, cx);
                }
            }
            if let Some(view) = &self.view {
                if covered {
                    self.covered = true;
                    return stand_in(p, tr("Hidden while the menu is open"));
                }
                self.wanted = true;
                return div().size_full().child(view.clone()).into_any_element();
            }
            if self.making {
                return stand_in(p, tr("Opening the plugin…"));
            }
        }
        let _ = (key, covered, window, cx);
        let why = match &self.failure {
            Some(e) if cfg!(any(windows, target_os = "macos")) => crate::i18n::tr_with("The system's web view could not open ({e}).", &[("e", e)]),
            _ => tr("Plugins run in the system's web view, which this system does not have (Windows and macOS have one).").to_string(),
        };
        stand_in(p, why)
    }

    /// Makes the view now (a tool called while its panel is not shown): it stays hidden until a frame draws it.
    pub fn make_hidden(&mut self, key: &str, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) {
        #[cfg(any(windows, target_os = "macos"))]
        if self.view.is_none() && self.failure.is_none() && !self.making {
            self.start_making(key, p, window, cx);
        }
        #[cfg(not(any(windows, target_os = "macos")))]
        {
            let _ = (key, p, window, cx);
            self.failure.get_or_insert_with(|| "no web view on this system".into());
        }
    }

    #[cfg(any(windows, target_os = "macos"))]
    fn start_making(&mut self, key: &str, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) {
        use crate::artifacts::preview::Parent;
        use wry::raw_window_handle::HasWindowHandle;
        let parent = match HasWindowHandle::window_handle(window) {
            Ok(handle) => Parent(handle.as_raw()),
            Err(e) => {
                self.failure = Some(e.to_string());
                return;
            }
        };
        self.making = true;
        let (served, inbox) = (self.served.clone(), self.inbox.clone());
        let (scheme, url, draft, dark) = (plugins::scheme(&self.plugin, self.draft), self.url(), self.draft, p.dark);
        let background = page_background(p);
        #[cfg(windows)]
        let keyboard = self.keyboard.clone();
        let target = Window::window_handle(window);
        let key = key.to_string();
        cx.spawn(async move |this, cx| {
            // (between two updates: WebView2's own message loop finds nothing borrowed)
            let made = make_view(&parent, served, inbox, &scheme, &url, draft, dark, background);
            #[cfg(windows)]
            if let Ok((view, _)) = &made {
                crate::artifacts::web_keys::follow(view, target, &this, &keyboard, cx);
            }
            let _ = cx.update_window(target, |_, window, cx| {
                let _ = this.update(cx, |shell, cx| {
                    if let Some(pane) = shell.plugins.panes.get_mut(&key) {
                        pane.attach(made, window, cx);
                    }
                    cx.notify();
                });
            });
        })
        .detach();
    }

    #[cfg(any(windows, target_os = "macos"))]
    fn attach(&mut self, made: Result<(wry::WebView, wry::WebContext), String>, window: &mut Window, cx: &mut App) {
        self.making = false;
        match made {
            Ok((webview, context)) => {
                #[cfg(windows)]
                crate::artifacts::preview::fit_scale(&webview, window);
                self.view = Some(cx.new(|cx| gpui_webview::WebView::new(webview, window, cx)));
                self._context = Some(context);
                self.made_at = Some(Instant::now());
                self.ponged = Instant::now();
            }
            Err(e) => {
                log::warn!("plugin {}: no web view: {e}", self.plugin);
                self.failure = Some(e);
            }
        }
    }
}

/// The page's background while it loads and under its own (opaque: the content card's colour over the window's).
fn page_background(p: &Palette) -> (u8, u8, u8, u8) {
    let c = crate::theme::hex_of(p.window_opaque);
    ((c >> 16) as u8, (c >> 8) as u8, c as u8, 255)
}

fn stand_in(p: &Palette, text: impl Into<SharedString>) -> AnyElement {
    v_flex().size_full().items_center().justify_center().px_8().bg(p.tile_bg).child(look::meta(p, text.into())).into_any_element()
}

/// The plugins' web views keep their data (their origins' storage) apart from the artifacts', the drafts' in a
/// folder of their own that a new run empties.
#[cfg(any(windows, target_os = "macos"))]
fn data_dir(draft: bool) -> Option<std::path::PathBuf> {
    dirs::data_local_dir().map(|d| d.join(crate::settings::APP_DIR).join(if draft { "webview-plugin-drafts" } else { "webview-plugins" }))
}

/// Empties the drafts' web data (at start): a draft's storage never outlives the run.
pub fn forget_drafts_data() {
    #[cfg(any(windows, target_os = "macos"))]
    if let Some(dir) = data_dir(true) {
        let _ = std::fs::remove_dir_all(dir);
    }
}

#[cfg(any(windows, target_os = "macos"))]
#[allow(clippy::too_many_arguments)]
fn make_view(
    parent: &crate::artifacts::preview::Parent,
    served: Rc<RefCell<Served>>,
    inbox: Arc<Mutex<Vec<Inbound>>>,
    scheme: &str,
    url: &str,
    draft: bool,
    dark: bool,
    background: (u8, u8, u8, u8),
) -> Result<(wry::WebView, wry::WebContext), String> {
    let (inbox_ipc, inbox_nav, inbox_new) = (inbox.clone(), inbox.clone(), inbox);
    let mut context = wry::WebContext::new(data_dir(draft));
    let own = format!("{}/", url.rsplit_once('/').map_or(url, |(o, _)| o));
    let own_nav = own.clone();
    let own_ipc = own.clone();
    let nowhere = wry::Rect { position: wry::dpi::LogicalPosition::new(0.0, 0.0).into(), size: wry::dpi::LogicalSize::new(0.0, 0.0).into() };
    let builder = wry::WebViewBuilder::new_with_web_context(&mut context)
        .with_bounds(nowhere)
        // (asked for as it is made, the keyboard is refused in a minimized window, and there is no view at all)
        .with_focused(false)
        .with_background_color(background)
        .with_initialization_script(BRIDGE)
        .with_custom_protocol(scheme.to_string(), move |_, request| respond(&served.borrow(), request.uri().path()))
        .with_ipc_handler(move |request| {
            // (only the plugin's own pages speak to the bridge)
            if request.uri().to_string().starts_with(&own_ipc) {
                inbox_ipc.lock().unwrap_or_else(|e| e.into_inner()).push(Inbound::Message(request.body().clone()));
            }
        })
        .with_navigation_handler(move |to| {
            if to.starts_with(&own_nav) || to == "about:blank" {
                true
            } else {
                inbox_nav.lock().unwrap_or_else(|e| e.into_inner()).push(Inbound::Refused(to));
                false
            }
        })
        .with_new_window_req_handler(move |to, _| {
            inbox_new.lock().unwrap_or_else(|e| e.into_inner()).push(Inbound::Refused(to));
            wry::NewWindowResponse::Deny
        })
        .with_download_started_handler(|_, _| false)
        // files dropped on a plugin's page are not opened by the view
        .with_drag_drop_handler(|_| true)
        .with_url(url);
    #[cfg(windows)]
    let builder = {
        use wry::WebViewBuilderExtWindows as _;
        builder.with_theme(if dark { wry::Theme::Dark } else { wry::Theme::Light })
    };
    #[cfg(not(windows))]
    let _ = dark;
    let webview = builder.build_as_child(parent).map_err(|e| e.to_string())?;
    Ok((webview, context))
}

/// Answers a request of the plugin's protocol: one of its files, under its policy; nothing else.
#[cfg(any(windows, target_os = "macos"))]
fn respond(served: &Served, path: &str) -> wry::http::Response<std::borrow::Cow<'static, [u8]>> {
    use std::borrow::Cow;
    use wry::http::Response;
    let builder = Response::builder()
        .header("Content-Security-Policy", served.csp.clone())
        .header("Cache-Control", "no-store")
        .header("X-Content-Type-Options", "nosniff")
        .header("Cross-Origin-Opener-Policy", "same-origin")
        .header("Referrer-Policy", "no-referrer");
    let response = match plugins::resolve(&served.files, path) {
        Some((rel, text)) => builder.status(200).header("Content-Type", plugins::mime_for(rel)).body(Cow::Owned(text.as_bytes().to_vec())),
        None => builder.status(404).header("Content-Type", "text/plain; charset=utf-8").body(Cow::Borrowed(&b"Not found"[..])),
    };
    response.unwrap_or_else(|_| Response::new(Cow::Borrowed(&[][..])))
}
