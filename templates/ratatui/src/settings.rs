//! The user's settings: a TOML file in the settings folder (`%APPDATA%\bodyshell\settings.toml` on Windows,
//! `$XDG_CONFIG_HOME/bodyshell` or `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on macOS;
//! `BODYSHELL_CONFIG_DIR` points it elsewhere).
//!
//! A missing or unreadable file gives the defaults, and a value the app does not know is replaced by its default. The
//! file is written when a setting changes, beside itself first and then moved over, so that a crash never leaves half
//! a file. Taken from the `gpui` template's `src/settings.rs`, itself from rustyfiles (MIT).

use std::ffi::OsString;
use std::path::{Path, PathBuf};

use crate::i18n::tr;

/// The folder name under the user's configuration folder. Rename it with the app.
pub const APP_DIR: &str = "bodyshell";

/// The variable that points the settings at another folder (tests use it).
pub const CONFIG_DIR_VAR: &str = "BODYSHELL_CONFIG_DIR";

/// Light or dark colours.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ThemePref {
    /// The terminal's own background, where it can be told; else dark.
    #[default]
    System,
    Dark,
    Light,
}

impl ThemePref {
    /// In the order the Appearance page shows them.
    pub const ALL: [ThemePref; 3] = [ThemePref::System, ThemePref::Dark, ThemePref::Light];

    pub fn label(self) -> &'static str {
        match self {
            ThemePref::System => tr("System"),
            ThemePref::Dark => tr("Dark"),
            ThemePref::Light => tr("Light"),
        }
    }

    fn key(self) -> &'static str {
        match self {
            ThemePref::System => "system",
            ThemePref::Dark => "dark",
            ThemePref::Light => "light",
        }
    }
}

/// The language of the interface.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum LangPref {
    /// The system's (`LC_ALL`, `LC_MESSAGES`, `LANG`, the user's language on Windows), English when it is not French.
    #[default]
    System,
    En,
    Fr,
}

impl LangPref {
    pub const ALL: [LangPref; 3] = [LangPref::System, LangPref::En, LangPref::Fr];

    fn key(self) -> &'static str {
        match self {
            LangPref::System => "system",
            LangPref::En => "en",
            LangPref::Fr => "fr",
        }
    }
}

/// The characters boxes, checks and pointers are drawn with.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum SymbolsPref {
    #[default]
    Unicode,
    Ascii,
}

impl SymbolsPref {
    pub const ALL: [SymbolsPref; 2] = [SymbolsPref::Unicode, SymbolsPref::Ascii];

    /// The set's name, the same in every language.
    pub fn label(self) -> &'static str {
        match self {
            SymbolsPref::Unicode => "Unicode",
            SymbolsPref::Ascii => "ASCII",
        }
    }

    fn key(self) -> &'static str {
        match self {
            SymbolsPref::Unicode => "unicode",
            SymbolsPref::Ascii => "ascii",
        }
    }
}

/// The value whose key is `key` among `all`, if there is one.
fn by_key<T: Copy>(all: &[T], key: impl Fn(T) -> &'static str, text: &str) -> Option<T> {
    all.iter().copied().find(|v| key(*v) == text)
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Settings {
    pub theme: ThemePref,
    pub language: LangPref,
    pub symbols: SymbolsPref,
    /// Whether the navigation pane is unfolded (Ctrl+B).
    pub pane: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self { theme: ThemePref::System, language: LangPref::System, symbols: SymbolsPref::Unicode, pane: true }
    }
}

impl Settings {
    /// The settings a file holds: each value the app knows, the default for the others.
    pub fn from_toml(text: &str) -> Self {
        let d = Self::default();
        let Ok(table) = text.parse::<toml::Table>() else { return d };
        let text_of = |key: &str| table.get(key).and_then(|v| v.as_str()).unwrap_or_default().to_string();
        Self {
            theme: by_key(&ThemePref::ALL, ThemePref::key, &text_of("theme")).unwrap_or(d.theme),
            language: by_key(&LangPref::ALL, LangPref::key, &text_of("language")).unwrap_or(d.language),
            symbols: by_key(&SymbolsPref::ALL, SymbolsPref::key, &text_of("symbols")).unwrap_or(d.symbols),
            pane: table.get("pane").and_then(|v| v.as_bool()).unwrap_or(d.pane),
        }
    }

    /// The file's text, with the values each key takes.
    pub fn to_toml(&self) -> String {
        format!(
            "theme = \"{}\"      # system, dark, light\nlanguage = \"{}\"   # system, en, fr\nsymbols = \"{}\"   # unicode, ascii\npane = {}           # whether the navigation pane is unfolded\n",
            self.theme.key(),
            self.language.key(),
            self.symbols.key(),
            self.pane
        )
    }

    /// The defaults of the Appearance page's "Restore the defaults": the theme and the symbols; the language and the
    /// pane stay as they are.
    pub fn restored(&self) -> Self {
        let d = Self::default();
        Self { theme: d.theme, symbols: d.symbols, ..self.clone() }
    }
}

/// The settings folder: the variable's folder when it is set, else the app's folder in the user's configuration folder.
pub fn dir_from(var: Option<OsString>) -> Option<PathBuf> {
    match var {
        Some(dir) if !dir.is_empty() => Some(PathBuf::from(dir)),
        _ => dirs::config_dir().map(|d| d.join(APP_DIR)),
    }
}

/// The settings file, `settings.toml` in the settings folder (none on a system with no configuration folder).
pub fn file() -> Option<PathBuf> {
    dir_from(std::env::var_os(CONFIG_DIR_VAR)).map(|d| d.join("settings.toml"))
}

/// Reads a settings file; a missing or unreadable one gives the defaults.
pub fn load_from(path: &Path) -> Settings {
    std::fs::read_to_string(path).map(|text| Settings::from_toml(&text)).unwrap_or_default()
}

/// Writes a settings file: beside itself first, then moved over it.
pub fn save_to(path: &Path, s: &Settings) -> std::io::Result<()> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("toml.tmp");
    std::fs::write(&tmp, s.to_toml())?;
    std::fs::rename(&tmp, path)
}

#[cfg(test)]
pub mod tests {
    use super::*;

    /// A new empty folder under the system's temporary folder, for one test.
    pub fn temp_dir(name: &str) -> PathBuf {
        let nanos = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let dir = std::env::temp_dir().join(format!("{APP_DIR}-test-{name}-{}-{nanos}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn the_file_keeps_every_setting_and_is_read_back() {
        let dir = temp_dir("settings");
        let path = dir.join("settings.toml");
        let s = Settings { theme: ThemePref::Light, language: LangPref::Fr, symbols: SymbolsPref::Ascii, pane: false };
        save_to(&path, &s).unwrap();
        assert_eq!(load_from(&path), s);
        assert!(!path.with_extension("toml.tmp").exists(), "the temporary file is moved over the settings file");
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn a_missing_file_or_an_unknown_value_gives_the_default() {
        assert_eq!(load_from(Path::new("this folder does not exist/settings.toml")), Settings::default());
        assert_eq!(Settings::from_toml("this is not = = toml"), Settings::default());
        let s = Settings::from_toml("theme = \"purple\"\nlanguage = \"fr\"\nsymbols = 3\npane = \"yes\"\n");
        assert_eq!(s, Settings { language: LangPref::Fr, ..Settings::default() });
    }

    #[test]
    fn the_variable_points_the_settings_at_another_folder() {
        assert_eq!(dir_from(Some(OsString::from("/tmp/elsewhere"))), Some(PathBuf::from("/tmp/elsewhere")));
        // empty or unset: the user's configuration folder
        assert_eq!(dir_from(Some(OsString::new())), dirs::config_dir().map(|d| d.join(APP_DIR)));
        assert_eq!(dir_from(None), dirs::config_dir().map(|d| d.join(APP_DIR)));
    }

    #[test]
    fn restoring_the_defaults_keeps_the_language_and_the_pane() {
        let s = Settings { theme: ThemePref::Light, language: LangPref::Fr, symbols: SymbolsPref::Ascii, pane: false };
        assert_eq!(s.restored(), Settings { language: LangPref::Fr, pane: false, ..Settings::default() });
    }
}
