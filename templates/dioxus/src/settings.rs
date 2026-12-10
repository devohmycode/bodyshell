//! The user's settings: a TOML file, `settings.toml`, in the app's settings folder (`%APPDATA%\bodyshell-dioxus` on
//! Windows, `~/.config/bodyshell-dioxus` on Linux, `~/Library/Application Support/bodyshell-dioxus` on macOS; the
//! `BODYSHELL_CONFIG_DIR` variable points it elsewhere).
//!
//! They live in the [`SETTINGS`] signal: a component that reads it is drawn again when they change. [`update`]
//! changes them and saves; [`preview`] changes them without saving (a slider being dragged) and [`commit`] saves.

use std::ffi::OsString;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use dioxus::prelude::*;
use serde::{Deserialize, Serialize};

use crate::i18n::{Lang, tr};

/// The folder name under the user's configuration folder. Rename it with the app.
pub const APP_DIR: &str = "bodyshell-dioxus";
/// The variable that moves the settings folder (to try things without touching yours).
pub const CONFIG_DIR_VAR: &str = "BODYSHELL_CONFIG_DIR";
/// The settings file, in the settings folder.
const FILE_NAME: &str = "settings.toml";

/// The frosted veil's strength, in percent of opacity: its default and its highest value.
pub const VEIL_DEFAULT: u32 = 15;
pub const VEIL_MAX: u32 = 40;

/// Light or dark, or the system's choice.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ThemePref {
    /// Follow the system's light or dark setting.
    #[default]
    System,
    Light,
    Dark,
}

impl ThemePref {
    pub const ALL: [ThemePref; 3] = [ThemePref::System, ThemePref::Light, ThemePref::Dark];

    /// The name the style sheets and the settings file use.
    pub fn key(self) -> &'static str {
        match self {
            ThemePref::System => "system",
            ThemePref::Light => "light",
            ThemePref::Dark => "dark",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            ThemePref::System => tr("System"),
            ThemePref::Light => tr("Light"),
            ThemePref::Dark => tr("Dark"),
        }
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub theme: ThemePref,
    /// `#RRGGBB`, or empty for the theme's own accent.
    pub accent_color: String,
    /// Whether the frosted veil lies over the window.
    pub veil: bool,
    /// The veil's strength, in percent (0 to [`VEIL_MAX`]).
    pub veil_strength: u32,
    /// The language of the interface.
    pub language: Lang,
    /// Whether the navigation pane is folded to its icons.
    pub nav_folded: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self { theme: ThemePref::System, accent_color: String::new(), veil: true, veil_strength: VEIL_DEFAULT, language: Lang::En, nav_folded: false }
    }
}

impl Settings {
    /// The default appearance, keeping the language and the fold of the pane.
    pub fn restored(&self) -> Settings {
        Settings { language: self.language, nav_folded: self.nav_folded, ..Settings::default() }
    }
}

static LAUNCH: OnceLock<Settings> = OnceLock::new();

/// Keeps the settings read at launch, which [`SETTINGS`] starts from (read once, before the window opens).
pub fn remember_launch(s: Settings) {
    let _ = LAUNCH.set(s);
}

/// The settings in use.
pub static SETTINGS: GlobalSignal<Settings> = Signal::global(|| LAUNCH.get().cloned().unwrap_or_else(load));

/// The language of the interface, as the settings in use say (read by a component, it redraws it on a change).
pub fn language() -> Lang {
    SETTINGS.read().language
}

/// Changes the settings without saving them.
pub fn preview(f: impl FnOnce(&mut Settings)) {
    let mut next = SETTINGS.peek().clone();
    f(&mut next);
    next.veil_strength = next.veil_strength.min(VEIL_MAX);
    if next != *SETTINGS.peek() {
        *SETTINGS.write() = next;
    }
}

/// Saves the settings in use.
pub fn commit() {
    let s = SETTINGS.peek().clone();
    if let Some(path) = file()
        && let Err(e) = write(&path, &s)
    {
        eprintln!("settings: could not save {}: {e}", path.display());
    }
}

/// Changes the settings and saves them.
pub fn update(f: impl FnOnce(&mut Settings)) {
    preview(f);
    commit();
}

/// The settings folder: the variable's, else the app's folder in the user's configuration folder.
pub fn dir() -> Option<PathBuf> {
    dir_from(std::env::var_os(CONFIG_DIR_VAR), dirs::config_dir())
}

/// [`dir`], from the variable's value and the configuration folder. Pure.
fn dir_from(var: Option<OsString>, config: Option<PathBuf>) -> Option<PathBuf> {
    match var {
        Some(dir) if !dir.is_empty() => Some(PathBuf::from(dir)),
        _ => config.map(|c| c.join(APP_DIR)),
    }
}

fn file() -> Option<PathBuf> {
    dir().map(|d| d.join(FILE_NAME))
}

/// Reads the settings file; a missing or unreadable one gives the defaults.
pub fn load() -> Settings {
    file().map(|path| read(&path)).unwrap_or_default()
}

/// Reads a settings file; a key it lacks takes its default, and a file that cannot be read gives the defaults.
fn read(path: &Path) -> Settings {
    match std::fs::read_to_string(path) {
        Ok(text) => toml::from_str(&text).unwrap_or_else(|e| {
            eprintln!("settings: {}: {e}", path.display());
            Settings::default()
        }),
        Err(_) => Settings::default(),
    }
}

/// Writes a settings file, beside it first and then over it, so that a crash never leaves half a file.
fn write(path: &Path, s: &Settings) -> std::io::Result<()> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let text = toml::to_string_pretty(s).map_err(std::io::Error::other)?;
    let tmp = path.with_extension("toml.tmp");
    std::fs::write(&tmp, text)?;
    std::fs::rename(&tmp, path)
}

/// Opens the settings folder in the system's file manager, creating it first when it is not there yet.
pub fn open_dir() {
    let Some(dir) = dir() else { return };
    if let Err(e) = std::fs::create_dir_all(&dir) {
        eprintln!("settings: could not create {}: {e}", dir.display());
        return;
    }
    let opener = if cfg!(windows) {
        "explorer"
    } else if cfg!(target_os = "macos") {
        "open"
    } else {
        "xdg-open"
    };
    if let Err(e) = std::process::Command::new(opener).arg(&dir).spawn() {
        eprintln!("settings: could not open {}: {e}", dir.display());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_file_names_each_language_by_its_key() {
        for (lang, _) in Lang::ALL {
            let text = toml::to_string(&Settings { language: lang, ..Default::default() }).unwrap();
            assert!(text.contains(&format!("language = \"{}\"", lang.key())), "{text}");
        }
    }

    #[test]
    fn the_file_keeps_every_setting_and_missing_ones_take_their_default() {
        let s = Settings { theme: ThemePref::Dark, accent_color: "#2F7F7A".into(), veil: false, veil_strength: 30, language: Lang::Fr, nav_folded: true };
        let text = toml::to_string_pretty(&s).unwrap();
        assert_eq!(toml::from_str::<Settings>(&text).unwrap(), s);
        let partial: Settings = toml::from_str("theme = \"light\"\n").unwrap();
        assert_eq!(partial.theme, ThemePref::Light);
        assert!(partial.veil);
        assert_eq!(partial.veil_strength, VEIL_DEFAULT);
        assert_eq!(partial.language, Lang::En);
    }

    #[test]
    fn a_changed_setting_is_read_back_from_the_settings_folder() {
        let dir = std::env::temp_dir().join(format!("{APP_DIR}-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        // SAFETY: the only test that touches the environment; the others read no variable.
        unsafe { std::env::set_var(CONFIG_DIR_VAR, &dir) };
        assert_eq!(load(), Settings::default(), "no file yet: the defaults");
        let changed = Settings { theme: ThemePref::Light, language: Lang::Fr, veil_strength: 25, ..Settings::default() };
        write(&file().unwrap(), &changed).unwrap();
        assert!(dir.join(FILE_NAME).is_file());
        assert_eq!(load(), changed, "the next launch reads what was saved");
        let text = std::fs::read_to_string(dir.join(FILE_NAME)).unwrap();
        assert!(text.contains("theme = \"light\"") && text.contains("language = \"fr\""), "{text}");
        unsafe { std::env::remove_var(CONFIG_DIR_VAR) };
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_variable_moves_the_settings_folder() {
        let config = Some(PathBuf::from("config"));
        assert_eq!(dir_from(Some("elsewhere".into()), config.clone()), Some(PathBuf::from("elsewhere")));
        assert_eq!(dir_from(Some("".into()), config.clone()), Some(PathBuf::from("config").join(APP_DIR)));
        assert_eq!(dir_from(None, config), Some(PathBuf::from("config").join(APP_DIR)));
    }

    #[test]
    fn an_unreadable_file_gives_the_defaults() {
        let dir = std::env::temp_dir().join(format!("{APP_DIR}-bad-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join(FILE_NAME);
        std::fs::write(&path, "theme = 3\n").unwrap();
        assert_eq!(read(&path), Settings::default());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn restoring_the_defaults_keeps_the_language_and_the_pane() {
        let s = Settings { theme: ThemePref::Dark, accent_color: "#B4443A".into(), veil: false, veil_strength: 5, language: Lang::Fr, nav_folded: true };
        let r = s.restored();
        assert_eq!(r.language, Lang::Fr);
        assert!(r.nav_folded);
        assert_eq!(r.theme, ThemePref::System);
        assert_eq!(r.accent_color, "");
        assert!(r.veil);
        assert_eq!(r.veil_strength, VEIL_DEFAULT);
    }
}
