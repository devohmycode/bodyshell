//! The user's settings: a TOML file in the settings folder (`%APPDATA%\bodyshell\settings.toml` on Windows,
//! `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on macOS; `BODYSHELL_CONFIG_DIR` points it
//! elsewhere). Read once at start-up and written again after each change (see `src/app.rs`).

use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::i18n::Lang;

/// The folder name under the user's configuration folder. Rename it with the app.
pub const APP_DIR: &str = "bodyshell";
/// The variable that puts the settings elsewhere (to try things without touching yours).
pub const CONFIG_DIR_VAR: &str = "BODYSHELL_CONFIG_DIR";

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ThemePref {
    /// Follow the system's light / dark setting.
    #[default]
    System,
    Light,
    Dark,
}

impl ThemePref {
    /// In the order of the Appearance page.
    pub const ALL: [ThemePref; 3] = [ThemePref::System, ThemePref::Light, ThemePref::Dark];
}

/// The material behind the window (Windows 11 22H2 and later; a solid window elsewhere).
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

impl BackdropPref {
    /// In the order of the Appearance page.
    pub const ALL: [BackdropPref; 4] = [BackdropPref::Mica, BackdropPref::MicaAlt, BackdropPref::Acrylic, BackdropPref::Solid];
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub theme: ThemePref,
    /// `#RRGGBB`, or empty for the system's accent colour.
    pub accent_color: String,
    pub backdrop: BackdropPref,
    /// The language of the interface.
    pub language: Lang,
    /// Whether the navigation pane is folded to its icons.
    pub sidebar_collapsed: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self { theme: ThemePref::System, accent_color: String::new(), backdrop: BackdropPref::Mica, language: Lang::default(), sidebar_collapsed: false }
    }
}

impl Settings {
    /// "Restore the default appearance": the defaults, keeping the language and the fold of the pane.
    pub fn restored(&self) -> Self {
        Self { language: self.language, sidebar_collapsed: self.sidebar_collapsed, ..Self::default() }
    }
}

/// The settings folder: `BODYSHELL_CONFIG_DIR` when set, else `APP_DIR` in the user's configuration folder.
pub fn app_dir() -> Option<PathBuf> {
    dir_for(std::env::var_os(CONFIG_DIR_VAR).map(PathBuf::from), dirs::config_dir())
}

/// [`app_dir`] for a given variable and configuration folder. Pure.
pub fn dir_for(variable: Option<PathBuf>, config_dir: Option<PathBuf>) -> Option<PathBuf> {
    match variable {
        Some(dir) if !dir.as_os_str().is_empty() => Some(dir),
        _ => config_dir.map(|d| d.join(APP_DIR)),
    }
}

/// The settings file of a folder.
pub fn file_in(dir: &Path) -> PathBuf {
    dir.join("settings.toml")
}

/// Reads the settings file of a folder; a missing one gives the defaults, an unreadable one too (and says why in
/// the log).
pub fn load(dir: Option<&Path>) -> Settings {
    let Some(path) = dir.map(file_in) else { return Settings::default() };
    match std::fs::read_to_string(&path) {
        Ok(text) => toml::from_str(&text).unwrap_or_else(|e| {
            log::warn!("settings: {}: {e}", path.display());
            Settings::default()
        }),
        Err(_) => Settings::default(),
    }
}

/// Writes the settings file of a folder, creating the folder if needed.
pub fn save(dir: &Path, s: &Settings) -> std::io::Result<()> {
    std::fs::create_dir_all(dir)?;
    let path = file_in(dir);
    let text = toml::to_string_pretty(s).map_err(std::io::Error::other)?;
    // written beside the file and moved over it, so a crash mid-write never leaves half a file
    let tmp = path.with_extension("toml.tmp");
    std::fs::write(&tmp, text)?;
    std::fs::rename(&tmp, &path)
}

/// A new empty folder under the system's temporary folder, for one test.
#[cfg(test)]
pub fn temp_dir(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("{APP_DIR}-test-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_file_keeps_every_setting_and_missing_ones_take_their_default() {
        let dir = temp_dir("settings-file");
        let s = Settings { theme: ThemePref::Dark, accent_color: "#8764B8".into(), backdrop: BackdropPref::MicaAlt, language: Lang::Fr, sidebar_collapsed: true };
        save(&dir, &s).unwrap();
        let text = std::fs::read_to_string(file_in(&dir)).unwrap();
        assert!(text.contains("theme = \"dark\""), "{text}");
        assert!(text.contains("backdrop = \"micaalt\""), "{text}");
        assert_eq!(load(Some(&dir)), s);

        std::fs::write(file_in(&dir), "theme = \"light\"\n").unwrap();
        let partial = load(Some(&dir));
        assert_eq!(partial.theme, ThemePref::Light);
        assert_eq!(partial.backdrop, BackdropPref::Mica);
        assert_eq!(partial.language, Lang::En);

        std::fs::write(file_in(&dir), "theme = 3\n").unwrap();
        assert_eq!(load(Some(&dir)), Settings::default());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_variable_moves_the_settings_folder() {
        let config = Some(PathBuf::from("config"));
        assert_eq!(dir_for(Some(PathBuf::from("elsewhere")), config.clone()), Some(PathBuf::from("elsewhere")));
        assert_eq!(dir_for(Some(PathBuf::new()), config.clone()), Some(PathBuf::from("config").join(APP_DIR)));
        assert_eq!(dir_for(None, config), Some(PathBuf::from("config").join(APP_DIR)));
        assert_eq!(dir_for(None, None), None);
    }

    #[test]
    fn restoring_the_defaults_keeps_the_language_and_the_pane() {
        let s = Settings { theme: ThemePref::Dark, accent_color: "#FF0000".into(), backdrop: BackdropPref::Solid, language: Lang::Fr, sidebar_collapsed: true };
        let r = s.restored();
        assert_eq!(r, Settings { language: Lang::Fr, sidebar_collapsed: true, ..Settings::default() });
    }
}
