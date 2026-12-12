//! The Appearance page: theme, language, symbols, the colour depth (shown), the settings file and "Restore the
//! defaults". Every choice applies at once and is saved in `settings.toml`.

use ratatui::crossterm::event::KeyEvent;
use ratatui::layout::Rect;
use ratatui::text::Line;
use ratatui::widgets::{Paragraph, Widget};

use super::{Control, Doc, label_width, setting, settings_file, text_width};
use crate::app::{Action, App};
use crate::components::button::button;
use crate::components::dialog::Dialog;
use crate::components::is_press;
use crate::components::radio::{self, radio};
use crate::components::select::{Outcome, Select};
use crate::i18n::{Lang, tr};
use crate::settings::{LangPref, SymbolsPref, ThemePref};
use crate::text::wrap;
use crate::theme::{ColorDepth, Theme};

/// Theme, language, symbols, "Restore the defaults".
pub const CONTROLS: &[Control] = &[Control::Choice, Control::Select, Control::Choice, Control::Button];

/// The width of the language's dropdown box.
const SELECT_W: u16 = 26;

/// What the page keeps between two draws.
#[derive(Clone, Debug, Default)]
pub struct State {
    /// The language's dropdown list.
    pub select: Select,
}

/// A language choice as the dropdown list shows it; "System" says the language it stands for.
fn lang_label(pref: LangPref, system: Lang) -> String {
    match pref {
        LangPref::System => format!("{} ({})", tr("System"), system.name()),
        LangPref::En => Lang::En.name().to_string(),
        LangPref::Fr => Lang::Fr.name().to_string(),
    }
}

fn index_of<T: PartialEq>(all: &[T], value: &T) -> usize {
    all.iter().position(|v| v == value).unwrap_or(0)
}

pub fn doc<'a>(app: &'a App, t: &'a Theme, width: u16) -> Doc<'a> {
    let mut doc = Doc::default();
    doc.title(tr("Appearance"), t);
    doc.blank();
    let labels = [tr("Theme"), tr("Language"), tr("Symbols"), tr("Colours"), tr("Settings file")];
    let lw = label_width(&labels, width);
    let gap = if width >= 90 { 3 } else { 2 };

    // @bodyshell-example radio-group
    let themes: Vec<&str> = ThemePref::ALL.iter().map(|p| p.label()).collect();
    let (line, places) = radio(&themes, index_of(&ThemePref::ALL, &app.settings.theme), app.focused(0), t, gap);
    let hint = tr("Light or dark colours; System follows the terminal's own background.");
    let origin = setting(&mut doc, t, width, lw, labels[0], app.focused(0), Some(0), (line.width() as u16, 1), Some(hint), move |a, b| line.render(a, b));
    doc.targets(origin, places.into_iter().enumerate().map(|(i, (s, e))| (Rect::new(s, 0, e - s, 1), i)));
    // @bodyshell-example-end
    doc.blank();

    let options: Vec<String> = LangPref::ALL.iter().map(|l| lang_label(*l, app.env.lang)).collect();
    let selected = index_of(&LangPref::ALL, &app.settings.language);
    // @bodyshell-example select
    let select = Select { open: app.appearance.select.open && app.focused(1), cursor: app.appearance.select.cursor };
    let rows = select.height(options.len());
    let focused = app.focused(1);
    let hint = tr("System follows the language of the device (LANG). Texts change at once.");
    let shown = options[selected].clone();
    let count = options.len();
    let origin = setting(&mut doc, t, width, lw, labels[1], focused, Some(1), (SELECT_W, rows), Some(hint), move |a, b| {
        select.render(a, b, t, focused, &options, &shown, SELECT_W);
    });
    let open = rows > 1;
    let mut targets = vec![(Rect::new(0, 0, SELECT_W, 1), 0)];
    if open {
        targets.extend((0..count).map(|i| (Rect::new(0, 1 + i as u16, SELECT_W, 1), i + 1)));
    }
    doc.targets(origin, targets);
    // @bodyshell-example-end
    doc.blank();

    let sets: Vec<&str> = SymbolsPref::ALL.iter().map(|s| s.label()).collect();
    let (line, places) = radio(&sets, index_of(&SymbolsPref::ALL, &app.settings.symbols), app.focused(2), t, gap);
    let hint = if app.env.ascii_forced {
        tr("ASCII is forced by BODYSHELL_ASCII or by a locale without UTF-8.")
    } else {
        tr("ASCII draws boxes with + - | and checks with [x], for terminals without Unicode.")
    };
    let origin = setting(&mut doc, t, width, lw, labels[2], app.focused(2), Some(2), (line.width() as u16, 1), Some(hint), move |a, b| line.render(a, b));
    doc.targets(origin, places.into_iter().enumerate().map(|(i, (s, e))| (Rect::new(s, 0, e - s, 1), i)));
    doc.blank();

    let depth = match app.env.depth {
        ColorDepth::TrueColor if app.env.depth_from == Some("WT_SESSION") => tr("truecolor (from WT_SESSION)"),
        ColorDepth::TrueColor => tr("truecolor (from COLORTERM)"),
        ColorDepth::Ansi256 => tr("256 colours (from TERM)"),
        ColorDepth::Ansi16 => tr("16 colours"),
        ColorDepth::NoColor => tr("no colour (NO_COLOR)"),
    };
    let hint = tr("NO_COLOR turns colours off; a 256- or 16-colour terminal gets the nearest colours.");
    text_setting(&mut doc, t, width, lw, labels[3], depth, hint);
    doc.blank();
    doc.rule(t, width);
    let hint = tr("BODYSHELL_CONFIG_DIR points the app at another folder.");
    text_setting(&mut doc, t, width, lw, labels[4], &settings_file(app), hint);
    doc.blank();

    // @bodyshell-example button
    let line = button(tr("Restore the defaults"), app.focused(3), t);
    let w = line.width() as u16;
    doc.push(1, Some(3), move |a, b| line.render(a, b));
    doc.targets((0, 0), [(Rect::new(0, 0, w, 1), 0)]);
    // @bodyshell-example-end
    doc
}

/// A setting that only shows a value, wrapped beside its label.
fn text_setting<'a>(doc: &mut Doc<'a>, t: &'a Theme, width: u16, lw: u16, label: &str, value: &str, hint: &str) {
    let lines = wrap(value, width.saturating_sub(lw) as usize);
    let w = lines.iter().map(|l| text_width(l)).max().unwrap_or(0);
    let h = lines.len() as u16;
    let text: Vec<Line> = lines.into_iter().map(|l| Line::styled(l, t.text())).collect();
    setting(doc, t, width, lw, label, false, None, (w, h), Some(hint), move |a, b| Paragraph::new(text).render(a, b));
}

fn restore_dialog() -> Dialog {
    Dialog::new(
        tr("Restore the defaults?"),
        tr("The theme and the symbols go back to their defaults; the language and the pane stay as they are."),
        tr("Restore"),
        tr("Cancel"),
        false,
    )
}

fn set_theme(app: &mut App, i: usize) {
    let theme = ThemePref::ALL[i.min(ThemePref::ALL.len() - 1)];
    app.change(|s| s.theme = theme);
}

fn set_language(app: &mut App, i: usize) {
    let language = LangPref::ALL[i.min(LangPref::ALL.len() - 1)];
    app.change(|s| s.language = language);
}

fn set_symbols(app: &mut App, i: usize) {
    let symbols = SymbolsPref::ALL[i.min(SymbolsPref::ALL.len() - 1)];
    app.change(|s| s.symbols = symbols);
}

pub fn on_key(app: &mut App, key: &KeyEvent) -> bool {
    match app.control {
        0 => match radio::handle(key, index_of(&ThemePref::ALL, &app.settings.theme), ThemePref::ALL.len()) {
            Some(i) => set_theme(app, i),
            None => return false,
        },
        1 => match app.appearance.select.handle(key, index_of(&LangPref::ALL, &app.settings.language), LangPref::ALL.len()) {
            Outcome::Ignored => return false,
            Outcome::Used => {}
            Outcome::Chosen(i) => set_language(app, i),
        },
        2 => match radio::handle(key, index_of(&SymbolsPref::ALL, &app.settings.symbols), SymbolsPref::ALL.len()) {
            Some(i) => set_symbols(app, i),
            None => return false,
        },
        3 if is_press(key) => app.confirm(restore_dialog(), Action::RestoreDefaults),
        _ => return false,
    }
    true
}

pub fn on_click(app: &mut App, control: usize, target: Option<usize>) {
    match (control, target) {
        (0, Some(i)) => set_theme(app, i),
        (1, Some(0)) => {
            let s = &mut app.appearance.select;
            s.open = !s.open;
            s.cursor = index_of(&LangPref::ALL, &app.settings.language);
        }
        (1, Some(i)) => {
            app.appearance.select.open = false;
            set_language(app, i - 1);
        }
        (2, Some(i)) => set_symbols(app, i),
        (3, Some(_)) => app.confirm(restore_dialog(), Action::RestoreDefaults),
        _ => {}
    }
}

#[cfg(test)]
mod tests {
    use ratatui::crossterm::event::{KeyCode, KeyModifiers, MouseButton, MouseEvent, MouseEventKind};

    use super::*;
    use crate::app::Page;
    use crate::app::tests::{app, draw, press};
    use crate::settings::Settings;
    use crate::terminal::Env;

    #[test]
    fn the_language_list_opens_and_chooses_with_the_keys() {
        let mut a = App::new(Settings { language: LangPref::En, ..Settings::default() }, None, Env::plain());
        a.open(Page::Appearance);
        press(&mut a, &[KeyCode::Tab, KeyCode::Down, KeyCode::Enter]);
        let s = draw(&mut a, 80, 30).join("\n");
        assert!(s.contains("System (English)") && s.contains("▸ English") && s.contains("Français"), "{s}");
        assert!(s.lines().last().unwrap().contains("Enter choose"), "the status bar says what Enter does");
        press(&mut a, &[KeyCode::Down, KeyCode::Enter]);
        assert_eq!(a.settings.language, LangPref::Fr);
        assert!(!a.appearance.select.open);
        crate::i18n::set(Lang::En);
    }

    #[test]
    fn symbols_switch_to_ascii_and_a_forced_ascii_says_why() {
        let mut a = app();
        a.open(Page::Appearance);
        press(&mut a, &[KeyCode::Tab, KeyCode::Down, KeyCode::Down, KeyCode::Right]);
        assert_eq!(a.settings.symbols, SymbolsPref::Ascii);
        assert!(draw(&mut a, 80, 24)[1].starts_with("+-"));
        let mut b = App::new(Settings::default(), None, Env { ascii_forced: true, ..Env::plain() });
        b.open(Page::Appearance);
        assert!(draw(&mut b, 100, 30).join("\n").contains("ASCII is forced by BODYSHELL_ASCII"));
    }

    #[test]
    fn a_click_on_the_box_opens_the_language_list() {
        let mut a = App::new(Settings { language: LangPref::En, ..Settings::default() }, None, Env::plain());
        a.open(Page::Appearance);
        let s = draw(&mut a, 120, 40);
        let row = s.iter().position(|r| r.contains("[ English")).unwrap() as u16;
        let col = crate::text::width(&s[row as usize][..s[row as usize].find("[ English").unwrap()]) as u16;
        let click =
            |a: &mut App, column, row| a.on_mouse(MouseEvent { kind: MouseEventKind::Down(MouseButton::Left), column, row, modifiers: KeyModifiers::NONE });
        click(&mut a, col + 3, row);
        assert!(a.appearance.select.open);
        draw(&mut a, 120, 40);
        click(&mut a, col + 3, row + 3);
        assert_eq!(a.settings.language, LangPref::Fr);
        crate::i18n::set(Lang::En);
    }
}
