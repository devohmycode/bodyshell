//! The window: a title bar the app draws itself, a navigation pane that folds to its icons, and the page chosen in
//! it, resting on the window's glass beside a hairline seam (or set in a card, when a theme folder's style asks
//! for one: `page_card`). It also keeps the window in step with the appearance settings (its material, its light or
//! dark frame).

use std::rc::Rc;
use std::time::Duration;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::input::{InputEvent, InputState};
// @bodyshell:if gallery
use gpui_kit::component::input::TextareaState;
// @bodyshell:end
use gpui_kit::component::scroll::Scrollbar;
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::chrome;
use crate::command_palette::{self, CommandPalette};
use crate::controls::{self, ButtonKind, ContextMenuExt as _, MenuItem};
use crate::custom::{self, SafeReason, changes};
use crate::custom::keys::{Action, Chord};
use crate::pages;
use crate::settings::{self, BackdropPref, Settings, ThemePref};
use crate::theme::{self, Palette};
use crate::i18n::{tr, tr_key, tr_with};

/// Width of the navigation pane folded to its icons (open, it is the style's `sidebar_width`).
const NAV_W_FOLDED: f32 = 52.;

/// The pages of the navigation pane. To add one: a variant here, its title and icon below, its place in
/// [`Page::GROUPS`] or [`Page::FOOTER`], and its body in [`Shell::page_body`].
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Page {
    Home,
    // @bodyshell:if gallery
    Components,
    Glass,
    // @bodyshell:end
    // @bodyshell:if agents
    Chat,
    Orchestration,
    Compare,
    Browser,
    Artifacts,
    Providers,
    Plugins,
    // @bodyshell:end
    Appearance,
    About,
    // @bodyshell:if agents
    /// A panel of a plugin, by its key (`plugin:<plugin>/<panel>`): drawn by the plugin's own page (`crate::plugins`).
    Plugin(&'static str),
    // @bodyshell:end
}

/// How a page is laid out in its card.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum PageLayout {
    /// A column of cards at reading width, that scrolls.
    Column,
    /// The same, wider: for tables, charts and side-by-side columns.
    Wide,
    /// The page fills the card and lays itself out (a conversation with its composer, a browser, an editor).
    Full,
}

impl Page {
    /// The pages at the top of the pane, in groups under a heading: each group's id (for `layout.json`), heading and
    /// pages. The user layer may reorder, regroup and hide them (`custom::layout`).
    pub const GROUPS: &'static [(&'static str, &'static str, &'static [Page])] = &[
        ("application", tr_key("Application"), &[Page::Home]),
        // @bodyshell:if gallery
        ("components", tr_key("Components"), &[Page::Components, Page::Glass]),
        // @bodyshell:end
        // @bodyshell:if agents
        ("agents", tr_key("AI agents"), &[Page::Chat, Page::Orchestration, Page::Compare, Page::Browser, Page::Artifacts, Page::Providers, Page::Plugins]),
        // @bodyshell:end
    ];
    /// The pages kept at its foot.
    pub const FOOTER: [Page; 2] = [Page::Appearance, Page::About];
    /// Every page, in the pane's order.
    pub const ALL: &'static [Page] = &[
        Page::Home,
        // @bodyshell:if gallery
        Page::Components,
        Page::Glass,
        // @bodyshell:end
        // @bodyshell:if agents
        Page::Chat,
        Page::Orchestration,
        Page::Compare,
        Page::Browser,
        Page::Artifacts,
        Page::Providers,
        Page::Plugins,
        // @bodyshell:end
        Page::Appearance,
        Page::About,
    ];

    /// The page's id in the user layer's files (`layout.json`, `keybindings.json`) and for agents.
    pub fn id(self) -> &'static str {
        match self {
            Page::Home => "home",
            // @bodyshell:if gallery
            Page::Components => "components",
            Page::Glass => "glass",
            // @bodyshell:end
            // @bodyshell:if agents
            Page::Chat => "chat",
            Page::Orchestration => "orchestration",
            Page::Compare => "compare",
            Page::Browser => "browser",
            Page::Artifacts => "artifacts",
            Page::Providers => "providers",
            Page::Plugins => "plugins",
            // @bodyshell:end
            Page::Appearance => "appearance",
            Page::About => "about",
            // @bodyshell:if agents
            Page::Plugin(key) => key,
            // @bodyshell:end
        }
    }

    /// A page by its id: a built-in page, or a panel of a plugin that runs.
    pub fn from_id(id: &str) -> Option<Page> {
        // @bodyshell:if agents
        if id.starts_with("plugin:") {
            return crate::custom::plugins::panel(id).map(|p| Page::Plugin(p.key));
        }
        // @bodyshell:end
        Page::ALL.iter().copied().find(|p| p.id() == id)
    }

    // @bodyshell:if agents
    /// The panels of the plugins that run, as pages.
    pub fn plugin_pages() -> Vec<Page> {
        crate::custom::plugins::panels().into_iter().map(|p| Page::Plugin(p.key)).collect()
    }
    // @bodyshell:end

    /// The page's title in English, as the code writes it (the key of its translations and of the layer's labels).
    pub fn title_en(self) -> &'static str {
        match self {
            Page::Home => tr_key("Home"),
            // @bodyshell:if gallery
            Page::Components => tr_key("Components"),
            Page::Glass => tr_key("Frosted glass"),
            // @bodyshell:end
            // @bodyshell:if agents
            Page::Chat => tr_key("Conversation"),
            Page::Orchestration => tr_key("Orchestration"),
            Page::Compare => tr_key("Comparison"),
            Page::Browser => tr_key("Browser"),
            Page::Artifacts => tr_key("Artifacts"),
            Page::Providers => tr_key("Providers"),
            Page::Plugins => tr_key("Plugins"),
            // @bodyshell:end
            Page::Appearance => tr_key("Appearance"),
            Page::About => tr_key("About"),
            // @bodyshell:if agents
            Page::Plugin(key) => crate::custom::plugins::panel(key).map_or(key, |p| p.title_en),
            // @bodyshell:end
        }
    }

    pub fn title(self) -> &'static str {
        // @bodyshell:if agents
        // (a plugin's words come from its own locales)
        if let Page::Plugin(key) = self {
            return crate::custom::plugins::panel(key).map_or(key, |p| match crate::i18n::lang() {
                crate::i18n::Lang::En => p.title_en,
                crate::i18n::Lang::Fr => p.title_fr,
            });
        }
        // @bodyshell:end
        tr(self.title_en())
    }

    pub fn icon(self) -> L {
        match self {
            Page::Home => L::House,
            // @bodyshell:if gallery
            Page::Components => L::LayoutGrid,
            Page::Glass => L::Blend,
            // @bodyshell:end
            // @bodyshell:if agents
            Page::Chat => L::MessageSquare,
            Page::Orchestration => L::Network,
            Page::Compare => L::Scale,
            Page::Browser => L::Globe,
            Page::Artifacts => L::FileText,
            Page::Providers => L::Gauge,
            Page::Plugins => L::Puzzle,
            // @bodyshell:end
            Page::Appearance => L::Palette,
            Page::About => L::Info,
            // @bodyshell:if agents
            Page::Plugin(key) => crate::plugins::icon(crate::custom::plugins::panel(key).map_or("puzzle", |p| p.icon)),
            // @bodyshell:end
        }
    }

    pub fn layout(self) -> PageLayout {
        match self {
            // @bodyshell:if agents
            Page::Chat | Page::Browser | Page::Artifacts | Page::Plugin(_) => PageLayout::Full,
            Page::Orchestration | Page::Compare | Page::Providers => PageLayout::Wide,
            // @bodyshell:end
            _ => PageLayout::Column,
        }
    }
}

/// The material GPUI is asked for, for a setting.
///
/// On Windows, `gpui_ce_windows` creates DirectComposition windows with `WS_EX_NOREDIRECTIONBITMAP`,
/// which prevents `DWMWA_SYSTEMBACKDROP_TYPE` (Mica / Mica Alt) from painting. Instead, the template
/// renders an authentic desktop-anchored blurred wallpaper Mica surface inside an opaque window
/// (`crate::mica::MicaBackdrop`), so only `Acrylic` asks the OS for live blur-behind.
pub fn material_of(backdrop: BackdropPref) -> WindowBackgroundAppearance {
    if backdrop == BackdropPref::Solid {
        return WindowBackgroundAppearance::Opaque;
    }
    if !cfg!(windows) {
        // macOS has one material, its blur, which stands in for the three (Linux gets an opaque window: see
        // `theme::window_material`)
        return WindowBackgroundAppearance::Blurred;
    }
    match backdrop {
        BackdropPref::Mica | BackdropPref::MicaAlt | BackdropPref::Solid => WindowBackgroundAppearance::Opaque,
        BackdropPref::Acrylic => WindowBackgroundAppearance::Blurred,
    }
}

// @bodyshell:if gallery
/// What the Components page shows and changes: nothing here is kept between runs.
pub struct Demo {
    pub switch_on: bool,
    pub checked: bool,
    /// The two check boxes under the mixed one.
    pub parts: [bool; 2],
    pub radio: usize,
    pub choice: usize,
    pub level: u8,
    pub clicks: u32,
    pub last_action: SharedString,
    /// Whether the private text of the Glass page is blurred.
    pub private: bool,
    pub tab: usize,
    pub list: controls::Selection,
    pub sort: Option<controls::Sort>,
    pub row: Option<usize>,
    /// The folders of the tree that are closed, and the file chosen in it.
    pub closed: std::collections::HashSet<String>,
    pub file: Option<String>,
    /// Whether the pretend task of the spinner and the progress bar runs.
    pub working: bool,
    /// The setting the menu ticks.
    pub wrap: bool,
    /// Whether the plain dialog (not the confirm one) is open.
    pub notice_open: bool,
    /// What becomes of the replaced files, by its place in the group with details.
    pub replaced: usize,
    /// Whether the dialog with an option is open, and what is ticked in it.
    pub deleting: bool,
    pub with_copies: bool,
}

impl Default for Demo {
    fn default() -> Self {
        Self {
            switch_on: true,
            checked: true,
            parts: [true, false],
            radio: 0,
            choice: 1,
            level: 40,
            clicks: 0,
            last_action: tr("No action yet").into(),
            private: true,
            tab: 0,
            list: controls::Selection::single(0),
            sort: None,
            row: None,
            closed: ["src/pages/".to_string()].into(),
            file: Some("src/app.rs".into()),
            working: true,
            wrap: true,
            notice_open: false,
            replaced: 0,
            deleting: false,
            with_copies: false,
        }
    }
}

impl Demo {
    /// Opens or closes a folder of the tree.
    pub fn fold(&mut self, folder: &str) {
        if !self.closed.remove(folder) {
            self.closed.insert(folder.to_string());
        }
    }
}
// @bodyshell:end

/// An agent's change waiting for the person: shown on an island with Keep and Undo.
pub struct Review {
    pub id: u32,
    pub summary: String,
    pub author: String,
    /// How many other agent changes wait with it (Keep keeps them all).
    pub more: usize,
    /// When a risky change undoes itself, unless kept.
    pub deadline: Option<std::time::Instant>,
}

/// How long a risky change of an agent waits to be kept before it undoes itself.
pub const RISKY_WAIT: Duration = Duration::from_secs(15);

pub struct Shell {
    pub page: Page,
    // @bodyshell:if gallery
    pub demo: Demo,
    /// The text fields of the Components page: a name, a disabled one, a password, a text area.
    pub name_input: Entity<InputState>,
    pub locked_input: Entity<InputState>,
    pub password_input: Entity<InputState>,
    pub notes_input: Entity<TextareaState>,
    // @bodyshell:end
    /// The tab of the Appearance page on show, and whether its "Fine settings" are unfolded.
    pub look_tab: pages::appearance::Tab,
    pub fine_look: bool,
    /// Whether the person is being asked if the appearance goes back to its default.
    pub restoring_look: bool,
    /// The shortcut being chosen on its Shortcuts tab.
    pub shortcuts: pages::shortcuts::ShortcutsState,
    /// The command palette, over the page while it is open.
    pub commands: CommandPalette,
    /// The `#RRGGBB` field of the Appearance page.
    pub hex_input: Entity<InputState>,
    pub dialog_open: bool,
    // @bodyshell:if agents
    /// What the "AI agents" pages show and change.
    pub ai: pages::agents::AiDemo,
    pub replay: crate::replay::Replay,
    pub replay_focus: FocusHandle,
    /// The artifacts: the gallery, the one open, its preview (kept on the disk).
    pub artifacts: crate::artifacts::state::ArtifactsState,
    // @bodyshell:end
    /// The fonts installed on the PC, read once.
    pub fonts: Vec<SharedString>,
    /// The window's own focus, taken when nothing else has it (see `render`).
    focus: FocusHandle,
    /// The page's: it holds the focus of a control that is gone, and Tab goes on from there.
    page_focus: FocusHandle,
    scroll: ScrollHandle,
    /// Independent animation IDs keep a page change from replaying a completed fold and vice versa.
    generation: usize,
    fold_generation: usize,
    /// The pane's width before its last fold, where the animation starts.
    nav_from: f32,
    mica_backdrop: crate::mica::MicaBackdrop,
    applied_backdrop: Option<BackdropPref>,
    applied_frame: Option<(bool, WindowAppearance)>,
    /// The language the fields' hints were last written in.
    applied_lang: crate::i18n::Lang,
    /// Why the user layer is off for this run, if it is (and whether the person closed the note saying so).
    pub safe: Option<SafeReason>,
    pub safe_note_closed: bool,
    /// The journal of the user layer, newest first, as last read; the agent change waiting for the person, if one does.
    pub history: Vec<changes::Entry>,
    pub review: Option<Review>,
    /// Why the last undo asked for in the app could not be done.
    pub undo_note: Option<String>,
    // @bodyshell:if agents
    /// The plugins: their pages, their consents, the MCP server's requests (`crate::plugins`).
    pub plugins: crate::plugins::Host,
    // @bodyshell:end
    /// The fingerprints of the user layer's files and of its journal when they were last read.
    layer_stamp: u64,
    journal_stamp: u64,
    _subscriptions: Vec<Subscription>,
}

impl Shell {
    pub fn new(window: &mut Window, cx: &mut Context<Self>, safe: Option<SafeReason>) -> Self {
        // @bodyshell:if gallery
        let name_input = cx.new(|cx| InputState::new(window, cx).placeholder(tr("Your first name")));
        let locked_input = cx.new(|cx| InputState::new(window, cx).placeholder(tr("Set by your organisation")));
        let password_input = cx.new(|cx| InputState::new(window, cx).masked(true).placeholder(tr("At least 8 characters")));
        let notes_input = cx.new(|cx| TextareaState::new(window, cx).auto_grow(2, 6).placeholder(tr("A few lines about you")));
        // @bodyshell:end
        let hex_input = cx.new(|cx| InputState::new(window, cx).placeholder("#RRGGBB"));
        let mut subscriptions = vec![
            // Enter in the colour field applies it
            cx.subscribe_in(&hex_input, window, |this: &mut Self, _, event: &InputEvent, _, cx| {
                if matches!(event, InputEvent::PressEnter { .. }) {
                    this.apply_hex(cx);
                }
            }),
            // @bodyshell:if gallery
            // the greeting follows the name as it is typed
            cx.subscribe_in(&name_input, window, |_: &mut Self, _, event: &InputEvent, _, cx| {
                if matches!(event, InputEvent::Change) {
                    cx.notify();
                }
            }),
            // @bodyshell:end
            // The system's light / dark switch reaches the window as an event only; nothing else redraws it.
            cx.observe_window_appearance(window, |_: &mut Self, window, cx| {
                settings::apply_component_theme(cx);
                window.refresh();
                cx.notify();
            }),
            // Persist window placement (maximized/windowed + restored rect) and keep desktop-anchored Mica aligned.
            cx.observe_window_bounds(window, |this: &mut Self, window, cx| {
                if let Some(saved) = settings::SavedWindow::from_window_bounds(window.window_bounds()) {
                    settings::update_window(cx, saved, false);
                }
                if matches!(this.applied_backdrop, Some(BackdropPref::Mica | BackdropPref::MicaAlt)) {
                    cx.notify();
                }
            }),
            cx.observe_global::<Settings>(|_, cx| cx.notify()),
            // A control that leaves the screen with the focus gives it to the row next to its own, or to the page: its keys,
            // the shortcuts among them, would go nowhere.
            cx.on_focus_lost(window, |this: &mut Self, window, cx| controls::focus_lost(&this.page_focus, window, cx)),
        ];
        // Flush final window placement synchronously when the window closes cleanly.
        window.on_window_should_close(cx, |window, cx| {
            // (closed as soon as it opens, the app has not failed to start)
            custom::started();
            if let Some(saved) = settings::SavedWindow::from_window_bounds(window.window_bounds()) {
                settings::update_window(cx, saved, true);
            }
            true
        });
        // @bodyshell:if agents
        let (ai, ai_subscriptions) = pages::agents::AiDemo::new(window, cx);
        let (artifacts, artifact_subscriptions) = crate::artifacts::state::ArtifactsState::new(window, cx);
        subscriptions.extend(ai_subscriptions);
        subscriptions.extend(artifact_subscriptions);
        pages::agents::AiDemo::start_ticker(Window::window_handle(window), cx);
        // @bodyshell:end
        let (commands, commands_subscription) = CommandPalette::new(window, cx);
        subscriptions.push(commands_subscription);
        // (before the keys of the components and of the text fields: a shortcut being chosen takes any of them)
        let shell = cx.entity().downgrade();
        subscriptions.push(cx.intercept_keystrokes(move |ev, _, cx| {
            if shell.update(cx, |this, cx| pages::shortcuts::capture(this, &ev.keystroke, cx)).unwrap_or(false) {
                cx.stop_propagation();
            }
        }));
        Self::start_layer_watch(Window::window_handle(window), cx);
        let nav_from = if settings::get(cx).sidebar_collapsed { NAV_W_FOLDED } else { theme::nav_width() };
        let history = custom::base().map(|b| changes::list(&b)).unwrap_or_default();
        let mut shell = Self {
            page: custom::current().layout.start,
            // @bodyshell:if gallery
            demo: Demo::default(),
            name_input,
            locked_input,
            password_input,
            notes_input,
            // @bodyshell:end
            look_tab: Default::default(),
            fine_look: false,
            restoring_look: false,
            shortcuts: Default::default(),
            commands,
            hex_input,
            dialog_open: false,
            // @bodyshell:if agents
            ai,
            replay: Default::default(),
            replay_focus: cx.focus_handle(),
            artifacts,
            // @bodyshell:end
            fonts: installed_fonts(cx),
            focus: cx.focus_handle(),
            page_focus: cx.focus_handle(),
            scroll: ScrollHandle::new(),
            generation: 0,
            fold_generation: 0,
            nav_from,
            mica_backdrop: crate::mica::MicaBackdrop::default(),
            applied_backdrop: None,
            applied_frame: None,
            applied_lang: crate::i18n::lang(),
            safe,
            safe_note_closed: false,
            history,
            review: None,
            undo_note: None,
            // @bodyshell:if agents
            plugins: crate::plugins::Host::new(),
            // @bodyshell:end
            layer_stamp: custom::base().map(|b| custom::stamp(&b)).unwrap_or_default(),
            journal_stamp: custom::base().map(|b| custom::journal_stamp(&b)).unwrap_or_default(),
            _subscriptions: subscriptions,
        };
        shell.find_review();
        shell
    }

    /// Follows the user layer's files, the settings and the journal (an agent may change them through the MCP server,
    /// or the person by hand): read again when they change. Undoes a risky agent change that was not kept in time.
    fn start_layer_watch(window: AnyWindowHandle, cx: &mut Context<Self>) {
        cx.spawn(async move |this, cx| {
            let started = std::time::Instant::now();
            let mut marked_started = false;
            let (mut minimized, mut counting) = (false, false);
            loop {
                let every = if minimized && !counting { Duration::from_secs(3) } else { Duration::from_millis(500) };
                cx.background_executor().timer(every).await;
                // the window has drawn for a while: the start finished (see `custom::start`)
                if !marked_started && started.elapsed() > Duration::from_secs(2) {
                    marked_started = true;
                    custom::started();
                }
                // (a dozen files looked at, and the plugins': not on the interface's thread)
                let stamp = cx.background_executor().spawn(async { custom::base().map(|b| custom::stamp(&b)).unwrap_or_default() }).await;
                let alive = cx.update_window(window, |_, window, cx| {
                    minimized = crate::platform::is_minimized(window);
                    let _ = this.update(cx, |this, cx| {
                        if stamp != this.layer_stamp {
                            this.read_layer(false, cx);
                        }
                        if let Some(review) = &this.review {
                            match review.deadline {
                                Some(at) if std::time::Instant::now() >= at => {
                                    let id = review.id;
                                    this.undo_entry(id, cx);
                                }
                                // (the countdown on the island)
                                Some(_) => cx.notify(),
                                None => {}
                            }
                        }
                        counting = this.review.as_ref().is_some_and(|r| r.deadline.is_some());
                    });
                });
                if alive.is_err() {
                    break;
                }
            }
        })
        .detach();
    }

    /// Reads the user layer, the settings and the journal again, and redraws.
    pub fn sync_layer(&mut self, cx: &mut Context<Self>) {
        self.read_layer(true, cx);
    }

    /// The same; the journal only when it changed, unless `all` (a slider in Appearance saves the settings several times a
    /// second: the journal's 200 entries are not read each time).
    fn read_layer(&mut self, all: bool, cx: &mut Context<Self>) {
        let base = custom::base();
        self.layer_stamp = base.as_deref().map(custom::stamp).unwrap_or_default();
        custom::reload();
        settings::reload_from_disk(cx);
        // (the layer's font and shapes reach the components' own theme)
        settings::apply_component_theme(cx);
        // @bodyshell:if agents
        // (the plugins' pages follow: closed when their plugin changed, a draft's preview reloaded)
        self.sync_plugins(cx);
        // @bodyshell:end
        let journal = base.as_deref().map(custom::journal_stamp).unwrap_or_default();
        if all || journal != self.journal_stamp {
            self.journal_stamp = journal;
            self.history = base.as_deref().map(changes::list).unwrap_or_default();
            self.find_review();
        }
        cx.refresh_windows();
        cx.notify();
    }

    /// The newest agent change waiting for the person, kept on the island (with its countdown, if it is risky and
    /// new).
    fn find_review(&mut self) {
        let pending: Vec<&changes::Entry> = self.history.iter().filter(|e| e.by_agent && e.status == changes::Status::Pending).collect();
        let Some(newest) = pending.first() else {
            self.review = None;
            return;
        };
        if self.review.as_ref().is_some_and(|r| r.id == newest.id) {
            if let Some(r) = &mut self.review {
                r.more = pending.len() - 1;
            }
            return;
        }
        let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
        // (a risky change found long after it was made, at a start, waits for the person without a countdown)
        let fresh = now.saturating_sub(newest.time) < 60;
        self.review = Some(Review {
            id: newest.id,
            summary: newest.summary.clone(),
            author: newest.author.clone(),
            more: pending.len() - 1,
            deadline: (newest.risky && fresh).then(|| std::time::Instant::now() + RISKY_WAIT),
        });
    }

    /// Keeps the agent changes waiting for the person: all of them, or one.
    pub fn keep_pending(&mut self, only: Option<u32>, cx: &mut Context<Self>) {
        if let Some(base) = custom::base() {
            for e in self.history.iter().filter(|e| e.status == changes::Status::Pending && only.is_none_or(|id| id == e.id)) {
                if let Err(err) = changes::set_status(&base, e.id, changes::Status::Kept) {
                    log::warn!("custom: could not keep change {}: {err}", e.id);
                }
            }
        }
        self.review = None;
        self.sync_layer(cx);
    }

    /// Undoes a change of the journal, for the person; says why when it cannot be done.
    pub fn undo_entry(&mut self, id: u32, cx: &mut Context<Self>) {
        let Some(base) = custom::base() else { return };
        // (a setting that waits to be saved goes in the file first: saved after the undo, it would put the change back)
        settings::flush();
        match changes::undo(&base, Some(id), changes::Author::Person) {
            Ok(_) => self.undo_note = None,
            Err(issues) => self.undo_note = Some(issues.iter().map(|i| i.message.clone()).collect::<Vec<_>>().join(" ")),
        }
        if self.review.as_ref().is_some_and(|r| r.id == id) {
            self.review = None;
        }
        self.sync_layer(cx);
    }

    /// Undoes the newest change that is not undone yet (the `history.undo` shortcut).
    fn undo_last(&mut self, cx: &mut Context<Self>) {
        if let Some(e) = custom::base().and_then(|b| changes::last_undoable(&b)) {
            self.undo_entry(e.id, cx);
        }
    }

    /// Turns the user layer back on after the safe mode, or off for the rest of the run.
    pub fn set_safe_mode(&mut self, on: bool, cx: &mut Context<Self>) {
        custom::set_safe_mode(on);
        self.safe = on.then_some(SafeReason::Asked);
        self.safe_note_closed = !on;
        self.sync_layer(cx);
    }

    /// Runs the shortcut of a key: the user layer's, else the app's own (see `custom::keys`). None passes what is open over
    /// the page, but the palette's own, which closes it. Whether one ran.
    pub fn run_shortcut(&mut self, key: &Chord, window: &mut Window, cx: &mut Context<Self>) -> bool {
        let layer = custom::current();
        let palette = self.commands.is_open();
        let passes = |actions: &&[Action]| if palette { *actions == [Action::Palette] } else { !controls::covered(cx) };
        let Some(actions) = layer.keys.find(key).filter(passes) else { return false };
        let dark = Palette::for_window(window, cx).dark;
        self.run_actions(actions, dark, cx);
        cx.notify();
        true
    }

    /// Runs the actions of a shortcut.
    pub fn run_actions(&mut self, actions: &[Action], dark: bool, cx: &mut Context<Self>) {
        let mut dark = dark;
        for action in actions {
            match *action {
                Action::Page(page) => self.go(page, cx),
                Action::Entry(n) => {
                    // (as the pane shows them: its groups, without the hidden pages, then its foot)
                    if let Some(page) = custom::current().layout.pages().get(usize::from(n).wrapping_sub(1)) {
                        self.go(*page, cx);
                    }
                }
                Action::Palette => {
                    self.commands.toggle();
                    self.shortcuts.stop();
                    controls::ui(cx).popup = None;
                    controls::close_context_menu(cx);
                    cx.notify();
                }
                Action::TogglePane => self.fold(cx),
                Action::ToggleTheme => {
                    settings::update(cx, |s| s.theme = Some(if dark { ThemePref::Light } else { ThemePref::Dark }));
                    dark = !dark;
                }
                Action::Undo => self.undo_last(cx),
                Action::Reload => self.sync_layer(cx),
                // @bodyshell:if agents
                Action::Plugin(key) => self.run_plugin_command(key, dark, cx),
                // @bodyshell:end
            }
        }
    }

    /// Shows a page, from its top.
    pub fn go(&mut self, page: Page, cx: &mut Context<Self>) {
        if self.page != page {
            self.commands.left(self.page, page);
            self.page = page;
            self.shortcuts.stop();
            self.generation += 1;
            self.scroll.set_offset(point(px(0.), px(0.)));
            controls::ui(cx).popup = None;
            controls::close_context_menu(cx);
            cx.notify();
        }
    }

    /// Shows a tab of the Appearance page, from its top.
    pub fn show_look(&mut self, tab: pages::appearance::Tab, cx: &mut Context<Self>) {
        self.look_tab = tab;
        self.shortcuts.stop();
        self.scroll.set_offset(point(px(0.), px(0.)));
        self.go(Page::Appearance, cx);
        cx.notify();
    }

    fn fold(&mut self, cx: &mut Context<Self>) {
        let folded = settings::get(cx).sidebar_collapsed;
        self.nav_from = if folded { NAV_W_FOLDED } else { theme::nav_width() };
        self.fold_generation += 1;
        settings::update(cx, |s| s.sidebar_collapsed = !folded);
        cx.notify();
    }

    /// Takes the colour typed in the `#RRGGBB` field as the accent, when it is one.
    pub fn apply_hex(&mut self, cx: &mut Context<Self>) {
        let typed = self.hex_input.read(cx).value().to_string();
        if let Some(color) = crate::accent::parse_hex(&typed) {
            settings::update(cx, |s| s.accent_color = crate::accent::to_hex(color));
        }
    }

    /// Keeps the window itself in step with the settings: its material, and the light or dark frame that Mica's tint
    /// follows. Re-applied only when either changes (GPUI resets the frame on a system theme switch).
    fn apply_to_window(&mut self, p: &Palette, window: &mut Window, cx: &mut Context<Self>) {
        let s = settings::get(cx);
        // the pure black theme lets nothing through: the palette paints it
        let backdrop = if s.effective_theme() == ThemePref::Black { BackdropPref::Solid } else { s.effective_backdrop() };
        let mica_active = matches!(backdrop, BackdropPref::Mica | BackdropPref::MicaAlt) && crate::platform::materials_available();
        self.mica_backdrop.sync(mica_active, p.dark, backdrop == BackdropPref::MicaAlt);
        if self.applied_backdrop != Some(backdrop) {
            if self.applied_backdrop.is_some() {
                window.set_background_appearance(WindowBackgroundAppearance::Opaque);
                crate::platform::clear_system_backdrop(window);
            }
            self.applied_backdrop = Some(backdrop);
            window.set_background_appearance(theme::window_material(material_of(backdrop), cx));
        }
        let frame = (p.dark, window.appearance());
        if self.applied_frame != Some(frame) {
            self.applied_frame = Some(frame);
            crate::platform::set_window_dark(window, p.dark);
        }
    }

    fn title_bar(&self, p: &Palette, folded: bool, window: &mut Window, cx: &mut Context<Self>) -> AnyElement {
        let toggle = controls::bar_button(
            "nav-toggle",
            p,
            if folded { L::PanelLeftOpen } else { L::PanelLeftClose },
            if folded { tr("Open the pane") } else { tr("Fold the pane") },
            act(cx, |this, cx| this.fold(cx)),
        );
        // the page's name starts where its card's text does (the bar's own 12 px and the button come before it)
        let nav_w = if folded { NAV_W_FOLDED } else { theme::nav_width() };
        let title = div().ml(px(nav_w + theme::page_padding() - 12. - 26.)).text_sm().font_weight(FontWeight::MEDIUM).child(self.page.title());
        let dark = p.dark;
        // (an id per state: the tooltip under the pointer is rebuilt with the new words after a click)
        let theme_toggle = controls::bar_button(if dark { "theme-to-light" } else { "theme-to-dark" }, p, if dark { L::Sun } else { L::Moon }, if dark { tr("Switch to the light theme") } else { tr("Switch to the dark theme") }, move |_, cx| {
            settings::update(cx, |s| s.theme = Some(if dark { ThemePref::Light } else { ThemePref::Dark }))
        });
        let keys = custom::current().keys.keys_of(&[Action::Palette]).first().map(pages::shortcuts::label);
        let find = keys.map_or_else(|| tr("Command palette").to_string(), |keys| tr_with("Command palette ({keys})", &[("keys", &keys)]));
        let palette = controls::bar_button("to-palette", p, L::Search, find, act(cx, move |this, cx| this.run_actions(&[Action::Palette], dark, cx)));
        let appearance = controls::bar_button("to-appearance", p, L::Palette, tr("Appearance"), act(cx, |this, cx| this.go(Page::Appearance, cx)));
        let left = h_flex().h_full().items_center().child(toggle).child(title).into_any_element();
        let right = h_flex().h_full().pr_2().gap(px(2.)).items_center().child(palette).child(theme_toggle).child(appearance).into_any_element();
        let weak = cx.entity().downgrade();
        let menu = move |window: &mut Window, _: &mut App| {
            let weak = weak.clone();
            let extra = vec![
                MenuItem::new(tr("Command palette"), {
                    let weak = weak.clone();
                    move |_, cx| { let _ = weak.update(cx, |this, cx| this.run_actions(&[Action::Palette], dark, cx)); }
                })
                .icon(L::Search),
                MenuItem::new(if folded { tr("Open the pane") } else { tr("Fold the pane") }, {
                    let weak = weak.clone();
                    move |_, cx| { let _ = weak.update(cx, |this, cx| this.fold(cx)); }
                })
                .icon(if folded { L::PanelLeftOpen } else { L::PanelLeftClose }),
                MenuItem::new(if dark { tr("Switch to the light theme") } else { tr("Switch to the dark theme") }, move |_, cx| {
                    settings::update(cx, |s| s.theme = Some(if dark { ThemePref::Light } else { ThemePref::Dark }))
                })
                .icon(if dark { L::Sun } else { L::Moon }),
                MenuItem::new(tr("Appearance"), move |_, cx| { let _ = weak.update(cx, |this, cx| this.go(Page::Appearance, cx)); }).icon(L::Palette),
            ];
            chrome::window_menu(window, extra)
        };
        chrome::title_bar(p, left, right, menu, window, cx)
    }

    fn nav_row(&self, page: Page, p: &Palette, folded: bool, cx: &mut Context<Self>) -> AnyElement {
        let selected = self.page == page;
        let (hover, selection, ring) = (p.hover, p.selection, controls::focus_ring(p));
        // the page open: in the accent, a little heavier, or in the text's ink (the style's `nav_selected`)
        let in_accent = theme::style().nav_selected == theme::NavSelected::Accent;
        let mark = if in_accent { p.accent } else { p.text };
        let row = div()
            .id(page.title())
            .h(theme::row_h())
            .flex()
            .flex_shrink_0()
            .items_center()
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .border_1()
            .border_color(transparent_black())
            .cursor_pointer()
            .focus_visible(move |s| s.border_color(ring))
            // folded, a row is its icon, named by its tooltip; open, its name alone
            .when(folded, |d| {
                d.justify_center()
                    .tooltip(move |w, cx| Tooltip::new(page.title()).build(w, cx))
                    .child(Icon::new(page.icon()).size(px(16.)).text_color(if selected { mark } else { p.text_secondary }))
            })
            .when(!folded, |d| d.px_2().child(div().text_sm().whitespace_nowrap().child(page.title())))
            // the page open: its row on the selection's lens
            .when(selected, |d| d.bg(selection).text_color(mark).when(in_accent, |d| d.font_weight(FontWeight::MEDIUM)))
            .when(!selected, |d| d.hover(move |s| s.bg(hover)))
            .on_click(cx.listener(move |this, _, _, cx| this.go(page, cx)))
            .context_menu(nav_menu(cx, Some(page), folded));
        controls::tab_stop(row).into_any_element()
    }

    fn nav(&self, p: &Palette, folded: bool, animate: bool, cx: &mut Context<Self>) -> impl IntoElement + use<> {
        let mut rows: Vec<AnyElement> = Vec::new();
        // the groups and pages of the user layer's layout (the built-in ones unless it changes them)
        let layer = custom::current();
        for group in &layer.layout.groups {
            if folded {
                // (the groups stay apart by a little room, their names gone with the fold)
                rows.push(div().h(px(6.)).flex_shrink_0().into_any_element());
            } else {
                rows.push(div().h(px(24.)).px_2().flex().flex_shrink_0().items_center().text_xs().text_color(p.text_tertiary).whitespace_nowrap().child(group.title.text()).into_any_element());
            }
            rows.extend(group.pages.iter().map(|page| self.nav_row(*page, p, folded, cx)));
            rows.push(div().h(px(6.)).flex_shrink_0().into_any_element());
        }
        let footer: Vec<AnyElement> = layer.layout.footer.iter().map(|page| self.nav_row(*page, p, folded, cx)).collect();
        let (from, to) = (self.nav_from, if folded { NAV_W_FOLDED } else { theme::nav_width() });
        let pane = v_flex()
            .h_full()
            .flex_shrink_0()
            .overflow_hidden()
            .pl_3()
            .pr(px(if folded { 12. } else { 16. }))
            .pb_3()
            .gap(px(2.))
            .bg(p.sidebar_bg)
            // (with the page on the glass, a hairline seam keeps the pane apart from it)
            .when(!theme::style().page_card, |d| d.border_r_1().border_color(p.divider))
            .children(rows)
            .child(div().flex_1())
            .children(footer)
            .context_menu(nav_menu(cx, None, folded));
        if animate && from != to {
            // (the id carries the count of folds, so each fold plays once, from the width the pane had)
            pane.with_animation(("nav-fold", self.fold_generation), fold_animation(), move |pane, t| {
                pane.w(px(from + (to - from) * t))
            })
            .into_any_element()
        } else {
            pane.w(px(to)).into_any_element()
        }
    }

    /// The page chosen, as the cards and sections of its column.
    fn page_body(&mut self, p: &Palette, window: &mut Window, cx: &mut Context<Self>) -> Vec<AnyElement> {
        match self.page {
            Page::Home => pages::home::render(self, p, cx),
            // @bodyshell:if gallery
            Page::Components => pages::components::render(self, p, window, cx),
            Page::Glass => pages::glass::render(self, p, cx),
            // @bodyshell:end
            Page::Appearance => pages::appearance::render(self, p, window, cx),
            Page::About => pages::about::render(self, p, cx),
            // @bodyshell:if agents
            Page::Orchestration => pages::orchestration::render(self, p, cx),
            Page::Compare => pages::compare::render(self, p, cx),
            Page::Providers => pages::providers::render(self, p, cx),
            Page::Plugins => pages::plugins::render(self, p, cx),
            // (laid out by themselves: see `content`)
            Page::Chat | Page::Browser | Page::Artifacts | Page::Plugin(_) => Vec::new(),
            // @bodyshell:end
        }
    }

    /// A page that fills its card and lays itself out.
    fn full_page(&mut self, p: &Palette, window: &mut Window, cx: &mut Context<Self>) -> AnyElement {
        match self.page {
            // @bodyshell:if agents
            Page::Chat => pages::chat::render(self, p, window, cx),
            Page::Browser => pages::browser::render(self, p, cx),
            Page::Artifacts => pages::artifacts::render(self, p, window, cx),
            Page::Plugin(key) => crate::plugins::panel_page(self, key, p, window, cx),
            Page::Plugins => crate::plugins::page::draft_page(self, p, window, cx),
            // @bodyshell:end
            // (the other pages are laid out in a column: see `layout`; an app without the agents pages has no full page)
            _ => {
                let _ = (p, window, cx);
                div().into_any_element()
            }
        }
    }

    fn content(&mut self, p: &Palette, animate: bool, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement + use<> {
        // the page rests on the glass; a theme folder's style may set it in a card instead (its fill over the glass, a
        // hairline, a corner), with the window showing round it
        let card = div()
            .track_focus(&self.page_focus)
            .relative()
            .flex_1()
            .min_w_0()
            .h_full()
            .bg(p.content_bg)
            .when(theme::style().page_card, |d| d.rounded(theme::radius()).rounded_smoothing(theme::smoothing()).border_1().border_color(p.divider))
            .overflow_hidden();
        let full = self.page.layout() == PageLayout::Full;
        // @bodyshell:if agents
        // (a draft's preview fills the Plugins page while it is open)
        let full = full || (self.page == Page::Plugins && self.ai.plugin_tab == 0 && self.plugins.draft_open.is_some());
        // @bodyshell:end
        if full {
            let page = self.full_page(p, window, cx);
            let page = if animate {
                div().size_full().child(page).with_animation(("page", self.generation), page_animation(), |d, t| d.opacity(t)).into_any_element()
            } else {
                page
            };
            return card.child(page);
        }
        let body = self.page_body(p, window, cx);
        let width = if self.page.layout() == PageLayout::Wide { 1080. } else { 720. };
        let pad = theme::page_padding();
        // (more room at the foot while an agent's change waits on its island, so the page's end is not under it)
        let foot = if self.review.is_some() { 96. } else { 32. };
        let column = v_flex().w_full().max_w(px(width + 2. * pad)).px(px(pad)).pt(px(28.)).pb(px(foot)).gap_2().children(body);
        let column = if animate {
            // a page arrives in a short fade, from a few pixels lower
            column
                .with_animation(("page", self.generation), page_animation(), |column, t| {
                    column.opacity(t).mt(px(8. * (1. - t)))
                })
                .into_any_element()
        } else {
            column.into_any_element()
        };
        // @bodyshell:if gallery
        // The Glass page keeps an island over its foot: the page scrolls under it, and the island blurs what passes.
        let island = (self.page == Page::Glass).then(|| div().absolute().bottom(px(16.)).left_0().right_0().flex().justify_center().child(pages::glass::island(self, p, cx)));
        // @bodyshell:end
        card.child(controls::scroll_area_of(&self.scroll, div().id("page").size_full().overflow_y_scroll().child(column)))
            .child(Scrollbar::vertical(&self.scroll).id("page-scrollbar"))
            // @bodyshell:if gallery
            .children(island)
            // @bodyshell:end
    }

    /// The island over the foot of the window that shows an agent's change waiting for the person: what it does, who
    /// made it, Keep and Undo, and the countdown of a risky one.
    fn review_island(&self, p: &Palette, cx: &mut Context<Self>) -> Option<AnyElement> {
        let r = self.review.as_ref()?;
        let agent = r.author.clone();
        let line = match r.deadline {
            Some(at) => {
                let seconds = at.saturating_duration_since(std::time::Instant::now()).as_secs() + 1;
                tr_with("Changed by {agent}. It undoes itself in {seconds} s unless you keep it.", &[("agent", &agent), ("seconds", &seconds)])
            }
            None if r.more > 0 => tr_with("Changed by {agent}, with {count} more changes waiting", &[("agent", &agent), ("count", &r.more)]),
            None => tr_with("Changed by {agent}", &[("agent", &agent)]),
        };
        let words = v_flex()
            .min_w_0()
            .max_w(px(460.))
            .px_1()
            .child(div().text_sm().font_weight(FontWeight::MEDIUM).truncate().child(r.summary.clone()))
            .child(div().text_xs().text_color(if r.deadline.is_some() { p.danger } else { p.text_secondary }).child(line));
        let id = r.id;
        let keep = controls::button_of("review-keep", p, ButtonKind::Primary, Some(L::Check), tr("Keep"), act(cx, |this, cx| this.keep_pending(None, cx)));
        let undo = controls::button_of("review-undo", p, ButtonKind::Standard, Some(L::Undo2), tr("Undo"), act(cx, move |this, cx| this.undo_entry(id, cx)));
        let mark = Icon::new(L::Sparkles).size(px(16.)).ml_2().flex_shrink_0().text_color(p.accent).into_any_element();
        let island = controls::island(p, vec![mark, words.into_any_element(), keep, undo]).p_2().gap_2().max_w(px(720.)).child(controls::toasts_above());
        let lift = 16.;
        // @bodyshell:if gallery
        // (above the Glass page's own island)
        let lift = if self.page == Page::Glass { 76. } else { lift };
        // @bodyshell:end
        Some(div().absolute().bottom(px(lift)).left_0().right_0().px_4().flex().justify_center().child(island).into_any_element())
    }

    /// The note at the top of the window while the user layer is off for the run, with a way back.
    fn safe_note(&self, p: &Palette, cx: &mut Context<Self>) -> Option<AnyElement> {
        let reason = self.safe.filter(|_| !self.safe_note_closed)?;
        let text = match reason {
            SafeReason::Asked => tr("Safe mode: your customizations are off for this session."),
            SafeReason::LastStartFailed => tr("The last start did not finish, so your customizations are off for this session."),
        };
        let mut controls_row = vec![
            Icon::new(L::ShieldAlert).size(px(16.)).ml_2().flex_shrink_0().text_color(p.danger).into_any_element(),
            div().px_1().text_sm().max_w(px(420.)).child(text).into_any_element(),
            controls::button_of("safe-on", p, ButtonKind::Primary, None, tr("Turn them back on"), act(cx, |this, cx| this.set_safe_mode(false, cx))),
        ];
        if self.history.iter().any(|e| e.status != changes::Status::Undone && e.undoes.is_none()) {
            controls_row.push(controls::button("safe-undo", p, tr("Undo the last change"), act(cx, |this, cx| this.undo_last(cx))));
        }
        controls_row.push(controls::icon_button("safe-close", p, L::X, tr("Close"), act(cx, |this, _| this.safe_note_closed = true)));
        let island = controls::island(p, controls_row).p_2().gap_2();
        Some(div().absolute().top(theme::titlebar_h() + px(8.)).left_0().right_0().px_4().flex().justify_center().child(island).into_any_element())
    }
}

/// A control's handler that changes the shell, then redraws it.
/// The menu of the navigation pane: on a page's row, open the page; anywhere, fold or open the pane.
fn nav_menu(cx: &Context<Shell>, page: Option<Page>, folded: bool) -> impl Fn(&mut Window, &mut App) -> Vec<MenuItem> + 'static {
    let open = page.map(|page| Rc::new(act(cx, move |this, cx| this.go(page, cx))));
    let fold = Rc::new(act(cx, |this, cx| this.fold(cx)));
    move |_, _| {
        let mut items = Vec::new();
        if let (Some(page), Some(open)) = (page, open.clone()) {
            items.push(MenuItem::new(tr_with("Open “{page}”", &[("page", &page.title())]), move |window, cx| open(window, cx)).icon(page.icon()));
            items.push(MenuItem::separator());
        }
        let fold = fold.clone();
        items.push(
            MenuItem::new(if folded { tr("Open the pane") } else { tr("Fold the pane") }, move |window, cx| fold(window, cx))
                .icon(if folded { L::PanelLeftOpen } else { L::PanelLeftClose }),
        );
        items
    }
}

pub fn act(cx: &Context<Shell>, change: impl Fn(&mut Shell, &mut Context<Shell>) + 'static) -> impl Fn(&mut Window, &mut App) + 'static {
    let shell = cx.entity().downgrade();
    move |_, cx| {
        let _ = shell.update(cx, |this, cx| {
            change(this, cx);
            cx.notify();
        });
    }
}

/// The same, for a change that needs the window too (an input's text, a focus).
// @bodyshell:if !agents
#[allow(dead_code)]
// @bodyshell:end
pub fn act_window(cx: &Context<Shell>, change: impl Fn(&mut Shell, &mut Window, &mut Context<Shell>) + 'static) -> impl Fn(&mut Window, &mut App) + 'static {
    let shell = cx.entity().downgrade();
    move |window, cx| {
        let _ = shell.update(cx, |this, cx| {
            change(this, window, cx);
            cx.notify();
        });
    }
}

/// Every font installed on the PC, alphabetical, without the internal (`.…`) and vertical (`@…`) faces.
fn installed_fonts(cx: &App) -> Vec<SharedString> {
    let mut names: Vec<String> = cx.text_system().all_font_names().into_iter().filter(|f| !f.trim().is_empty() && !f.starts_with('.') && !f.starts_with('@')).collect();
    names.sort_by_key(|f| f.to_lowercase());
    names.dedup();
    names.into_iter().map(SharedString::from).collect()
}

impl Shell {
    /// After a change of language, the hints the fields show while empty, written when they were made, are written
    /// again.
    fn apply_language(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let lang = crate::i18n::lang();
        if lang == self.applied_lang {
            return;
        }
        self.applied_lang = lang;
        // @bodyshell:if gallery
        self.name_input.update(cx, |s, cx| s.set_placeholder(tr("Your first name"), window, cx));
        self.locked_input.update(cx, |s, cx| s.set_placeholder(tr("Set by your organisation"), window, cx));
        self.password_input.update(cx, |s, cx| s.set_placeholder(tr("At least 8 characters"), window, cx));
        self.notes_input.update(cx, |s, cx| s.set_placeholder(tr("A few lines about you"), window, cx));
        // @bodyshell:end
        // @bodyshell:if agents
        self.artifacts.ask.update(cx, |s, cx| s.set_placeholder(tr("Ask the agent for a change…"), window, cx));
        self.artifacts.search.update(cx, |s, cx| s.set_placeholder(tr("Search"), window, cx));
        self.ai.draft.update(cx, |s, cx| s.set_placeholder(tr("Ask anything… @ a file, / a command, $ a skill"), window, cx));
        self.ai.plugin_search.update(cx, |s, cx| s.set_placeholder(tr("Search a plugin, a server, a command"), window, cx));
        // @bodyshell:end
        self.commands.input.update(cx, |s, cx| s.set_placeholder(command_palette::hint(), window, cx));
    }
}

fn fold_animation() -> Animation {
    Animation::new(Duration::from_millis(160)).with_easing(ease_out_quint())
}

fn page_animation() -> Animation {
    Animation::new(Duration::from_millis(180)).with_easing(ease_out_quint())
}

#[::core::prelude::v1::test]
fn a_solid_window_is_opaque() {
    assert!(matches!(material_of(BackdropPref::Solid), WindowBackgroundAppearance::Opaque));
}

impl Render for Shell {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        controls::begin_frame(cx);
        let p = Palette::for_window(window, cx);
        self.apply_to_window(&p, window, cx);
        self.apply_language(window, cx);
        // Keys only reach what is on the focus path: with nothing focused (a new window, a closed popup) Tab and
        // Escape would do nothing. The window takes the focus back.
        if window.focused(cx).is_none() {
            window.focus(&self.focus, cx);
        }
        let (folded, animate) = {
            let s = settings::get(cx);
            (s.sidebar_collapsed, s.animations())
        };
        // @bodyshell:if agents
        // (the HTML preview is a native view: it shows only when this frame draws it, see `HtmlPreview::end_frame`)
        self.artifacts.preview.begin_frame();
        self.plugins.begin_frame();
        // @bodyshell:end
        let title_bar = self.title_bar(&p, folded, window, cx);
        let nav = self.nav(&p, folded, animate, cx);
        let content = self.content(&p, animate, window, cx);
        // @bodyshell:if gallery
        let dialog = self.dialog_open.then(|| pages::components::confirm_dialog(&p, cx));
        let notice = self.demo.notice_open.then(|| pages::components::notice_dialog(&p, cx));
        let deletion = self.demo.deleting.then(|| pages::components::delete_dialog(&p, self.demo.with_copies, cx));
        // @bodyshell:end
        let review = self.review_island(&p, cx);
        let safe_note = self.safe_note(&p, cx);
        // @bodyshell:if agents
        let consent = pages::plugins::consent_dialog(self, &p, cx);
        let plugin_overlays = crate::plugins::overlays(self, &p, cx);
        self.artifacts.preview.end_frame(window, cx);
        self.plugins.end_frame(window, cx);
        // @bodyshell:end
        let restoring_look = pages::appearance::question(self, &p, cx);
        let palette = command_palette::overlay(self, &p, window, cx);
        let toasts = controls::toast_layer(&p, window, cx);
        let context_menu = controls::context_menu_layer(&p, cx);
        // (the dialog just opened takes the focus, the one just closed gives it back)
        controls::end_frame(window, cx);
        // (with the page in a card, the window shows round it by a few pixels)
        let inset = if theme::style().page_card { px(4.) } else { px(0.) };
        let mica_layer = self.mica_backdrop.layer(window, cx);
        let has_mica = mica_layer.is_some();
        let bg_veil_layers: Vec<AnyElement> = if has_mica {
            match p.bg_gradient {
                Some(g) => {
                    let alpha = p.window_bg.alpha;
                    let start = Hsla { alpha: g.start.alpha * alpha, ..g.start };
                    let mid = Hsla { alpha: g.mid.alpha * alpha, ..g.mid };
                    let end = Hsla { alpha: g.end.alpha * alpha, ..g.end };
                    vec![
                        div()
                            .absolute()
                            .inset_0()
                            .bg(linear_gradient(g.angle, linear_color_stop(start, 0.0), linear_color_stop(mid, 0.56)))
                            .into_any_element(),
                        div()
                            .absolute()
                            .inset_0()
                            .bg(linear_gradient(g.angle, linear_color_stop(end.opacity(0.0), 0.34), linear_color_stop(end, 1.0)))
                            .into_any_element(),
                    ]
                }
                None => vec![div().absolute().inset_0().bg(p.window_bg).into_any_element()],
            }
        } else {
            p.bg_gradient
                .map(|g| {
                    let alpha = p.window_bg.alpha;
                    let end = Hsla { alpha: g.end.alpha * alpha, ..g.end };
                    div()
                        .absolute()
                        .inset_0()
                        .bg(linear_gradient(
                            g.angle,
                            linear_color_stop(end.opacity(0.0), 0.34),
                            linear_color_stop(end, 1.0),
                        ))
                        .into_any_element()
                })
                .into_iter()
                .collect()
        };
        let root = v_flex()
            .relative()
            .size_full()
            .track_focus(&self.focus)
            // Escape closes what is open over the page: a menu or a list, then the dialog; Ctrl+S keeps the artifact
            // being edited as a new version
            .on_key_down(cx.listener(|this, event: &KeyDownEvent, window, cx| {
                let k = &event.keystroke;
                // (the command palette keeps the focus in its field: the keys that move its choice come here)
                if command_palette::key(this, k, cx) {
                    cx.stop_propagation();
                    return;
                }
                // @bodyshell:if agents
                // (the recording of the Conversation page has a key of its own there: see `custom::keys::TAKEN`)
                if this.page == Page::Chat && !event.is_held && !controls::covered(cx)
                    && (k.modifiers.control || k.modifiers.platform) && k.modifiers.shift && !k.modifiers.alt && k.key == "y" {
                    use crate::replay::Command;
                    let command = if this.replay.visible { Command::Close } else { Command::Open };
                    this.replay.dispatch(this.replay.revision, command);
                    cx.stop_propagation();
                    cx.notify();
                    return;
                }
                // @bodyshell:end
                // (a key that types a sign is no shortcut)
                if !event.is_held && !custom::keys::types_a_sign(k) && this.run_shortcut(&Chord::of_keystroke(&custom::keys::pressed(k)), window, cx) {
                    cx.stop_propagation();
                    return;
                }
                if k.key == "escape" {
                    if !controls::close_context_menu(cx) && controls::ui(cx).popup.take().is_none() && !this.commands.close() {
                        this.dialog_open = false;
                        this.restoring_look = false;
                        // @bodyshell:if gallery
                        this.demo.notice_open = false;
                        this.demo.deleting = false;
                        // @bodyshell:end
                        // @bodyshell:if agents
                        this.ai.consent = None;
                        // (the code of an artifact keeps the Tab key to indent: Escape takes the keyboard out of it)
                        if !this.artifacts.escape() && this.artifacts.doc.focus_handle(cx).is_focused(window) {
                            controls::leave(&this.page_focus, window, cx);
                        }
                        // @bodyshell:end
                    }
                    cx.notify();
                }
                // @bodyshell:if agents
                else if k.key == "s" && (k.modifiers.control || k.modifiers.platform) && !k.modifiers.alt && this.page == Page::Artifacts && this.artifacts.open.is_some() {
                    this.artifacts.save(cx);
                    cx.stop_propagation();
                    cx.notify();
                }
                // @bodyshell:end
            }));
        let root = if has_mica {
            root.bg(p.window_opaque)
        } else {
            match p.bg_gradient {
                Some(g) => {
                    let alpha = p.window_bg.alpha;
                    let start = Hsla { alpha: g.start.alpha * alpha, ..g.start };
                    let mid = Hsla { alpha: g.mid.alpha * alpha, ..g.mid };
                    root.bg(linear_gradient(
                        g.angle,
                        linear_color_stop(start, 0.0),
                        linear_color_stop(mid, 0.56),
                    ))
                }
                None => root.bg(p.window_bg),
            }
        };
        root.text_color(p.text)
            // (18 px of leading for the 13 px body text)
            .line_height(relative(18. / 13.))
            .children(mica_layer)
            .children(bg_veil_layers)
            .child(title_bar)
            .child(h_flex().flex_1().min_h_0().items_start().pr(inset).pb(inset).child(nav).child(content))
            .children(safe_note)
            .children(review)
            // @bodyshell:if gallery
            .children(dialog)
            .children(notice)
            .children(deletion)
            // @bodyshell:end
            // @bodyshell:if agents
            .children(consent)
            .children(plugin_overlays)
            // @bodyshell:end
            .children(restoring_look)
            .children(palette)
            .child(toasts)
            .children(context_menu)
    }
}
