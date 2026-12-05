//! A gallery of the base controls (`src/controls.rs`), each one live and in its states, grouped as the base components
//! of a windowed app are: acting and typing, choosing, on top of the page, telling what happens, arranging. Its state is
//! `Shell::demo` and the gallery's fields of `Shell`. Each component's block is marked `@bodyshell-example <name>`.

use std::time::Duration;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::table::{Column, ColumnSort, TableDelegate, TableState};
use gpui_kit::component::{h_flex, v_flex};
use gpui_kit::*;

use crate::app::{Demo, Shell, act};
use crate::controls::{self, ButtonKind, Check, Choice, Note, Severity, Toast, Tone};
use crate::i18n::{tr, tr_key, tr_with};
use crate::settings;
use crate::theme::Palette;

const RADIO_LABELS: [&str; 3] = [tr_key("Compact"), tr_key("Regular"), tr_key("Roomy")];
const DROPDOWN_LABELS: [&str; 4] = [tr_key("Draft"), tr_key("In review"), tr_key("Published"), tr_key("Archived")];
/// The menu's items; `None` is its separator.
const MENU_LABELS: [Option<&str>; 5] = [Some(tr_key("Duplicate")), Some(tr_key("Rename")), None, Some(tr_key("Show hidden files")), Some(tr_key("Export"))];
const TAB_LABELS: [&str; 3] = [tr_key("General"), tr_key("Sharing"), tr_key("History")];
const TAB_TEXTS: [&str; 3] = [
    tr_key("The first tab's panel: what this page is about."),
    tr_key("The second tab's panel: who can see it."),
    tr_key("The third tab's panel: what changed, and when."),
];
const FRUITS: [&str; 8] = [tr_key("Apple"), tr_key("Apricot"), tr_key("Banana"), tr_key("Blueberry"), tr_key("Cherry"), tr_key("Grape"), tr_key("Lemon"), tr_key("Pear")];
/// The most characters the text area's example takes before it says so.
const NOTES_MAX: usize = 200;

/// A button's handler that counts the press and says which button it was.
fn press(cx: &Context<Shell>, name: &'static str) -> impl Fn(&mut Window, &mut App) + 'static {
    act(cx, move |this, _| {
        this.demo.clicks += 1;
        this.demo.last_action = tr_with("{name} (click no. {count})", &[("name", &tr(name)), ("count", &this.demo.clicks)]).into();
    })
}

/// A choice's handler (a radio group, a tab row, a menu) that changes the shell, then redraws it.
fn choose(cx: &Context<Shell>, change: impl Fn(&mut Shell, usize) + 'static) -> impl Fn(usize, &mut Window, &mut App) + 'static {
    let shell = cx.entity().downgrade();
    move |i, _, cx| {
        let _ = shell.update(cx, |this, cx| {
            change(this, i);
            cx.notify();
        });
    }
}

/// The spinner's task: three seconds of waiting, then a toast says it is done.
fn start_task(cx: &Context<Shell>) -> impl Fn(&mut Window, &mut App) + 'static {
    let shell = cx.entity().downgrade();
    move |_, cx| {
        let shell = shell.clone();
        let _ = shell.update(cx, |this, cx| {
            this.demo.busy = true;
            cx.notify();
        });
        cx.spawn(async move |cx| {
            cx.background_executor().timer(Duration::from_secs(3)).await;
            cx.update(|cx| {
                let _ = shell.update(cx, |this, cx| {
                    this.demo.busy = false;
                    cx.notify();
                });
                controls::toast(Toast::new(Severity::Success, tr("The task is done.")), cx);
            });
        })
        .detach();
    }
}

/// A button's handler that shows a toast.
fn say(kind: Severity, text: &'static str) -> impl Fn(&mut Window, &mut App) + 'static {
    move |_, cx| controls::toast(Toast::new(kind, tr(text)), cx)
}

pub fn render(shell: &mut Shell, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let moving = settings::get(cx).animations();
    let demo = &shell.demo;
    let (switch_on, checked, radio, choice, level) = (demo.switch_on, demo.checked, demo.radio, demo.choice, demo.level);
    let last_action = if demo.last_action.is_empty() { SharedString::from(tr("No action yet")) } else { demo.last_action.clone() };
    let mut page = vec![controls::page_header(p, tr("Components"), tr("The base controls, each one live and in its states. Each one is a function of src/controls.rs."))];

    // ---------------------------------------------------------------- acting and typing
    page.push(controls::section(p, tr("Acting and typing")));

    // @bodyshell-example button
    page.push(
        controls::panel(p)
            .child(
                h_flex()
                    .flex_wrap()
                    .gap_2()
                    .items_center()
                    .child(controls::button_of("demo-accent", p, ButtonKind::Accent, None, tr("Save"), press(cx, tr_key("Save"))))
                    .child(controls::button("demo-standard", p, tr("Standard"), press(cx, tr_key("Standard"))))
                    .child(controls::button_of("demo-subtle", p, ButtonKind::Subtle, None, tr("Subtle"), press(cx, tr_key("Subtle"))))
                    .child(controls::button_of("demo-danger", p, ButtonKind::Danger, None, tr("Delete"), press(cx, tr_key("Delete"))))
                    .child(controls::disabled_button(p, tr("Unavailable"))),
            )
            .child(
                h_flex()
                    .flex_wrap()
                    .gap_2()
                    .items_center()
                    .child(controls::button_of("demo-icon-text", p, ButtonKind::Standard, Some(L::Download), tr("Download"), press(cx, tr_key("Download"))))
                    .child(controls::icon_button("demo-icon", p, L::Bell, tr("Notifications"), press(cx, tr_key("Notifications")), cx)),
            )
            .child(div().text_xs().text_color(p.text_secondary).child(tr_with("Last action: {action}", &[("action", &last_action)])))
            .into_any_element(),
    );
    // @bodyshell-example-end

    // @bodyshell-example text-field
    let typed = shell.name_input.read(cx).value().to_string();
    let greeting = if typed.trim().is_empty() { tr("Type a first name to see the text follow what you type").to_string() } else { tr_with("Hello, {name}!", &[("name", &typed.trim())]) };
    let email = shell.email_input.read(cx).value().to_string();
    let email_note = if email.is_empty() || email.contains('@') { Note::Hint(tr("Where the receipts go").into()) } else { Note::Error(tr("An email address holds an @").into()) };
    page.push(
        controls::panel(p)
            .child(controls::labelled_text_field("demo-name", p, tr("First name"), &shell.name_input, Note::Hint(greeting.into()), false))
            .child(controls::labelled_text_field("demo-email", p, tr("Email"), &shell.email_input, email_note, false))
            .child(controls::labelled_text_field("demo-locked", p, tr("Organisation"), &shell.locked_input, Note::Hint(tr("Cannot be changed here").into()), true))
            .into_any_element(),
    );
    // @bodyshell-example-end

    // @bodyshell-example textarea
    let written = shell.notes_input.read(cx).value().chars().count();
    let notes_note = if written > NOTES_MAX {
        Note::Error(tr_with("{count} characters: keep it under {max}", &[("count", &written), ("max", &NOTES_MAX)]).into())
    } else {
        Note::Hint(tr_with("{count} of {max} characters. The field grows up to six lines, then scrolls.", &[("count", &written), ("max", &NOTES_MAX)]).into())
    };
    page.push(controls::panel(p).child(controls::textarea("demo-notes", p, tr("About you"), &shell.notes_input, notes_note, false)).into_any_element());
    // @bodyshell-example-end

    // ---------------------------------------------------------------- choosing
    page.push(controls::section(p, tr("Choosing")));

    // @bodyshell-example checkbox
    let [gift, card] = demo.boxes;
    let all = Check::of(usize::from(gift) + usize::from(card), 2);
    page.push(
        controls::panel(p)
            .child(controls::checkbox("demo-check", p, checked, tr("Remind me"), act(cx, |this, _| this.demo.checked = !this.demo.checked)))
            .child(controls::checkbox_of(
                "demo-all",
                p,
                all,
                tr("All the extras"),
                act(cx, move |this, _| {
                    let on = all != Check::On;
                    this.demo.boxes = [on, on];
                }),
            ))
            .child(
                v_flex()
                    .pl_6()
                    .gap_2()
                    .child(controls::checkbox("demo-gift", p, gift, tr("Gift wrap"), act(cx, |this, _| this.demo.boxes[0] = !this.demo.boxes[0])))
                    .child(controls::checkbox("demo-card", p, card, tr("A card with a message"), act(cx, |this, _| this.demo.boxes[1] = !this.demo.boxes[1]))),
            )
            .into_any_element(),
    );
    // @bodyshell-example-end

    // @bodyshell-example switch
    page.push(controls::card(p, L::Zap, tr("Switch"), Some(tr("A setting applied at once")), controls::switch("demo-switch", p, switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))));
    page.push(controls::panel(p).child(controls::labelled_switch("demo-sounds", p, tr("Sounds"), switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))).into_any_element());
    // @bodyshell-example-end

    // @bodyshell-example radio-group
    let radios = controls::radio_group("demo-radio", p, RADIO_LABELS.iter().map(|l| SharedString::from(tr(l))).collect(), radio, choose(cx, |this, i| this.demo.radio = i), cx);
    page.push(controls::card(p, L::MousePointerClick, tr("Radio buttons"), Some(tr("One choice among a few; the arrows move it")), radios));
    // @bodyshell-example-end

    // @bodyshell-example select
    let dropdown = controls::dropdown("demo-dropdown", p, choice, DROPDOWN_LABELS.iter().map(|l| SharedString::from(tr(l))).collect(), choose(cx, |this, i| this.demo.choice = i), cx);
    page.push(controls::card(p, L::Menu, tr("Dropdown list"), Some(tr("One choice in a list: Enter, Space or Alt+Down open it, the arrows and the first letters move in it")), dropdown));
    // @bodyshell-example-end

    // @bodyshell-example slider
    let slider_apply = {
        let shell = cx.entity().downgrade();
        move |value: u8, cx: &mut App| {
            let _ = shell.update(cx, |this, cx| {
                this.demo.level = value;
                cx.notify();
            });
        }
    };
    let slider = controls::slider("demo-slider", p, level, 100, slider_apply, cx);
    page.push(controls::card(p, L::Contrast, tr("Slider"), Some(&tr_with("Value: {level}%. The arrows move it by 1, Page Up and Page Down by 10.", &[("level", &level)])), slider));
    // @bodyshell-example-end

    // @bodyshell-example tabs
    let tab = demo.tab.min(TAB_LABELS.len() - 1);
    let row = controls::tabs("demo-tabs", p, TAB_LABELS.iter().map(|l| SharedString::from(tr(l))).collect(), tab, choose(cx, |this, i| this.demo.tab = i), cx);
    let panel = div().id("demo-tab-panel").role(Role::TabPanel).aria_label(tr(TAB_LABELS[tab])).px_3().text_sm().text_color(p.text_secondary).child(tr(TAB_TEXTS[tab]));
    page.push(controls::panel(p).child(row).child(panel).into_any_element());
    // @bodyshell-example-end

    // @bodyshell-example list
    let fruits: Vec<SharedString> = FRUITS.iter().map(|f| SharedString::from(tr(f))).collect();
    let picked = demo.list.selected.iter().filter_map(|&i| FRUITS.get(i)).map(|f| tr(f)).collect::<Vec<_>>().join(", ");
    let list_change = {
        let shell = cx.entity().downgrade();
        move |sel: controls::ListSelection, _: &mut Window, cx: &mut App| {
            let _ = shell.update(cx, |this, cx| {
                this.demo.list = sel;
                cx.notify();
            });
        }
    };
    let list_open = |i: usize, _: &mut Window, cx: &mut App| controls::toast(Toast::new(Severity::Info, tr_with("Opened: {item}", &[("item", &tr(FRUITS[i]))])), cx);
    let list = controls::list("demo-list", p, tr("Fruits"), fruits, &demo.list, list_change, list_open, window, cx);
    page.push(
        controls::panel(p)
            .child(list)
            .child(div().text_xs().text_color(p.text_secondary).child(tr_with("Selected: {items}. Ctrl and Shift add to it; Enter or a double click opens a row.", &[("items", &picked)])))
            .into_any_element(),
    );
    // @bodyshell-example-end

    // @bodyshell-example table
    page.push(div().w_full().h(px(240.)).child(controls::table(&shell.files, tr("Files"))).into_any_element());
    // @bodyshell-example-end

    // ---------------------------------------------------------------- on top of the page
    page.push(controls::section(p, tr("On top of the page")));

    // @bodyshell-example dialog
    page.push(controls::card(
        p,
        L::AppWindow,
        tr("Dialog"),
        Some(tr("A window over the app, with a title, a text and its actions")),
        controls::button("demo-info", p, tr("Show a dialog"), act(cx, |this, _| this.info_open = true)),
    ));
    // @bodyshell-example-end

    // @bodyshell-example confirm-dialog
    page.push(controls::card(
        p,
        L::RotateCcw,
        tr("Confirm dialog"),
        Some(tr("Asks before an action that cannot be undone")),
        controls::button_of("demo-dialog", p, ButtonKind::Danger, Some(L::RotateCcw), tr("Reset the demo"), act(cx, |this, _| this.dialog_open = true)),
    ));
    // @bodyshell-example-end

    // @bodyshell-example dropdown-menu
    let items = vec![
        Choice::new(tr("Duplicate")).icon(L::Copy).shortcut("Ctrl+D"),
        Choice::new(tr("Rename")).icon(L::Pencil).shortcut("F2"),
        Choice::separator(),
        Choice::new(tr("Show hidden files")).checked(demo.hidden_shown),
        Choice::new(tr("Export")).icon(L::Download).disabled(true),
    ];
    let menu = controls::menu_button(
        "demo-menu",
        p,
        tr("More actions"),
        items,
        choose(cx, |this, i| {
            if i == 3 {
                this.demo.hidden_shown = !this.demo.hidden_shown;
            }
            if let Some(Some(item)) = MENU_LABELS.get(i) {
                this.demo.last_action = tr_with("Menu: {item}", &[("item", &tr(item))]).into();
            }
        }),
        cx,
    );
    page.push(controls::card(p, L::Menu, tr("Dropdown menu"), Some(tr("Items with their keys, a separator, a ticked item and one that cannot be chosen")), menu));
    // @bodyshell-example-end

    // @bodyshell-example tooltip
    page.push(controls::card(
        p,
        L::Info,
        tr("Tooltip"),
        Some(tr("Point at the button or reach it with Tab: its name shows after a short delay, and Escape hides it")),
        controls::icon_button("demo-tip", p, L::Info, tr("A short text about the control"), press(cx, tr_key("Tooltip")), cx),
    ));
    // @bodyshell-example-end

    // ---------------------------------------------------------------- telling what happens
    page.push(controls::section(p, tr("Telling what happens")));

    // @bodyshell-example progress-bar
    page.push(controls::card(
        p,
        L::Download,
        tr("Progress bar"),
        Some(&tr_with("{level}% done: here it follows the slider's value", &[("level", &level)])),
        div().w(px(220.)).child(controls::progress(p, f32::from(level) / 100.)).into_any_element(),
    ));
    page.push(controls::card(
        p,
        L::Loader,
        tr("Progress bar, total unknown"),
        Some(tr("For a task nobody knows the length of")),
        div().w(px(220.)).child(controls::progress_indeterminate("demo-progress-unknown", p, tr("Loading"), moving)).into_any_element(),
    ));
    // @bodyshell-example-end

    // @bodyshell-example spinner
    let task = if demo.busy { controls::spinner("demo-spinner", p, tr("Working…"), moving) } else { controls::button("demo-task", p, tr("Start a task"), start_task(cx)) };
    page.push(controls::card(p, L::LoaderCircle, tr("Spinner"), Some(tr("Something is going on for a time nobody knows; it stops when the task ends")), task));
    // @bodyshell-example-end

    // @bodyshell-example toast
    let retry = |_: &mut Window, cx: &mut App| {
        controls::toast(Toast::new(Severity::Error, tr("The file could not be sent.")).title(tr("Sending failed")).action(tr("Retry"), say(Severity::Info, tr_key("Sending again…"))), cx)
    };
    page.push(
        controls::panel(p)
            .child(
                h_flex()
                    .flex_wrap()
                    .gap_2()
                    .child(controls::button("demo-toast-info", p, tr("Information"), say(Severity::Info, tr_key("A new version is ready to install."))))
                    .child(controls::button("demo-toast-success", p, tr("Success"), say(Severity::Success, tr_key("Your changes are saved."))))
                    .child(controls::button("demo-toast-warning", p, tr("Warning"), say(Severity::Warning, tr_key("The disk is almost full."))))
                    .child(controls::button("demo-toast-error", p, tr("Error, with an action"), retry)),
            )
            .child(div().text_xs().text_color(p.text_secondary).child(tr("A toast goes away after five seconds, or stays while the pointer is on it.")))
            .into_any_element(),
    );
    // @bodyshell-example-end

    // @bodyshell-example alert
    let clean_up = controls::button("demo-alert-action", p, tr("Clean up"), press(cx, tr_key("Clean up")));
    page.push(
        controls::panel(p)
            .child(controls::alert(p, Severity::Info, None, tr("A useful piece of information, on a band tinted with the accent colour."), None))
            .child(controls::alert(p, Severity::Success, None, tr("The backup went well."), None))
            .child(controls::alert(p, Severity::Warning, Some(tr("Almost out of space").into()), tr("Free some space before the next backup."), Some(clean_up)))
            .child(controls::alert(p, Severity::Error, None, tr("The last backup failed: the drive was not found."), None))
            .into_any_element(),
    );
    // @bodyshell-example-end

    // @bodyshell-example badge
    page.push(
        controls::panel(p)
            .child(
                h_flex()
                    .flex_wrap()
                    .gap_2()
                    .items_center()
                    .child(controls::badge_of(p, Tone::Neutral, tr("Draft")))
                    .child(controls::badge_of(p, Tone::Accent, tr("New")))
                    .child(controls::badge_of(p, Tone::Success, tr("Paid")))
                    .child(controls::badge_of(p, Tone::Warning, tr("Due soon")))
                    .child(controls::badge_of(p, Tone::Danger, tr("Overdue")))
                    .child(controls::badge(p, "3"))
                    .child(controls::chip(p, tr("Label"))),
            )
            .into_any_element(),
    );
    // @bodyshell-example-end

    // @bodyshell-example empty-state
    let create = controls::button_of("demo-empty", p, ButtonKind::Accent, Some(L::Plus), tr("Create a project"), say(Severity::Info, tr_key("An app would create the project here.")));
    page.push(controls::empty_state(p, L::Inbox, tr("No project yet"), tr("Your projects show here once you create one."), Some(create)));
    // @bodyshell-example-end

    // ---------------------------------------------------------------- arranging
    page.push(controls::section(p, tr("Arranging")));

    // @bodyshell-example card
    page.push(
        controls::panel(p)
            .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(tr("Weekly report")))
            .child(div().text_sm().text_color(p.text_secondary).child(tr("A card holds a title, its content and its actions, on the surface colour.")))
            .child(
                h_flex()
                    .gap_2()
                    .justify_end()
                    .child(controls::button("demo-card-later", p, tr("Later"), press(cx, tr_key("Later"))))
                    .child(controls::button_of("demo-card-open", p, ButtonKind::Accent, None, tr("Open"), press(cx, tr_key("Open")))),
            )
            .into_any_element(),
    );
    // @bodyshell-example-end

    // @bodyshell-example separator
    page.push(
        controls::panel(p)
            .child(div().text_sm().child(tr("Above the line")))
            .child(controls::separator(p, false))
            .child(
                h_flex()
                    .h(px(24.))
                    .gap_3()
                    .items_center()
                    .text_sm()
                    .child(tr("Left"))
                    .child(controls::separator(p, true))
                    .child(tr("Middle"))
                    .child(controls::separator(p, true))
                    .child(tr("Right")),
            )
            .into_any_element(),
    );
    // @bodyshell-example-end

    // @bodyshell-example collapsible
    page.push(controls::expander(
        "demo-group",
        p,
        L::Blocks,
        tr("Expandable card"),
        Some(tr("A main setting and its secondary settings")),
        Some(controls::switch("demo-group-switch", p, switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))),
        |_| {
            vec![
                controls::sub(p, tr("First secondary setting"), Some(tr("A row without an icon, aligned under the title")), controls::chip(p, if switch_on { tr("Active") } else { tr("Inactive") })),
                controls::sub(p, tr("Second secondary setting"), None, controls::badge(p, tr("Beta"))),
            ]
        },
        cx,
    ));
    // @bodyshell-example-end

    page.push(v_flex().h(px(4.)).into_any_element());
    page
}

/// The page's dialogs, drawn over the whole window by `Shell::render`; none while both are closed.
pub fn dialogs(shell: &Shell, p: &Palette, cx: &mut Context<Shell>) -> Option<AnyElement> {
    // @bodyshell-example confirm-dialog
    if shell.dialog_open {
        let cancel = act(cx, |this, _| this.dialog_open = false);
        let reset = act(cx, |this, _| {
            this.dialog_open = false;
            this.demo = Demo::default();
        });
        return Some(controls::dialog(
            p,
            tr("Reset the demo?"),
            tr("The controls of this page go back to their starting state. Your appearance settings do not change."),
            // the safe answer first, the one that cannot be undone in the danger colour
            vec![controls::button("dialog-cancel", p, tr("Cancel"), cancel), controls::button_of("dialog-ok", p, ButtonKind::Danger, None, tr("Reset"), reset)],
            act(cx, |this, _| this.dialog_open = false),
            cx,
        ));
    }
    // @bodyshell-example-end
    // @bodyshell-example dialog
    if shell.info_open {
        let close = act(cx, |this, _| this.info_open = false);
        return Some(controls::dialog(
            p,
            tr("About this page"),
            tr("Each control here is a function of src/controls.rs, drawn on the palette. Escape or a press outside closes this window."),
            vec![controls::button_of("dialog-close", p, ButtonKind::Accent, None, tr("Close"), close)],
            act(cx, |this, _| this.info_open = false),
            cx,
        ));
    }
    // @bodyshell-example-end
    None
}

/// The rows of the page's table: a few files, by name, kind and size. A press on a column's header sorts by it; a
/// third press puts the rows back in the order written here.
pub struct FilesTable {
    rows: Vec<(&'static str, &'static str, u32)>,
}

const FILES: [(&str, &str, u32); 10] = [
    ("budget.xlsx", tr_key("Spreadsheet"), 48),
    ("holiday.jpg", tr_key("Image"), 2480),
    ("notes.md", tr_key("Text"), 4),
    ("report.pdf", tr_key("Document"), 312),
    ("song.mp3", tr_key("Audio"), 5120),
    ("slides.pptx", tr_key("Presentation"), 1650),
    ("todo.txt", tr_key("Text"), 1),
    ("logo.svg", tr_key("Image"), 12),
    ("archive.zip", tr_key("Archive"), 9300),
    ("letter.docx", tr_key("Document"), 27),
];

impl FilesTable {
    pub fn new() -> Self {
        Self { rows: FILES.to_vec() }
    }

    fn cell(&self, row: usize, col: usize) -> String {
        let Some(&(name, kind, size)) = self.rows.get(row) else { return String::new() };
        match col {
            0 => name.to_string(),
            1 => tr(kind).to_string(),
            _ => tr_with("{size} KB", &[("size", &size)]),
        }
    }
}

impl TableDelegate for FilesTable {
    fn columns_count(&self, _: &App) -> usize {
        3
    }

    fn rows_count(&self, _: &App) -> usize {
        self.rows.len()
    }

    fn column(&self, col_ix: usize, _: &App) -> Column {
        match col_ix {
            0 => Column::new("name", tr("Name")).width(px(200.)).sortable(),
            1 => Column::new("kind", tr("Kind")).width(px(160.)).sortable(),
            _ => Column::new("size", tr("Size")).width(px(120.)).text_right().sortable(),
        }
    }

    fn perform_sort(&mut self, col_ix: usize, sort: ColumnSort, _: &mut Window, _: &mut Context<TableState<Self>>) {
        match col_ix {
            0 => self.rows.sort_by_key(|r| r.0),
            1 => self.rows.sort_by_key(|r| tr(r.1)),
            _ => self.rows.sort_by_key(|r| r.2),
        }
        match sort {
            ColumnSort::Ascending => {}
            ColumnSort::Descending => self.rows.reverse(),
            ColumnSort::Default => self.rows = FILES.to_vec(),
        }
    }

    fn render_td(&mut self, row_ix: usize, col_ix: usize, _: &mut Window, _: &mut Context<TableState<Self>>) -> impl IntoElement {
        self.cell(row_ix, col_ix)
    }

    fn cell_label(&self, row_ix: usize, col_ix: usize, _: &App) -> Option<SharedString> {
        Some(self.cell(row_ix, col_ix).into())
    }
}
