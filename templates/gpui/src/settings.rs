//! The user's settings: a TOML file in the settings folder (`%APPDATA%\bodyshell\settings.toml` on Windows,
//! `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on macOS; `BODYSHELL_CONFIG_DIR` points it
//! elsewhere). Kept as a GPUI global; [`update`] changes them, applies them and saves.
//!
//! The appearance settings and their meaning come from rustyfiles (`rf-app/src/settings.rs`, MIT).

use std::path::PathBuf;

use gpui_kit::{App, BorrowAppContext as _, Global, Window, WindowBackgroundAppearance};
use serde::{Deserialize, Serialize};

use crate::i18n::{Lang, tr_key};
use crate::theme::{self, Palette};

/// The folder name under the user's configuration folder. Rename it with the app.
pub const APP_DIR: &str = "bodyshell";

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ThemePref {
    /// Follow the system's light / dark setting.
    #[default]
    System,
    Light,
    Dark,
    /// Pure black, for OLED screens.
    Black,
}

/// The material behind the window (Windows 11 22H2 and later; opaque elsewhere).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BackdropPref {
    #[default]
    Mica,
    MicaAlt,
    Acrylic,
    /// No material: the palette paints an opaque window.
    Solid,
}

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
pub const FONT_SCALES: [(u32, &str); 4] = [(87, tr_key("Very small")), (93, tr_key("Small")), (100, tr_key("Normal")), (112, tr_key("Large"))];

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub theme: ThemePref,
    /// `#RRGGBB`, or empty for the system's accent colour.
    pub accent_color: String,
    pub backdrop: BackdropPref,
    pub animations: AnimPref,
    /// A folder of `<settings folder>/themes`, or empty for none.
    pub theme_folder: String,
    /// An installed font family, or none for the system's own.
    pub font: Option<String>,
    /// Text size in percent (see [`FONT_SCALES`]).
    pub font_scale: u32,
    /// Whether the navigation pane is folded to its icons.
    pub sidebar_collapsed: bool,
    /// The language of the interface.
    pub language: Lang,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: ThemePref::System,
            accent_color: String::new(),
            backdrop: BackdropPref::Mica,
            animations: AnimPref::System,
            theme_folder: String::new(),
            font: None,
            font_scale: 100,
            sidebar_collapsed: false,
            language: Lang::default(),
        }
    }
}

impl Global for Settings {}

impl Settings {
    /// Whether animations run: the setting, or the system's own preference.
    pub fn animations(&self) -> bool {
        match self.animations {
            AnimPref::On => true,
            AnimPref::Off => false,
            AnimPref::System => crate::platform::system_animations(),
        }
    }

    /// What follows the settings outside GPUI: the accent override, the theme folder and the language.
    fn apply_side_effects(&self) {
        crate::i18n::set(self.language);
        crate::accent::set_override(crate::accent::parse_hex(&self.accent_color));
        crate::themes::set(&self.theme_folder);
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
    crate::accent::set_system(crate::platform::accent_palette);
    theme::set_source(cx, palette);
    apply_component_theme(cx);
}

/// The palette a window wears now: the theme chosen (or the system's), the window made opaque when there is no
/// material behind it, then the colours of the user's theme folder over it.
fn palette(window: &Window, cx: &App) -> Palette {
    let s = get(cx);
    let mut p = match s.theme {
        ThemePref::Light => Palette::light(),
        ThemePref::Dark => Palette::dark(),
        ThemePref::Black => Palette::black(),
        ThemePref::System => Palette::of_system(window),
    };
    if s.theme != ThemePref::Black && (s.backdrop == BackdropPref::Solid || !materials_available()) {
        p.window_bg = theme::hex(if p.dark { 0x202020 } else { 0xF3F3F3 });
    }
    crate::themes::apply(&mut p);
    p
}

pub fn get(cx: &App) -> &Settings {
    cx.global::<Settings>()
}

/// Whether the window can have a material (see `platform::materials_available`).
pub fn materials_available() -> bool {
    crate::platform::materials_available()
}

/// The material a window may ask for: the one wanted where the system has materials, else opaque.
pub fn window_material(wanted: WindowBackgroundAppearance) -> WindowBackgroundAppearance {
    match wanted {
        WindowBackgroundAppearance::Transparent | WindowBackgroundAppearance::Opaque => wanted,
        _ if materials_available() => wanted,
        _ => WindowBackgroundAppearance::Opaque,
    }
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
    cx.background_executor().spawn(async move { save(&s) }).detach();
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
    // the chosen font, else Windows 11's own typeface when present
    if let Some(f) = cx.global::<Settings>().font.clone() {
        Theme::update(cx, |t| t.font_family = f.into());
    } else if let Some(f) = crate::platform::default_font() {
        Theme::update(cx, |t| t.font_family = f.into());
    }
    // the text size: the window's base size (1 rem), which every text and spacing step is given in
    let rem = rem_for(cx.global::<Settings>().font_scale);
    Theme::update(cx, |t| t.font_size = gpui_kit::px(rem));
}

/// The size of 1 rem, in px, for a text size in percent. Pure.
pub fn rem_for(percent: u32) -> f32 {
    16.0 * percent.clamp(75, 125) as f32 / 100.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_file_keeps_every_setting_and_missing_ones_take_their_default() {
        let s = Settings { theme: ThemePref::Black, accent_color: "#8764B8".into(), backdrop: BackdropPref::MicaAlt, font_scale: 112, language: Lang::Fr, ..Default::default() };
        let text = toml::to_string_pretty(&s).unwrap();
        assert_eq!(toml::from_str::<Settings>(&text).unwrap(), s);
        let partial: Settings = toml::from_str("theme = \"dark\"\n").unwrap();
        assert_eq!(partial.theme, ThemePref::Dark);
        assert_eq!(partial.backdrop, BackdropPref::Mica);
        assert_eq!(partial.font_scale, 100);
        assert_eq!(partial.language, Lang::En);
    }

    #[test]
    fn the_text_size_stays_within_readable_bounds() {
        assert_eq!(rem_for(100), 16.0);
        assert_eq!(rem_for(112), 17.92);
        assert_eq!(rem_for(10), 12.0);
        assert_eq!(rem_for(400), 20.0);
    }
}
