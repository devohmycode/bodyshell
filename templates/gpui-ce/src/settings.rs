//! The user's settings: a TOML file in the settings folder (`%APPDATA%\bodyshell-gpui-ce\settings.toml` on Windows,
//! `~/.config/bodyshell-gpui-ce` on Linux, `~/Library/Application Support/bodyshell-gpui-ce` on macOS;
//! `BODYSHELL_CONFIG_DIR` points it elsewhere). Kept as a GPUI global; [`update`] changes them, applies them and saves.
//!
//! The appearance settings and their meaning come from rustyfiles (`rf-app/src/settings.rs`, MIT).

use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};

use gpui_kit::{App, BorrowAppContext as _, Global};
use serde::{Deserialize, Serialize};
use crate::i18n::tr_key;
// (the theme reads them through `Settings::appearance`, and works without the settings)
pub use crate::theme::{BackdropPref, ThemePref};

/// The folder name under the user's configuration folder. Rename it with the app.
pub const APP_DIR: &str = "bodyshell-gpui-ce";

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AnimPref {
    /// Follow the system's "Animation effects" setting.
    #[default]
    System,
    On,
    Off,
}

/// Text sizes offered in Settings > Appearance, in percent of the normal size.
pub const FONT_SCALES: [(u32, &str); 4] = [(87, tr_key("Very small")), (93, tr_key("Small")), (100, tr_key("Medium")), (112, tr_key("Large"))];

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    /// The language of the interface: English unless the user chose another.
    pub language: crate::i18n::Lang,
    pub theme: ThemePref,
    /// `#RRGGBB`, or empty for the theme's own accent.
    pub accent_color: String,
    pub backdrop: BackdropPref,
    /// Whether menus, dialogs and islands blur what is under them, inside the window.
    pub glass: bool,
    /// Whether the cards on the page blur what is under them, inside the window (off by default: a blur per card costs
    /// the GPU more on a page full of them).
    pub card_glass: bool,
    /// How much the window's tint hides its material, in percent (0 lets the most through); none for the theme's own
    /// (78 % in the dark theme, 72 % in the light one).
    pub window_tint: Option<u8>,
    /// Whether providers and agents wear their colours (marks, dots, chips, bars); off, their marks are in the text's
    /// ink, for a quieter page.
    pub provider_colors: bool,
    /// Whether frost grows from the corners of the field where a prompt is written (the conversation's composer).
    pub prompt_frost: bool,
    pub animations: AnimPref,
    /// A folder of `<settings folder>/themes`, or empty for none.
    pub theme_folder: String,
    /// An installed font family, or none for the look's own (Instrument Sans, built into the app).
    pub font: Option<String>,
    /// Text size in percent (see [`FONT_SCALES`]).
    pub font_scale: u32,
    /// Whether the navigation pane is folded to its icons.
    pub sidebar_collapsed: bool,
    /// Whether HTML artifacts may load scripts, styles and fonts from three public CDNs (cdnjs, jsDelivr, unpkg) and
    /// images from the web; off, a page reaches only itself and its attachments.
    pub artifact_cdns: bool,
    /// The user's changes to the look's shapes and details, over the theme's (`[style]` in the file; kept last, as a
    /// table follows the plain values in TOML).
    pub style: crate::theme::StyleOverrides,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            language: crate::i18n::Lang::En,
            theme: ThemePref::System,
            accent_color: String::new(),
            backdrop: BackdropPref::Acrylic,
            glass: true,
            card_glass: false,
            window_tint: None,
            provider_colors: true,
            prompt_frost: false,
            animations: AnimPref::System,
            theme_folder: String::new(),
            font: None,
            font_scale: 100,
            sidebar_collapsed: false,
            artifact_cdns: true,
            style: crate::theme::StyleOverrides::default(),
        }
    }
}

impl Global for Settings {}

impl Settings {
    /// What the look reads from the settings (see `theme::set_source`).
    pub fn appearance(&self) -> crate::theme::Appearance {
        crate::theme::Appearance {
            theme: self.theme,
            backdrop: self.backdrop,
            glass: self.glass,
            card_glass: self.card_glass,
            window_tint: self.window_tint,
            animations: self.animations(),
            materials: materials_available(),
        }
    }

    /// Whether animations run: the setting, or the system's own preference.
    pub fn animations(&self) -> bool {
        match self.animations {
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

/// Reads the settings file; a missing or unreadable one gives the defaults (and says why in the log).
pub fn load() -> Settings {
    let Some(path) = file() else { return Settings::default() };
    match std::fs::read_to_string(&path) {
        Ok(text) => toml::from_str(&text).unwrap_or_else(|e| {
            log::warn!("settings: {}: {e}", path.display());
            Settings::default()
        }),
        Err(_) => Settings::default(),
    }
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
    crate::ai::provider::set_colored(cx, |cx| get(cx).provider_colors);
    // @bodyshell:end
    apply_component_theme(cx);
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
    // saved off the UI thread: a slow disk must not hold a click
    SAVING.fetch_add(1, Ordering::SeqCst);
    cx.background_executor()
        .spawn(async move {
            save(&s);
            SAVING.fetch_sub(1, Ordering::SeqCst);
        })
        .detach();
}

/// The saves under way: while one is, the file is older than the settings in use.
static SAVING: AtomicUsize = AtomicUsize::new(0);

/// Takes the settings file as it is on the disk when something else changed it (an agent, through the user layer's
/// change engine, or an undo): applied and redrawn, not saved again. Returns whether the settings changed.
pub fn reload_from_disk(cx: &mut App) -> bool {
    if SAVING.load(Ordering::SeqCst) > 0 {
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
    match cx.global::<Settings>().theme {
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
    let rem = rem_for(cx.global::<Settings>().font_scale);
    Theme::update(cx, |t| t.font_size = gpui_kit::px(rem));
}

/// The size of 1 rem at the normal text size, in px: the one that makes the body text (`text_sm`, 0.875 rem) 13 px.
pub const BASE_REM: f32 = 13.0 / 0.875;

/// The size of 1 rem, in px, for a text size in percent. Pure.
pub fn rem_for(percent: u32) -> f32 {
    BASE_REM * percent.clamp(75, 125) as f32 / 100.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_file_keeps_every_setting_and_missing_ones_take_their_default() {
        let mut s = Settings { theme: ThemePref::Black, accent_color: "#8764B8".into(), backdrop: BackdropPref::MicaAlt, glass: false, window_tint: Some(35), font_scale: 112, ..Default::default() };
        s.style.radius = Some(12.);
        s.style.nav_selected = Some(crate::theme::NavSelected::Text);
        s.style.menu_depth = Some(crate::theme::Depth(20., 56., 0.));
        let text = toml::to_string_pretty(&s).unwrap();
        assert_eq!(toml::from_str::<Settings>(&text).unwrap(), s);
        let partial: Settings = toml::from_str("theme = \"dark\"\n").unwrap();
        assert_eq!(partial.theme, ThemePref::Dark);
        assert_eq!(partial.backdrop, BackdropPref::Acrylic);
        assert!(partial.glass, "the frosted glass is on until it is switched off");
        assert!(!partial.card_glass, "the cards do not blur until that is switched on");
        assert_eq!(partial.window_tint, None, "the window wears its theme's tint until one is chosen");
        assert!(partial.provider_colors, "providers wear their colours until that is switched off");
        assert!(!partial.prompt_frost, "the composer wears no frost until it is switched on");
        assert_eq!(partial.font_scale, 100);
        assert_eq!(partial.style, crate::theme::StyleOverrides::default(), "the look follows the theme until a setting changes it");
    }

    #[test]
    fn the_text_size_stays_within_readable_bounds() {
        assert_eq!(rem_for(100), BASE_REM);
        assert!((rem_for(100) * 0.875 - 13.0).abs() < 1e-4, "the body text is 13 px at the normal size");
        assert_eq!(rem_for(10), BASE_REM * 0.75);
        assert_eq!(rem_for(400), BASE_REM * 1.25);
    }
}
