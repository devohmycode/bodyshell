//! The user's settings: a TOML file in the settings folder (`%APPDATA%\bodyshell\settings.toml` on Windows,
//! `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on macOS; `BODYSHELL_CONFIG_DIR` points it
//! elsewhere). Read once at start-up and written again after each change (see `Shell::change` in `src/app.rs`).
//!
//! A missing or unreadable file gives the defaults, and a value the app does not know is replaced by its default, so
//! the app always starts. The file is written beside itself first and then moved over, so that a crash never leaves
//! half a file. The folder, the variable and that way of writing follow the `gpui` template of create-bodyshell.

use std::ffi::OsString;
use std::path::{Path, PathBuf};

use eframe::egui::{self, Color32};

use crate::i18n::{Lang, tr};
use crate::theme;

/// The folder name under the user's configuration folder. Rename it with the app.
pub const APP_DIR: &str = "bodyshell";
/// The variable that puts the settings elsewhere (to try things without touching yours).
pub const CONFIG_DIR_VAR: &str = "BODYSHELL_CONFIG_DIR";

/// Light or dark colours.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ThemePref {
    /// Follow the system's light or dark mode.
    #[default]
    System,
    Light,
    Dark,
}

impl ThemePref {
    /// In the order of the Appearance page.
    pub const ALL: [ThemePref; 3] = [ThemePref::System, ThemePref::Light, ThemePref::Dark];

    /// The value in the settings file.
    pub fn key(self) -> &'static str {
        match self {
            ThemePref::System => "system",
            ThemePref::Light => "light",
            ThemePref::Dark => "dark",
        }
    }

    /// The preference egui follows (`src/theme.rs`).
    pub fn preference(self) -> egui::ThemePreference {
        match self {
            ThemePref::System => egui::ThemePreference::System,
            ThemePref::Light => egui::ThemePreference::Light,
            ThemePref::Dark => egui::ThemePreference::Dark,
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

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Settings {
    pub theme: ThemePref,
    /// `#RRGGBB`, or empty for the theme's own accent colour.
    pub accent_color: String,
    /// The language of the interface.
    pub language: Lang,
    /// Whether the navigation pane is folded to its icons.
    pub sidebar_collapsed: bool,
    pub reduce_motion: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: ThemePref::System,
            accent_color: String::new(),
            language: Lang::default(),
            sidebar_collapsed: false,
            reduce_motion: false,
        }
    }
}

impl Settings {
    /// The settings a file holds: each value the app knows, the default for the others.
    pub fn from_toml(text: &str) -> Self {
        let d = Self::default();
        let table = match text.parse::<toml::Table>() {
            Ok(table) => table,
            Err(e) => {
                log::warn!("settings: the file cannot be read, the defaults are used: {e}");
                return d;
            }
        };
        let text_of = |key: &str| table.get(key).and_then(|v| v.as_str()).unwrap_or_default();
        Self {
            theme: ThemePref::ALL.into_iter().find(|t| t.key() == text_of("theme")).unwrap_or(d.theme),
            accent_color: theme::parse_hex(text_of("accent_color")).map(theme::to_hex).unwrap_or_default(),
            language: Lang::ALL.into_iter().find(|l| l.key() == text_of("language")).unwrap_or(d.language),
            sidebar_collapsed: table.get("sidebar_collapsed").and_then(|v| v.as_bool()).unwrap_or(d.sidebar_collapsed),
            reduce_motion: table.get("reduce_motion").and_then(|v| v.as_bool()).unwrap_or(d.reduce_motion),
        }
    }

    /// The file's text, with the values each key takes.
    pub fn to_toml(&self) -> String {
        format!(
            "theme = \"{}\"   # system, light, dark\n\
             accent_color = \"{}\"   # empty for the theme's own colour, or \"#RRGGBB\"\n\
             language = \"{}\"   # en, fr\n\
             reduce_motion = {}   # skip transitions\n\
             sidebar_collapsed = {}   # whether the navigation pane is folded to its icons\n",
            self.theme.key(),
            self.accent_color,
            self.language.key(),
            self.reduce_motion,
            self.sidebar_collapsed
        )
    }

    /// "Restore the default appearance": the theme and the accent go back to their defaults; the language and the
    /// fold of the pane stay as they are.
    pub fn restored(&self) -> Self {
        Self { theme: ThemePref::default(), accent_color: String::new(), ..self.clone() }
    }

    /// The chosen accent colour, or none for the theme's own.
    pub fn accent(&self) -> Option<Color32> {
        theme::parse_hex(&self.accent_color)
    }
}

/// The settings folder: `BODYSHELL_CONFIG_DIR` when set, else `APP_DIR` in the user's configuration folder.
pub fn app_dir() -> Option<PathBuf> {
    dir_for(std::env::var_os(CONFIG_DIR_VAR), dirs::config_dir())
}

/// [`app_dir`] for a given variable and configuration folder. Pure.
pub fn dir_for(variable: Option<OsString>, config_dir: Option<PathBuf>) -> Option<PathBuf> {
    match variable {
        Some(dir) if !dir.is_empty() => Some(PathBuf::from(dir)),
        _ => config_dir.map(|d| d.join(APP_DIR)),
    }
}

/// The settings file of a folder.
pub fn file_in(dir: &Path) -> PathBuf {
    dir.join("settings.toml")
}

/// Reads the settings file of a folder; a missing one gives the defaults.
pub fn load(dir: Option<&Path>) -> Settings {
    match dir.map(file_in).map(std::fs::read_to_string) {
        Some(Ok(text)) => Settings::from_toml(&text),
        _ => Settings::default(),
    }
}

/// Writes the settings file of a folder, creating the folder if needed.
pub fn save(dir: &Path, s: &Settings) -> std::io::Result<()> {
    std::fs::create_dir_all(dir)?;
    let path = file_in(dir);
    // written beside the file and moved over it, so a crash mid-write never leaves half a file
    let tmp = path.with_extension("toml.tmp");
    std::fs::write(&tmp, s.to_toml())?;
    std::fs::rename(&tmp, &path)
}

/// A new empty folder under the system's temporary folder, for one test.
#[cfg(test)]
pub fn temp_dir(name: &str) -> PathBuf {
    let nanos = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
    let dir = std::env::temp_dir().join(format!("{APP_DIR}-test-{name}-{}-{nanos}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_file_keeps_every_setting_and_is_read_back() {
        let dir = temp_dir("settings-file");
        let s = Settings {
            theme: ThemePref::Dark,
            accent_color: "#8764B8".into(),
            reduce_motion: true,
            language: Lang::Fr,
            sidebar_collapsed: true,
        };
        save(&dir, &s).unwrap();
        let text = std::fs::read_to_string(file_in(&dir)).unwrap();
        assert!(text.contains("theme = \"dark\""), "{text}");
        assert!(text.contains("accent_color = \"#8764B8\""), "{text}");
        assert!(text.contains("language = \"fr\""), "{text}");
        assert!(text.contains("sidebar_collapsed = true"), "{text}");
        assert_eq!(load(Some(&dir)), s);
        assert!(
            !file_in(&dir).with_extension("toml.tmp").exists(),
            "the temporary file is moved over the settings file"
        );
        // the defaults too come back as they were written
        save(&dir, &Settings::default()).unwrap();
        assert_eq!(load(Some(&dir)), Settings::default());
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn a_missing_file_or_an_unknown_value_gives_the_default() {
        assert_eq!(load(None), Settings::default());
        assert_eq!(load(Some(Path::new("this folder does not exist"))), Settings::default());
        assert_eq!(Settings::from_toml("this is not = = toml"), Settings::default());
        // each value is read on its own: the ones the app knows are kept
        let s = Settings::from_toml(
            "theme = \"purple\"\naccent_color = \"red\"\nlanguage = \"fr\"\nsidebar_collapsed = \"yes\"\n",
        );
        assert_eq!(s, Settings { language: Lang::Fr, ..Settings::default() });
        // a file that holds only some of the keys, and keys of another app
        let s = Settings::from_toml("theme = \"light\"\nbackdrop = \"mica\"\naccent_color = \"8764b8\"\n");
        assert_eq!(s, Settings { theme: ThemePref::Light, accent_color: "#8764B8".into(), ..Settings::default() });
    }

    #[test]
    fn the_variable_moves_the_settings_folder() {
        let config = Some(PathBuf::from("config"));
        assert_eq!(dir_for(Some(OsString::from("elsewhere")), config.clone()), Some(PathBuf::from("elsewhere")));
        // empty or unset: the app's own folder in the user's configuration folder
        assert_eq!(dir_for(Some(OsString::new()), config.clone()), Some(PathBuf::from("config").join(APP_DIR)));
        assert_eq!(dir_for(None, config), Some(PathBuf::from("config").join(APP_DIR)));
        assert_eq!(dir_for(None, None), None);
    }

    #[test]
    fn the_settings_folder_and_the_variable_carry_the_apps_name() {
        // Two apps made from the template must not share their settings: each keeps them under the name of its
        // package. If you rename one of the two on purpose, change this test with it.
        let package = env!("CARGO_PKG_NAME");
        assert_eq!(APP_DIR, package);
        assert_eq!(CONFIG_DIR_VAR, format!("{}_CONFIG_DIR", package.replace('-', "_").to_uppercase()));
    }

    #[test]
    fn restoring_the_defaults_keeps_the_language_and_the_pane() {
        let s = Settings {
            theme: ThemePref::Dark,
            accent_color: "#FF0000".into(),
            reduce_motion: false,
            language: Lang::Fr,
            sidebar_collapsed: true,
        };
        assert_eq!(s.restored(), Settings { language: Lang::Fr, sidebar_collapsed: true, ..Settings::default() });
    }
}
