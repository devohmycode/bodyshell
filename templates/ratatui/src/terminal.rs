//! Everything about the terminal: taking it and giving it back as it was (main screen, cursor, line mode, colours),
//! even after a panic, and what it can show (colour depth, Unicode, the system's language, a light or dark background).

use std::io::{self, stdout};

use ratatui::DefaultTerminal;
use ratatui::Terminal;
use ratatui::backend::CrosstermBackend;
use ratatui::crossterm::cursor::Show;
use ratatui::crossterm::event::{DisableMouseCapture, EnableMouseCapture};
use ratatui::crossterm::execute;
use ratatui::crossterm::terminal::{EnterAlternateScreen, LeaveAlternateScreen, disable_raw_mode, enable_raw_mode};

use crate::i18n::Lang;
use crate::theme::ColorDepth;

/// The variable that asks for ASCII symbols (`BODYSHELL_ASCII=1`).
pub const ASCII_VAR: &str = "BODYSHELL_ASCII";

/// Takes the terminal: raw mode (keys arrive one by one), the alternate screen, mouse reports.
pub fn enter() -> io::Result<DefaultTerminal> {
    let taken = enable_raw_mode().and_then(|()| execute!(stdout(), EnterAlternateScreen, EnableMouseCapture));
    if let Err(e) = taken {
        let _ = leave();
        return Err(e);
    }
    Terminal::new(CrosstermBackend::new(stdout()))
}

/// Gives the terminal back as it was. Every step runs, even after one fails.
pub fn leave() -> io::Result<()> {
    let screen = execute!(stdout(), DisableMouseCapture, LeaveAlternateScreen, Show);
    let mode = disable_raw_mode();
    screen.and(mode)
}

/// A panic gives the terminal back before its message is printed, so that the message is readable and the shell
/// usable. Install it before [`enter`].
pub fn install_panic_hook() {
    install_panic_hook_with(|| {
        let _ = leave();
    });
}

fn install_panic_hook_with(restore: fn()) {
    let previous = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        restore();
        previous(info);
    }));
}

/// What the terminal can show and what the system says, read once at start-up from the environment.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Env {
    pub depth: ColorDepth,
    /// The variable the colour depth comes from (`COLORTERM`, `TERM`, `NO_COLOR`), if any.
    pub depth_from: Option<&'static str>,
    /// ASCII symbols are asked for by `BODYSHELL_ASCII` or by a locale that is not UTF-8, whatever the setting.
    pub ascii_forced: bool,
    /// The system's language.
    pub lang: Lang,
    /// Whether the terminal's background is dark: `COLORFGBG` where the terminal sets it, else dark.
    pub dark: bool,
    /// The terminal's name, where it gives one (`TERM_PROGRAM`, Windows Terminal, `TERM`).
    pub terminal: Option<String>,
}

impl Env {
    /// The environment of this process.
    pub fn detect() -> Self {
        Self::from_vars(|k| std::env::var(k).ok(), cfg!(windows), os_locale())
    }

    /// The environment that `var` describes; `windows` and `os_locale` (the user's language on Windows) stand for the
    /// system. Pure, for the tests.
    pub fn from_vars(var: impl Fn(&str) -> Option<String>, windows: bool, os_locale: Option<String>) -> Self {
        let set = |k: &str| var(k).filter(|v| !v.is_empty());
        let (depth, depth_from) = if var("NO_COLOR").is_some() {
            (ColorDepth::NoColor, Some("NO_COLOR"))
        } else if set("COLORTERM").is_some_and(|v| matches!(v.to_ascii_lowercase().as_str(), "truecolor" | "24bit")) {
            (ColorDepth::TrueColor, Some("COLORTERM"))
        } else if set("WT_SESSION").is_some() {
            // Windows Terminal draws 24-bit colours but sets neither COLORTERM nor TERM
            (ColorDepth::TrueColor, Some("WT_SESSION"))
        } else if set("TERM").is_some_and(|v| v.contains("256")) {
            (ColorDepth::Ansi256, Some("TERM"))
        } else {
            (ColorDepth::Ansi16, None)
        };
        // the console of Windows takes Unicode whatever the code page; elsewhere the locale says
        let utf8 = windows
            || ["LC_ALL", "LC_CTYPE", "LANG"].iter().find_map(|k| set(k)).is_none_or(|v| {
                let v = v.to_ascii_lowercase();
                v.contains("utf-8") || v.contains("utf8")
            });
        let ascii_forced = set(ASCII_VAR).is_some_and(|v| v != "0") || !utf8;
        let locale = ["LC_ALL", "LC_MESSAGES", "LANG"].iter().find_map(|k| set(k)).or(if windows { os_locale } else { None });
        let lang = locale.map(|l| Lang::from_locale(&l)).unwrap_or_default();
        // COLORFGBG is "foreground;background" (or "fg;default;bg"): colours 7 and 9 to 15 are light backgrounds
        let dark = set("COLORFGBG")
            .and_then(|v| v.rsplit(';').next().and_then(|bg| bg.trim().parse::<u8>().ok()))
            .is_none_or(|bg| !(bg == 7 || (9..=15).contains(&bg)));
        let terminal = set("TERM_PROGRAM").or_else(|| set("WT_SESSION").map(|_| "Windows Terminal".to_string())).or_else(|| set("TERM"));
        Self { depth, depth_from, ascii_forced, lang, dark, terminal }
    }

    /// A truecolor, Unicode, English terminal with a dark background: what the rendering tests draw on.
    #[cfg(test)]
    pub fn plain() -> Self {
        Self { depth: ColorDepth::TrueColor, depth_from: Some("COLORTERM"), ascii_forced: false, lang: Lang::En, dark: true, terminal: None }
    }
}

/// The user's language on Windows (`fr-FR`), which sets no `LANG`.
#[cfg(windows)]
fn os_locale() -> Option<String> {
    sys_locale::get_locale()
}

#[cfg(not(windows))]
fn os_locale() -> Option<String> {
    None
}

#[cfg(test)]
mod tests {
    use std::collections::HashMap;
    use std::sync::atomic::{AtomicBool, Ordering};

    use super::*;

    fn env(vars: &[(&str, &str)]) -> Env {
        let map: HashMap<String, String> = vars.iter().map(|(k, v)| (k.to_string(), v.to_string())).collect();
        Env::from_vars(|k| map.get(k).cloned(), false, None)
    }

    #[test]
    fn the_colour_depth_follows_no_color_colorterm_then_term() {
        assert_eq!(env(&[("COLORTERM", "truecolor"), ("TERM", "xterm-256color")]).depth, ColorDepth::TrueColor);
        assert_eq!(env(&[("COLORTERM", "24bit")]).depth, ColorDepth::TrueColor);
        let e = env(&[("WT_SESSION", "5a1b"), ("TERM", "xterm-256color")]);
        assert_eq!((e.depth, e.depth_from), (ColorDepth::TrueColor, Some("WT_SESSION")));
        assert_eq!(env(&[("COLORTERM", "truecolor"), ("WT_SESSION", "5a1b")]).depth_from, Some("COLORTERM"));
        assert_eq!(env(&[("WT_SESSION", "")]).depth, ColorDepth::Ansi16);
        assert_eq!(env(&[("TERM", "xterm-256color")]).depth, ColorDepth::Ansi256);
        assert_eq!(env(&[("TERM", "xterm")]).depth, ColorDepth::Ansi16);
        assert_eq!(env(&[]).depth, ColorDepth::Ansi16);
        // NO_COLOR, whatever its value, turns every colour off
        let e = env(&[("NO_COLOR", ""), ("COLORTERM", "truecolor")]);
        assert_eq!((e.depth, e.depth_from), (ColorDepth::NoColor, Some("NO_COLOR")));
    }

    #[test]
    fn ascii_comes_from_the_variable_or_a_locale_without_utf8() {
        assert!(!env(&[("LANG", "en_US.UTF-8")]).ascii_forced);
        assert!(!env(&[]).ascii_forced);
        assert!(env(&[(ASCII_VAR, "1"), ("LANG", "en_US.UTF-8")]).ascii_forced);
        assert!(!env(&[(ASCII_VAR, "0")]).ascii_forced);
        assert!(env(&[("LANG", "C")]).ascii_forced);
        assert!(env(&[("LC_ALL", "POSIX"), ("LANG", "en_US.UTF-8")]).ascii_forced);
        // Windows' console takes Unicode
        assert!(!Env::from_vars(|k| (k == "LANG").then(|| "C".to_string()), true, None).ascii_forced);
    }

    #[test]
    fn the_system_language_reads_lc_all_lc_messages_then_lang_then_windows() {
        assert_eq!(env(&[("LANG", "fr_FR.UTF-8")]).lang, Lang::Fr);
        assert_eq!(env(&[("LC_MESSAGES", "en_US.UTF-8"), ("LANG", "fr_FR.UTF-8")]).lang, Lang::En);
        assert_eq!(env(&[("LC_ALL", "fr_CA.UTF-8"), ("LC_MESSAGES", "en_US.UTF-8")]).lang, Lang::Fr);
        assert_eq!(env(&[("LANG", "de_DE.UTF-8")]).lang, Lang::En);
        assert_eq!(Env::from_vars(|_| None, true, Some("fr-FR".into())).lang, Lang::Fr);
        assert_eq!(Env::from_vars(|_| None, false, Some("fr-FR".into())).lang, Lang::En);
    }

    #[test]
    fn the_background_is_light_only_when_colorfgbg_says_so() {
        assert!(env(&[]).dark);
        assert!(env(&[("COLORFGBG", "15;0")]).dark);
        assert!(!env(&[("COLORFGBG", "0;15")]).dark);
        assert!(!env(&[("COLORFGBG", "0;default;7")]).dark);
    }

    static RESTORED: AtomicBool = AtomicBool::new(false);

    #[test]
    fn a_panic_gives_the_terminal_back_first() {
        install_panic_hook_with(|| RESTORED.store(true, Ordering::SeqCst));
        let result = std::panic::catch_unwind(|| panic!("a panic in the interface"));
        // the default hook again, for the other tests
        let _ = std::panic::take_hook();
        assert!(result.is_err());
        assert!(RESTORED.load(Ordering::SeqCst), "the panic hook gives the terminal back");
    }
}
