//! The user's settings: a TOML file in the settings folder (`%APPDATA%\bodyshell-gpui-ce\settings.toml` on Windows,
//! `~/.config/bodyshell-gpui-ce` on Linux, `~/Library/Application Support/bodyshell-gpui-ce` on macOS;
//! `BODYSHELL_CONFIG_DIR` points it elsewhere). Kept as a GPUI global; [`update`] changes them, applies them and saves.
//!
//! The appearance settings and their meaning come from rustyfiles (`rf-app/src/settings.rs`, MIT).

use std::path::PathBuf;
use std::sync::{Mutex, MutexGuard};

use gpui_kit::{App, BorrowAppContext as _, Bounds, Global, WindowBounds, point, px, size};
use serde::{Deserialize, Serialize};

use crate::i18n::Lang;
// (the theme reads them through `Settings::appearance`, and works without the settings)
pub use crate::theme::{AnimPref, BackdropPref, ThemePref};

/// The folder name under the user's configuration folder. Rename it with the app.
pub const APP_DIR: &str = "bodyshell-gpui-ce";

/// Default windowed size (also used when restoring from a first-launch maximized window).
pub const DEFAULT_WINDOW_WIDTH: f32 = 1240.0;
pub const DEFAULT_WINDOW_HEIGHT: f32 = 800.0;

/// Body text size bounds in pixels (13 px is 100 % / normal size).
pub const DEFAULT_BODY_PX: u32 = 13;
pub const MIN_BODY_PX: u32 = 11;
pub const MAX_BODY_PX: u32 = 22;

/// Allowed `font_scale` percent range (covers 11 px through 22 px body text).
pub const FONT_SCALE_MIN: u32 = 75;
pub const FONT_SCALE_MAX: u32 = 175;

/// How long a notification stays on screen, in seconds.
pub const DEFAULT_TOAST_SECONDS: u32 = 5;
pub const MIN_TOAST_SECONDS: u32 = 1;
pub const MAX_TOAST_SECONDS: u32 = 30;

/// Persisted window placement: whether the window is maximized, plus its restored (windowed) rect.
/// Defaults to maximized on first launch, with a centered 1240×800 restore target.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct SavedWindow {
    pub maximized: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub x: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub y: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<f32>,
}

impl Default for SavedWindow {
    fn default() -> Self {
        Self { maximized: true, x: None, y: None, width: None, height: None }
    }
}

impl SavedWindow {
    /// Reconstructs GPUI's `WindowBounds` for startup (maximized or windowed with saved normal rect).
    pub fn to_window_bounds(&self, cx: &App) -> WindowBounds {
        let normal = match (self.x, self.y, self.width, self.height) {
            (Some(x), Some(y), Some(w), Some(h))
                if x.is_finite() && y.is_finite() && w.is_finite() && h.is_finite() && w >= 720.0 && h >= 420.0 =>
            {
                Bounds::new(point(px(x), px(y)), size(px(w), px(h)))
            }
            _ => Bounds::centered(None, size(px(DEFAULT_WINDOW_WIDTH), px(DEFAULT_WINDOW_HEIGHT)), cx),
        };
        if self.maximized { WindowBounds::Maximized(normal) } else { WindowBounds::Windowed(normal) }
    }

    /// Captures the current window state from GPUI's `WindowBounds` (keeping the restored normal rect even when maximized).
    pub fn from_window_bounds(wb: WindowBounds) -> Option<Self> {
        let (maximized, b) = match wb {
            WindowBounds::Windowed(b) => (false, b),
            WindowBounds::Maximized(b) | WindowBounds::Fullscreen(b) => (true, b),
        };
        let w = f32::from(b.size.width).round();
        let h = f32::from(b.size.height).round();
        if w < 200.0 || h < 200.0 {
            return None;
        }
        Some(Self {
            maximized,
            x: Some(f32::from(b.origin.x).round()),
            y: Some(f32::from(b.origin.y).round()),
            width: Some(w),
            height: Some(h),
        })
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    /// The language of the interface: the system's until the user chooses one.
    #[serde(default = "crate::platform::language")]
    pub language: Lang,
    /// Light, dark, pure black (OLED), or follow the system; `None` follows the theme's `[style]`.
    pub theme: Option<ThemePref>,
    /// `#RRGGBB`, or empty for the theme's own accent.
    pub accent_color: String,
    /// The material behind the window; `None` follows the theme's `[style]`.
    pub backdrop: Option<BackdropPref>,
    /// Whether menus, dialogs and islands blur what is under them, inside the window; `None` follows the theme.
    pub glass: Option<bool>,
    /// Whether the cards on the page blur what is under them, inside the window; `None` follows the theme.
    pub card_glass: Option<bool>,
    /// How much the window's tint hides its material, in percent (60 to 100; less counts as 60); `None` for the theme's own
    /// (`[style].window_tint`, or `window_bg`'s alpha: 78 % in Graphite dark, 72 % in Graphite light).
    pub window_tint: Option<u8>,
    /// Whether providers and agents wear their colours (marks, dots, chips, bars); `None` follows the theme.
    pub provider_colors: Option<bool>,
    /// Whether frost grows from the corners of the field where a prompt is written; `None` follows the theme.
    pub prompt_frost: Option<bool>,
    /// Whether animations run; `None` follows the theme's `[style]`.
    pub animations: Option<AnimPref>,
    /// A folder of `<settings folder>/themes`, or empty for none.
    pub theme_folder: String,
    /// An installed font family, or none for the look's own (Instrument Sans, built into the app).
    pub font: Option<String>,
    /// Text size in percent of the 13 px default (see [`FONT_SCALE_MIN`]..=[`FONT_SCALE_MAX`]); `None` follows the theme.
    pub font_scale: Option<u32>,
    /// Whether the navigation pane is folded to its icons.
    pub sidebar_collapsed: bool,
    /// Whether HTML artifacts may load scripts, styles and fonts from three public CDNs (cdnjs, jsDelivr, unpkg) and
    /// images from the web; off, a page reaches only itself and its attachments.
    pub artifact_cdns: bool,
    /// How long a notification stays on screen, in seconds (see [`MIN_TOAST_SECONDS`]..=[`MAX_TOAST_SECONDS`]).
    pub toast_seconds: u32,
    /// Whether notifications stay until they are closed, whatever `toast_seconds` says.
    pub toasts_stay: bool,
    /// Last window position, size and maximized state (`[window]` table in TOML).
    pub window: SavedWindow,
    /// The user's changes to the look's shapes and details, over the theme's (`[style]` in the file; kept last, as a
    /// table follows the plain values in TOML).
    pub style: crate::theme::StyleOverrides,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            language: Lang::En,
            theme: None,
            accent_color: String::new(),
            backdrop: None,
            glass: None,
            card_glass: None,
            window_tint: None,
            provider_colors: None,
            prompt_frost: None,
            animations: None,
            theme_folder: String::new(),
            font: None,
            font_scale: None,
            sidebar_collapsed: false,
            artifact_cdns: true,
            toast_seconds: DEFAULT_TOAST_SECONDS,
            toasts_stay: false,
            window: SavedWindow::default(),
            style: crate::theme::StyleOverrides::default(),
        }
    }
}

impl Global for Settings {}

impl Settings {
    /// These settings with the look back to its default. What is not the look stays: the language, the fold of the
    /// navigation pane, what artifacts may load from the web, the time notifications stay and the window's placement.
    /// Pure.
    pub fn with_default_look(&self) -> Self {
        Self {
            language: self.language,
            sidebar_collapsed: self.sidebar_collapsed,
            artifact_cdns: self.artifact_cdns,
            toast_seconds: self.toast_seconds,
            toasts_stay: self.toasts_stay,
            window: self.window.clone(),
            ..Default::default()
        }
    }

    /// Effective theme mode: the user's override, else the active theme's `[style]`.
    pub fn effective_theme(&self) -> ThemePref {
        self.theme.unwrap_or_else(|| crate::theme::style().theme)
    }

    /// Effective window material: the user's override, else the active theme's `[style]`.
    pub fn effective_backdrop(&self) -> BackdropPref {
        self.backdrop.unwrap_or_else(|| crate::theme::style().backdrop)
    }

    /// Effective frosted glass toggle: the user's override, else the active theme's `[style]`.
    pub fn effective_glass(&self) -> bool {
        self.glass.unwrap_or_else(|| crate::theme::style().glass)
    }

    /// Effective glass cards toggle: the user's override, else the active theme's `[style]`.
    pub fn effective_card_glass(&self) -> bool {
        self.card_glass.unwrap_or_else(|| crate::theme::style().card_glass)
    }

    /// Effective window tint opacity in percent, or `None` to keep `window_bg`'s own alpha.
    pub fn effective_window_tint(&self) -> Option<u8> {
        self.window_tint.or_else(|| crate::theme::style().window_tint)
    }

    /// Effective provider colours toggle: the user's override, else the active theme's `[style]`.
    #[allow(dead_code)]
    pub fn effective_provider_colors(&self) -> bool {
        self.provider_colors.unwrap_or_else(|| crate::theme::style().provider_colors)
    }

    /// Effective prompt frost toggle: the user's override, else the active theme's `[style]`.
    #[allow(dead_code)]
    pub fn effective_prompt_frost(&self) -> bool {
        self.prompt_frost.unwrap_or_else(|| crate::theme::style().prompt_frost)
    }

    /// Effective animations preference: the user's override, else the active theme's `[style]`.
    pub fn effective_animations_pref(&self) -> AnimPref {
        self.animations.unwrap_or_else(|| crate::theme::style().animations)
    }

    /// Effective text size in percent: the user's override, else the active theme's `[style]`.
    pub fn effective_font_scale(&self) -> u32 {
        self.font_scale.unwrap_or_else(|| crate::theme::style().font_scale)
    }

    /// How long a notification stays, in seconds, within its bounds whatever the file says.
    pub fn toast_seconds(&self) -> u32 {
        self.toast_seconds.clamp(MIN_TOAST_SECONDS, MAX_TOAST_SECONDS)
    }

    /// What the look reads from the settings (see `theme::set_source`).
    pub fn appearance(&self) -> crate::theme::Appearance {
        crate::theme::Appearance {
            theme: self.effective_theme(),
            backdrop: self.effective_backdrop(),
            glass: self.effective_glass(),
            card_glass: self.effective_card_glass(),
            window_tint: self.effective_window_tint(),
            animations: self.animations(),
            materials: materials_available(),
            toast_life: (!self.toasts_stay).then(|| std::time::Duration::from_secs(self.toast_seconds().into())),
        }
    }

    /// Whether animations run: the setting (or theme's), or the system's own preference.
    pub fn animations(&self) -> bool {
        match self.effective_animations_pref() {
            AnimPref::On => true,
            AnimPref::Off => false,
            AnimPref::System => crate::platform::system_animations(),
        }
    }

    /// What follows the settings outside GPUI: the language, the accent chosen, the theme folder and the user's changes
    /// to its style.
    fn apply_side_effects(&self) {
        crate::i18n::set(self.language);
        crate::accent::set_override(crate::accent::parse_hex(&self.accent_color));
        crate::themes::set(&self.theme_folder);
        crate::theme::set_overrides(self.style.clone());
    }
}

/// The settings folder.
pub fn app_dir() -> Option<PathBuf> {
    match std::env::var_os("BODYSHELL_CONFIG_DIR") {
        Some(dir) if !dir.is_empty() => Some(PathBuf::from(dir)),
        _ => dirs::config_dir().map(|d| d.join(APP_DIR)),
    }
}

fn file() -> Option<PathBuf> {
    app_dir().map(|d| d.join("settings.toml"))
}

/// The settings of someone who has not changed any yet: the defaults, in the system's language.
pub fn untouched() -> Settings {
    Settings { language: crate::platform::language(), ..Settings::default() }
}

/// Reads the settings file; a missing or unreadable one gives the defaults (and says why in the log).
pub fn load() -> Settings {
    let Some(path) = file() else { return untouched() };
    match std::fs::read_to_string(&path) {
        Ok(text) => toml::from_str(&text).unwrap_or_else(|e| {
            log::warn!("settings: {}: {e}", path.display());
            untouched()
        }),
        Err(_) => untouched(),
    }
}

/// The settings waiting to be saved, and whether a task is there to save them.
struct Waiting {
    latest: Option<Settings>,
    task: bool,
}

static WAITING: Mutex<Waiting> = Mutex::new(Waiting { latest: None, task: false });
/// Held while the file is written: one save at a time, so the newest settings are the ones that stay.
static WRITING: Mutex<()> = Mutex::new(());
/// The least time between two saves: a slider being pulled or a window being moved changes the settings at each frame,
/// and only a few of these are worth a write.
const SAVE_EVERY: std::time::Duration = std::time::Duration::from_millis(250);

fn locked<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

/// Saves the settings off the UI thread (a slow disk must not hold a click): at once after a calm, else when
/// [`SAVE_EVERY`] has passed since the last save, with the newest of those that came meanwhile.
fn save_soon(s: Settings, cx: &App) {
    let mut waiting = locked(&WAITING);
    waiting.latest = Some(s);
    if std::mem::replace(&mut waiting.task, true) {
        return;
    }
    let executor = cx.background_executor().clone();
    cx.background_executor()
        .spawn(async move {
            loop {
                flush();
                executor.timer(SAVE_EVERY).await;
                let mut waiting = locked(&WAITING);
                if waiting.latest.is_none() {
                    waiting.task = false;
                    break;
                }
            }
        })
        .detach();
}

/// Saves now the settings that wait to be, if any do: before the app closes, or before something else reads the file.
pub fn flush() {
    let _writing = locked(&WRITING);
    let latest = locked(&WAITING).latest.take();
    if let Some(s) = latest {
        save(&s);
    }
}

/// Whether the file is older than the settings in use, or being written.
fn save_pending() -> bool {
    locked(&WAITING).latest.is_some() || WRITING.try_lock().is_err()
}

fn save(s: &Settings) {
    let Some(path) = file() else { return };
    let write = || -> std::io::Result<()> {
        if let Some(dir) = path.parent() {
            std::fs::create_dir_all(dir)?;
        }
        let text = toml::to_string_pretty(s).map_err(std::io::Error::other)?;
        // written beside the file and moved over it, so a crash mid-write never leaves half a file
        let tmp = path.with_extension("toml.tmp");
        std::fs::write(&tmp, text)?;
        std::fs::rename(&tmp, &path)
    };
    if let Err(e) = write() {
        log::warn!("settings: could not save {}: {e}", path.display());
    }
}

/// Installs the settings as a global and applies them. Call once at start-up, after `gpui_kit::init`.
pub fn init(cx: &mut App) {
    let s = load();
    s.apply_side_effects();
    cx.set_global(s);
    crate::theme::set_source(cx, |cx| get(cx).appearance(), colors_over);
    // @bodyshell:if agents || component:provider-identity
    crate::ai::provider::set_colored(cx, |cx| get(cx).effective_provider_colors());
    // @bodyshell:end
    apply_component_theme(cx);
    // (a setting changed just before the app closes is saved too)
    cx.on_app_quit(|_| {
        flush();
        async {}
    })
    .detach();
}

/// The colours that come over the theme's: the theme folder's, then the user layer's (`custom::tokens`).
fn colors_over(p: &mut crate::theme::Palette, a: &crate::theme::Appearance) {
    crate::themes::apply(p, a.theme == ThemePref::Black);
    crate::custom::apply_colors(p);
}

pub fn get(cx: &App) -> &Settings {
    cx.global::<Settings>()
}

/// Whether the window can have a material (see `platform::materials_available`).
pub fn materials_available() -> bool {
    crate::platform::materials_available()
}

/// Mutates the settings, applies them, saves and redraws every window.
pub fn update(cx: &mut App, f: impl FnOnce(&mut Settings)) {
    let old = cx.global::<Settings>().clone();
    cx.update_global::<Settings, _>(|s, _| f(s));
    let s = cx.global::<Settings>().clone();
    if s == old {
        return;
    }
    s.apply_side_effects();
    apply_component_theme(cx);
    cx.refresh_windows();
    save_soon(s, cx);
}

/// Saves updated window placement without triggering a full theme refresh or redraw.
/// Set `sync = true` when the window is closing so the final state flushes before exit.
pub fn update_window(cx: &mut App, saved: SavedWindow, sync: bool) {
    if cx.global::<Settings>().window != saved {
        cx.update_global::<Settings, _>(|s, _| s.window = saved);
        save_soon(cx.global::<Settings>().clone(), cx);
    }
    if sync {
        flush();
    }
}

/// Takes the settings file as it is on the disk when something else changed it (an agent, through the user layer's
/// change engine, or an undo): applied and redrawn, not saved again. Returns whether the settings changed.
pub fn reload_from_disk(cx: &mut App) -> bool {
    if save_pending() {
        return false;
    }
    let s = load();
    if s == *cx.global::<Settings>() {
        return false;
    }
    s.apply_side_effects();
    cx.set_global(s);
    apply_component_theme(cx);
    cx.refresh_windows();
    true
}

/// Keeps gpui-component's own theme (inputs, tooltips, scrollbars) in step with ours: light or dark, a clear
/// background so the window material shows through, and the chosen font.
pub fn apply_component_theme(cx: &mut App) {
    use gpui_kit::component::theme::{Theme, ThemeMode};
    match cx.global::<Settings>().effective_theme() {
        ThemePref::Light => Theme::change(ThemeMode::Light, None, cx),
        ThemePref::Dark | ThemePref::Black => Theme::change(ThemeMode::Dark, None, cx),
        ThemePref::System => Theme::sync_system_appearance(None, cx),
    }
    // The component root paints the theme background under every window; keep it clear so the backdrop shows through
    // (our own surfaces bring their own fills).
    Theme::update(cx, |t| t.background = gpui_kit::transparent_black());
    // the chosen font, else the look's own (Instrument Sans, built into the app, or a theme folder's: see `fonts`)
    let font = cx.global::<Settings>().font.clone().unwrap_or_else(|| crate::theme::style().font);
    Theme::update(cx, |t| t.font_family = font.into());
    // the text size: the window's base size (1 rem), which every text and spacing step is given in
    let scale = cx.global::<Settings>().effective_font_scale();
    let rem = rem_for(scale);
    crate::theme::set_body_px(rem * 0.875);
    Theme::update(cx, |t| t.font_size = gpui_kit::px(rem));
}

/// The size of 1 rem at the normal text size, in px: the one that makes the body text (`text_sm`, 0.875 rem) 13 px.
pub const BASE_REM: f32 = 13.0 / 0.875;

/// The size of 1 rem, in px, for a text size in percent. Pure.
pub fn rem_for(percent: u32) -> f32 {
    BASE_REM * percent.clamp(FONT_SCALE_MIN, FONT_SCALE_MAX) as f32 / 100.0
}

/// Body text size in whole pixels (`11..=22`) corresponding to a `font_scale` percent. Pure.
pub fn body_px_for(percent: u32) -> u32 {
    (rem_for(percent) * 0.875).round().clamp(MIN_BODY_PX as f32, MAX_BODY_PX as f32) as u32
}

/// `font_scale` percent corresponding to a desired body text size in pixels (`13 px` → `100 %`). Pure.
pub fn scale_for_body_px(px_val: u32) -> u32 {
    let clamped = px_val.clamp(MIN_BODY_PX, MAX_BODY_PX);
    if clamped == DEFAULT_BODY_PX {
        100
    } else {
        ((clamped as f32 * 100.0) / DEFAULT_BODY_PX as f32).round() as u32
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_file_keeps_every_setting_and_missing_ones_take_their_default() {
        let mut s = Settings {
            theme: Some(ThemePref::Black),
            accent_color: "#8764B8".into(),
            backdrop: Some(BackdropPref::MicaAlt),
            glass: Some(false),
            window_tint: Some(65),
            font_scale: Some(138),
            ..Default::default()
        };
        s.style.radius = Some(12.);
        s.style.nav_selected = Some(crate::theme::NavSelected::Text);
        s.style.menu_depth = Some(crate::theme::Depth(20., 56., 0.));
        s.window = SavedWindow { maximized: false, x: Some(120.), y: Some(80.), width: Some(1240.), height: Some(800.) };
        let text = toml::to_string_pretty(&s).unwrap();
        assert_eq!(toml::from_str::<Settings>(&text).unwrap(), s);
        let partial: Settings = toml::from_str("theme = \"dark\"\n").unwrap();
        assert_eq!(partial.theme, Some(ThemePref::Dark));
        assert_eq!(partial.backdrop, None, "missing appearance settings follow the active theme");
        assert_eq!(partial.effective_backdrop(), BackdropPref::Acrylic);
        assert_eq!(partial.glass, None);
        assert!(partial.effective_glass(), "the frosted glass is on until switched off by the theme or user");
        assert_eq!(partial.card_glass, None);
        assert!(!partial.effective_card_glass(), "the cards do not blur until switched on by the theme or user");
        assert_eq!(partial.window_tint, None, "the window wears its theme's tint until one is chosen");
        assert!(partial.effective_provider_colors(), "providers wear their colours until switched off");
        assert!(!partial.effective_prompt_frost(), "the composer wears no frost until switched on");
        assert_eq!(partial.font_scale, None);
        assert_eq!(partial.effective_font_scale(), 100);
        assert!(partial.window.maximized, "first launch starts maximized");
        assert_eq!(partial.style, crate::theme::StyleOverrides::default(), "the look follows the theme until a setting changes it");
    }

    #[test]
    fn restoring_the_look_leaves_what_is_not_the_look() {
        let window = SavedWindow { maximized: false, x: Some(120.), y: Some(80.), width: Some(1240.), height: Some(800.) };
        let kept = Settings {
            language: crate::i18n::Lang::Fr,
            sidebar_collapsed: true,
            artifact_cdns: false,
            toast_seconds: 12,
            toasts_stay: true,
            window,
            ..Default::default()
        };
        let mut s = Settings { theme: Some(ThemePref::Black), theme_folder: "Nord".into(), window_tint: Some(65), ..kept.clone() };
        s.style.radius = Some(12.);
        assert_eq!(s.with_default_look(), kept);
    }

    #[test]
    fn a_notification_stays_five_seconds_unless_told_otherwise() {
        use std::time::Duration;
        let life = |file: &str| toml::from_str::<Settings>(file).unwrap().appearance().toast_life;
        assert_eq!(life(""), Some(Duration::from_secs(5)));
        assert_eq!(life("toast_seconds = 3"), Some(Duration::from_secs(3)));
        assert_eq!(life("toast_seconds = 0"), Some(Duration::from_secs(1)));
        assert_eq!(life("toast_seconds = 900"), Some(Duration::from_secs(30)));
        assert_eq!(life("toast_seconds = 3\ntoasts_stay = true"), None, "until it is closed");
    }

    #[test]
    fn the_text_size_stays_within_readable_bounds() {
        assert_eq!(rem_for(100), BASE_REM);
        assert!((rem_for(100) * 0.875 - 13.0).abs() < 1e-4, "the body text is 13 px at the normal size");
        assert_eq!(rem_for(10), BASE_REM * (FONT_SCALE_MIN as f32 / 100.0));
        assert_eq!(rem_for(400), BASE_REM * (FONT_SCALE_MAX as f32 / 100.0));
        assert_eq!(body_px_for(100), 13);
        assert_eq!(scale_for_body_px(13), 100);
        for px_val in MIN_BODY_PX..=MAX_BODY_PX {
            assert_eq!(body_px_for(scale_for_body_px(px_val)), px_val);
        }
    }
}
