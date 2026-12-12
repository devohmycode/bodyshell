//! The Components page (module `gallery`): the nine base components, live, each with the keys it takes. Handy while
//! building; remove the module before shipping (`--without gallery`, or delete this file and its lines).

use std::time::Instant;

use ratatui::crossterm::event::{KeyCode, KeyEvent};
use ratatui::layout::{Constraint, Rect};
use ratatui::text::Line;
use ratatui::widgets::Widget;

use super::{Control, Doc, text_width};
use crate::app::{Action, App};
use crate::components::button::button;
use crate::components::checkbox::Checkbox;
use crate::components::dialog::Dialog;
use crate::components::is_press;
use crate::components::list::SelectList;
use crate::components::progress::Progress;
use crate::components::spinner::Spinner;
use crate::components::table::DataTable;
use crate::components::tabs::TabBar;
use crate::components::text_field::TextField;
use crate::components::toast::Kind;
use crate::i18n::{tr, tr_key, tr_with};
use crate::theme::Theme;

/// The page's controls, in Tab order: list, table, text field, checkbox, tabs, the dialog's button, progress bar,
/// spinner, the notification's button.
pub const CONTROLS: &[Control] =
    &[Control::List, Control::Table, Control::Field, Control::Check, Control::Tabs, Control::Button, Control::Progress, Control::Toggle, Control::Button];

const FOLDERS: [&str; 5] = [tr_key("Inbox"), tr_key("Drafts"), tr_key("Sent"), tr_key("Archive"), tr_key("Trash")];
const TABS: [&str; 3] = [tr_key("General"), tr_key("Display"), tr_key("Advanced")];
/// The table's rows: a file, its lines and its kind (names that need no translation).
const FILES: [[&str; 3]; 4] =
    [["src/main.rs", "62", "Rust"], ["src/app.rs", "640", "Rust"], ["locales/fr.toml", "150", "TOML"], ["README.md", "240", "Markdown"]];

/// The state of the page's components.
#[derive(Clone, Debug)]
pub struct Gallery {
    pub list: SelectList,
    /// The folder Enter picked in the list.
    pub picked: Option<usize>,
    pub table: DataTable,
    pub field: TextField,
    pub check: Checkbox,
    pub tabs: TabBar,
    /// The dialog's last answer: whether the draft was deleted.
    pub deleted: Option<bool>,
    pub progress: Progress,
    pub spinner: Spinner,
}

impl Gallery {
    pub fn new() -> Self {
        Self {
            list: SelectList::new(FOLDERS.len()),
            picked: None,
            table: DataTable::new(FILES.len()),
            field: TextField::default(),
            check: Checkbox::default(),
            tabs: TabBar::new(TABS.len()),
            deleted: None,
            progress: Progress::default(),
            spinner: Spinner::default(),
        }
    }

    /// Whether something on the page moves by itself (the event loop then wakes up more often).
    pub fn moving(&self) -> bool {
        self.spinner.turning() || self.progress.running()
    }

    pub fn tick(&mut self, now: Instant) {
        self.progress.tick(now);
    }
}

/// A component's heading and the keys it takes.
fn heading(doc: &mut Doc<'_>, t: &Theme, width: u16, title: &str, hint: &str) {
    doc.blank();
    doc.title(title, t);
    doc.para(hint, t.muted(), width, 0);
}

pub fn doc<'a>(app: &'a App, t: &'a Theme, width: u16) -> Doc<'a> {
    let g = &app.gallery;
    let mut doc = Doc::default();
    doc.title(tr("Components"), t);
    doc.blank();
    doc.para(tr("The nine base components, live. Tab goes from one to the next; each one says the keys it takes."), t.text(), width, 0);
    let ud = t.sym.up_down;
    let lr = t.sym.left_right;

    heading(&mut doc, t, width, tr("Selectable list"), &tr_with("{keys} move, Enter picks.", &[("keys", &ud)]));
    // @bodyshell-example list
    let w = width.min(32);
    let focused = app.focused(0);
    let items: Vec<String> = FOLDERS.map(|f| tr(f).to_string()).to_vec();
    let picked = match g.picked {
        Some(i) => Line::styled(tr_with("Picked: {folder}", &[("folder", &tr(FOLDERS[i]))]), t.text()),
        None => Line::styled(tr("Nothing picked yet."), t.muted()),
    };
    let h = g.list.height();
    doc.push(h + 1, Some(0), move |a, b| {
        g.list.render(Rect { width: w, height: h, ..a }, b, t, focused, tr("Folders"), &items);
        picked.render(Rect::new(a.x, a.y + h, a.width, 1), b);
    });
    doc.targets((0, 0), g.list.rows(w));
    // @bodyshell-example-end

    heading(&mut doc, t, width, tr("Table"), &tr_with("{keys} move between the rows.", &[("keys", &ud)]));
    // @bodyshell-example table
    let w = width.min(48);
    let focused = app.focused(1);
    let rows: Vec<Vec<String>> = FILES.iter().map(|r| r.iter().map(|c| c.to_string()).collect()).collect();
    doc.push(g.table.height(), Some(1), move |a, b| {
        let header = [tr("File"), tr("Lines"), tr("Kind")];
        let widths = [Constraint::Fill(1), Constraint::Length(6), Constraint::Length(9)];
        g.table.render(Rect { width: w, ..a }, b, t, focused, tr("Files"), &header, &rows, &widths);
    });
    doc.targets((0, 0), g.table.rows(w));
    // @bodyshell-example-end

    heading(&mut doc, t, width, tr("Text field"), tr("Type, then Enter. While it has the focus, q and ? are typed too; Esc leaves it."));
    // @bodyshell-example text-field
    let w = width.min(40);
    let focused = app.focused(2);
    doc.push(3, Some(2), move |a, b| g.field.render(Rect { width: w, ..a }, b, t, focused, tr("Your name"), tr("Type your name")));
    // @bodyshell-example-end

    heading(&mut doc, t, width, tr("Checkbox"), tr("Space or Enter ticks it."));
    // @bodyshell-example checkbox
    let line = g.check.line(tr("Send me a weekly summary"), app.focused(3), t);
    doc.push(1, Some(3), move |a, b| line.render(a, b));
    // @bodyshell-example-end

    heading(&mut doc, t, width, tr("Tabs"), &tr_with("{keys} open the tab before or after.", &[("keys", &lr)]));
    // @bodyshell-example tabs
    let titles: Vec<String> = TABS.map(|s| tr(s).to_string()).to_vec();
    let places = TabBar::places(&titles);
    let open = Line::styled(tr_with("The {tab} tab is open.", &[("tab", &titles[g.tabs.selected])]), t.text());
    let focused = app.focused(4);
    doc.push(2, Some(4), move |a, b| {
        g.tabs.render(Rect { height: 1, ..a }, b, t, focused, &titles);
        open.render(Rect::new(a.x + 1, a.y + 1, a.width.saturating_sub(1), 1), b);
    });
    doc.targets((0, 0), places);
    // @bodyshell-example-end

    heading(&mut doc, t, width, tr("Dialog"), tr("Enter opens a confirmation; Esc or Cancel keeps the draft."));
    let label = format!("{}{}", tr("Delete the draft"), t.sym.ellipsis);
    let line = button(&label, app.focused(5), t);
    let bw = line.width() as u16;
    let answer = match g.deleted {
        Some(true) => Line::styled(tr("The draft was deleted."), t.danger()),
        Some(false) => Line::styled(tr("The draft was kept."), t.success()),
        None => Line::raw(""),
    };
    doc.push(2, Some(5), move |a, b| {
        line.render(Rect { height: 1, ..a }, b);
        answer.render(Rect::new(a.x, a.y + 1, a.width, 1), b);
    });
    doc.targets((0, 0), [(Rect::new(0, 0, bw, 1), 0)]);

    heading(&mut doc, t, width, tr("Progress bar"), &tr_with("{keys} change it, Enter fills it little by little.", &[("keys", &lr)]));
    // @bodyshell-example progress-bar
    let line = g.progress.line(width.min(40), app.focused(6), t);
    doc.push(1, Some(6), move |a, b| line.render(a, b));
    // @bodyshell-example-end

    heading(&mut doc, t, width, tr("Spinner"), tr("Enter starts or stops it."));
    // @bodyshell-example spinner
    let label = if g.spinner.turning() { format!("{}{}", tr("Working"), t.sym.ellipsis) } else { tr("Stopped").to_string() };
    let line = g.spinner.line(app.now, &label, app.focused(7), t);
    doc.push(1, Some(7), move |a, b| line.render(a, b));
    // @bodyshell-example-end

    heading(&mut doc, t, width, tr("Notification"), tr("A toast at the bottom right that goes away by itself after three seconds."));
    let line = button(tr("Show a notification"), app.focused(8), t);
    let bw = text_width(&format!("[ {} ]", tr("Show a notification")));
    doc.push(1, Some(8), move |a, b| line.render(a, b));
    doc.targets((0, 0), [(Rect::new(0, 0, bw, 1), 0)]);
    doc
}

// @bodyshell-example dialog
fn delete_dialog() -> Dialog {
    Dialog::new(tr("Delete the draft?"), tr("The draft will be gone for good."), tr("Delete"), tr("Cancel"), true)
}
// @bodyshell-example-end

/// The dialog's answer.
pub fn answered(app: &mut App, deleted: bool) {
    app.gallery.deleted = Some(deleted);
    if deleted {
        app.notify(tr("Draft deleted"), Kind::Success);
    }
}

fn greet(app: &mut App) {
    let name = app.gallery.field.value.trim().to_string();
    if name.is_empty() {
        app.notify(tr("Type a name first."), Kind::Danger);
    } else {
        app.notify(tr_with("Hello, {name}!", &[("name", &name)]), Kind::Success);
        app.gallery.field.clear();
    }
}

pub fn on_key(app: &mut App, key: &KeyEvent) -> bool {
    let now = app.now;
    let g = &mut app.gallery;
    match app.control {
        0 if is_press(key) => g.picked = Some(g.list.selected),
        0 => return g.list.handle(key),
        1 => return g.table.handle(key),
        2 if key.code == KeyCode::Enter => greet(app),
        2 => return g.field.handle(key),
        3 => return g.check.handle(key),
        4 => return g.tabs.handle(key),
        5 if is_press(key) => app.confirm(delete_dialog(), Action::DeleteDraft),
        6 => return g.progress.handle(key, now),
        7 => return g.spinner.handle(key, now),
        8 if is_press(key) => app.notify(tr("This notification goes away by itself."), Kind::Success),
        _ => return false,
    }
    true
}

pub fn on_click(app: &mut App, control: usize, target: Option<usize>) {
    let enter = KeyEvent::from(KeyCode::Enter);
    let g = &mut app.gallery;
    match (control, target) {
        (0, Some(row)) => (g.list.selected, g.picked) = (row, Some(row)),
        (1, Some(row)) => g.table.selected = row,
        (3, _) => {
            g.check.handle(&enter);
        }
        (4, Some(tab)) => g.tabs.selected = tab,
        (5, Some(_)) | (7, _) | (8, Some(_)) => {
            on_key(app, &enter);
        }
        _ => {}
    }
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::*;
    use crate::app::tests::{app, draw, page_key, press};
    use crate::app::{Focus, Page};
    use crate::components::toast::Toast;

    /// The app on the Components page, the focus on control `n`.
    fn at(n: usize) -> App {
        let mut a = app();
        press(&mut a, &[page_key(Page::Components)]);
        press(&mut a, &vec![KeyCode::Tab; n + 1]);
        assert_eq!((a.focus, a.control), (Focus::Content, n));
        a
    }

    /// The whole page, in a terminal tall enough to show it all.
    fn page(a: &mut App) -> String {
        draw(a, 100, 120).join("\n")
    }

    #[test]
    fn the_gallery_shows_the_nine_components() {
        let mut a = at(0);
        let s = page(&mut a);
        for text in [
            "┌ Folders ",
            "┌ Files ",
            "┌ Your name ",
            "[ ] Send me a weekly summary",
            " General │ Display │ Advanced ",
            "[ Delete the draft… ]",
            "░░░░░   0%",
            "⠋ Stopped",
            "[ Show a notification ]",
        ] {
            assert!(s.contains(text), "{text:?} is on the page:\n{s}");
        }
        assert_eq!(CONTROLS.len(), 9);
    }

    #[test]
    fn the_list_moves_and_picks_with_the_keys() {
        let mut a = at(0);
        press(&mut a, &[KeyCode::Down, KeyCode::Enter]);
        let s = page(&mut a);
        assert!(s.contains("▸ Drafts") && s.contains("Picked: Drafts"), "{s}");
    }

    #[test]
    fn the_table_moves_between_its_rows() {
        let mut a = at(1);
        press(&mut a, &[KeyCode::Down, KeyCode::Down]);
        assert!(page(&mut a).contains("▸ locales/fr.toml"));
        assert_eq!(a.control, 1, "↑ ↓ stay in the table");
    }

    #[test]
    fn the_text_field_takes_every_letter_and_enter_sends_it() {
        let mut a = at(2);
        press(&mut a, &[KeyCode::Char('A'), KeyCode::Char('d'), KeyCode::Char('a'), KeyCode::Char('q'), KeyCode::Char('?'), KeyCode::Char('1')]);
        assert!(!a.quit && !a.help, "q and ? are typed into the field");
        assert_eq!(a.gallery.field.value, "Adaq?1");
        assert_eq!(a.page, Page::Components);
        press(&mut a, &[KeyCode::Enter]);
        assert!(page(&mut a).contains("Hello, Adaq?1!"));
        assert_eq!(a.gallery.field.value, "", "the field empties once sent");
        assert!(page(&mut a).lines().last().unwrap().contains("Ctrl+C quit"));
    }

    #[test]
    fn space_ticks_the_checkbox() {
        let mut a = at(3);
        press(&mut a, &[KeyCode::Char(' ')]);
        assert!(page(&mut a).contains("[✓] Send me a weekly summary"));
    }

    #[test]
    fn the_arrows_open_another_tab() {
        let mut a = at(4);
        press(&mut a, &[KeyCode::Right]);
        assert!(page(&mut a).contains("The Display tab is open."));
    }

    #[test]
    fn the_dialog_asks_before_deleting() {
        let mut a = at(5);
        press(&mut a, &[KeyCode::Enter]);
        assert!(page(&mut a).contains("Delete the draft?"));
        press(&mut a, &[KeyCode::Enter]);
        assert!(page(&mut a).contains("The draft was kept."), "the dialog starts on Cancel");
        press(&mut a, &[KeyCode::Enter, KeyCode::Left, KeyCode::Enter]);
        let s = page(&mut a);
        assert!(s.contains("The draft was deleted.") && s.contains("Draft deleted"), "{s}");
    }

    #[test]
    fn the_progress_bar_changes_and_fills_by_itself() {
        let mut a = at(6);
        press(&mut a, &[KeyCode::Right, KeyCode::Right, KeyCode::Right]);
        assert!(page(&mut a).contains(" 30%"));
        press(&mut a, &[KeyCode::Enter]);
        let now = a.now;
        a.on_tick(now + Duration::from_secs(5));
        assert!(page(&mut a).contains("100%"));
    }

    #[test]
    fn the_spinner_turns_while_it_works() {
        let mut a = at(7);
        press(&mut a, &[KeyCode::Enter]);
        assert!(a.gallery.moving() && a.wait() < Duration::from_millis(100));
        let now = a.now;
        a.on_tick(now + Duration::from_millis(250));
        assert!(page(&mut a).contains("⠹ Working…"));
    }

    #[test]
    fn the_notification_goes_away_by_itself() {
        let mut a = at(8);
        press(&mut a, &[KeyCode::Enter]);
        assert!(draw(&mut a, 80, 24).join("\n").contains("This notification goes away by itself."));
        let now = a.now;
        a.on_tick(now + Toast::LIFE);
        assert!(!draw(&mut a, 80, 24).join("\n").contains("This notification"));
    }

    #[test]
    fn the_page_scrolls_to_the_focused_component_at_80_by_24() {
        let mut a = at(8);
        let s = draw(&mut a, 80, 24).join("\n");
        assert!(s.contains("[ Show a notification ]"), "{s}");
    }
}
