//! The Components page: the 24 base components of a windowed bodyshell app, each one live, in the look of the app
//! (`npx create-bodyshell list --components` names them). egui's own widgets are used where egui has them, the
//! template's own (`src/widgets.rs`) where it has none. Handy while building; leave the module out before shipping
//! (`--without gallery`).

use eframe::egui::{self, Key, KeyboardShortcut, Modifiers, RichText};

use crate::i18n::{tr, tr_key, tr_with};
use crate::icons::Icon;
use crate::theme::Look;
use crate::widgets::{self, BadgeTone, TableState, Toasts, Tone};

/// How much room a row takes: the choices of the radio buttons.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
enum Density {
    Compact,
    #[default]
    Regular,
    Roomy,
}

impl Density {
    const ALL: [Density; 3] = [Density::Compact, Density::Regular, Density::Roomy];

    fn label(self) -> &'static str {
        match self {
            Density::Compact => tr("Compact"),
            Density::Regular => tr("Regular"),
            Density::Roomy => tr("Roomy"),
        }
    }
}

/// The choices of the combo box.
const STATUSES: [&str; 3] = [tr_key("Draft"), tr_key("In review"), tr_key("Published")];
/// The rows of the list.
const FOLDERS: [&str; 6] =
    [tr_key("Inbox"), tr_key("Drafts"), tr_key("Sent"), tr_key("Archive"), tr_key("Spam"), tr_key("Bin")];
/// The columns of the table, and its rows: name, kind, size in kilobytes, last change.
const FILE_COLUMNS: [&str; 4] = [tr_key("Name"), tr_key("Kind"), tr_key("Size (KB)"), tr_key("Changed")];
const FILES: [(&str, &str, u32, &str); 8] = [
    ("budget.xlsx", tr_key("Spreadsheet"), 48, "2026-11-28"),
    ("cover.png", tr_key("Picture"), 1240, "2026-10-02"),
    ("notes.md", tr_key("Text"), 3, "2026-12-01"),
    ("report.pdf", tr_key("Document"), 320, "2026-11-14"),
    ("slides.pptx", tr_key("Presentation"), 2210, "2026-09-21"),
    ("song.mp3", tr_key("Sound"), 4100, "2026-08-30"),
    ("todo.txt", tr_key("Text"), 1, "2026-12-04"),
    ("video.mp4", tr_key("Video"), 88000, "2026-07-12"),
];
/// The tabs, each with what it shows.
const TABS: [(&str, &str); 3] = [
    (tr_key("Overview"), tr_key("What the project is about, in a few lines.")),
    (tr_key("Activity"), tr_key("What changed lately, the latest first.")),
    (tr_key("Notes"), tr_key("What to remember for the next time.")),
];
/// The keys of two items of the menu, which work while it is closed too.
const DUPLICATE: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::D);
const RENAME: KeyboardShortcut = KeyboardShortcut::new(Modifiers::NONE, Key::F2);
/// How long the demo task lasts, in seconds.
const TASK_SECONDS: f64 = 3.0;
/// How long the text about you may be.
const ABOUT_MAX: usize = 200;

/// What the page keeps between two frames: the value of each control.
pub struct State {
    /// The button pressed last.
    last_action: Option<&'static str>,
    name: String,
    about: String,
    remind: bool,
    email: bool,
    phone: bool,
    notifications: bool,
    density: Density,
    status: usize,
    volume: f32,
    folder: usize,
    files: TableState,
    tab: usize,
    /// The project's name, and the one being typed while the dialog that renames it is open.
    project: String,
    draft: String,
    renaming: bool,
    /// Whether "Reset the demo" is asking for confirmation.
    resetting: bool,
    pinned: bool,
    /// When the demo task started, while it runs; whether it ended.
    task: Option<f64>,
    task_done: bool,
    toasts: Toasts,
    /// The toasts whose action undoes the sending, and tries it again.
    sent: Option<u64>,
    failed: Option<u64>,
}

impl Default for State {
    fn default() -> Self {
        Self {
            last_action: None,
            name: String::new(),
            about: String::new(),
            remind: true,
            email: true,
            phone: false,
            notifications: false,
            density: Density::default(),
            status: 0,
            volume: 40.0,
            folder: 0,
            files: TableState::default(),
            tab: 0,
            project: "Atlas".to_string(),
            draft: String::new(),
            renaming: false,
            resetting: false,
            pinned: false,
            task: None,
            task_done: false,
            toasts: Toasts::default(),
            sent: None,
            failed: None,
        }
    }
}

impl State {
    /// An item of the menu was chosen: a toast says which.
    fn chosen(&mut self, item: &'static str) {
        self.toasts.push(Tone::Information, tr_with("Chosen: {item}", &[("item", &tr(item))]), None);
    }
}

pub fn show(ui: &mut egui::Ui, look: &Look, state: &mut State) {
    widgets::page_header(
        ui,
        look,
        tr("Components"),
        tr("egui's widgets in the look of the app, and the widgets of src/widgets.rs."),
    );
    // the keys of the menu's items, while no dialog is open
    if ui.memory(|m| m.top_modal_layer()).is_none() {
        if ui.input_mut(|i| i.consume_shortcut(&DUPLICATE)) {
            state.chosen(tr_key("Duplicate"));
        }
        if ui.input_mut(|i| i.consume_shortcut(&RENAME)) {
            state.chosen(tr_key("Rename"));
        }
    }

    acting_and_typing(ui, look, state);
    choosing(ui, look, state);
    on_top_of_the_page(ui, look, state);
    telling_what_happens(ui, look, state);
    arranging(ui, look);
}

fn acting_and_typing(ui: &mut egui::Ui, look: &Look, state: &mut State) {
    widgets::section(ui, tr("Buttons"));
    // @bodyshell-example button
    widgets::card(ui, look, |ui| {
        ui.horizontal_wrapped(|ui| {
            if ui.button(tr("Standard")).clicked() {
                state.last_action = Some(tr_key("Standard"));
            }
            if widgets::accent_button(ui, look, tr("Accent")).clicked() {
                state.last_action = Some(tr_key("Accent"));
            }
            if widgets::danger_button(ui, look, tr("Delete")).clicked() {
                state.last_action = Some(tr_key("Delete"));
            }
            if widgets::quiet_button(ui, look, tr("Quiet")).clicked() {
                state.last_action = Some(tr_key("Quiet"));
            }
            ui.add_enabled(false, egui::Button::new(tr("Unavailable")));
        });
        ui.horizontal_wrapped(|ui| {
            if widgets::icon_text_button(ui, look, Icon::Add, tr("New item")).clicked() {
                state.last_action = Some(tr_key("New item"));
            }
            // (an icon alone: its name is read by assistive technology, and shown in its tooltip)
            if widgets::icon_button(ui, look, Icon::Search, tr("Search")).clicked() {
                state.last_action = Some(tr_key("Search"));
            }
        });
        let action = match state.last_action {
            Some(name) => tr_with("Last action: {action}", &[("action", &tr(name))]),
            None => tr("No action yet").to_string(),
        };
        ui.label(RichText::new(action).color(look.p.text_muted));
    });
    // @bodyshell-example-end

    widgets::section(ui, tr("Text fields"));
    // @bodyshell-example text-field
    widgets::card(ui, look, |ui| {
        let error = state.name.chars().any(|c| c.is_ascii_digit()).then(|| tr("A first name has no digits."));
        let hint = tr("As it will show on your profile.");
        widgets::field(ui, look, tr("Your first name"), Some(hint), error, |ui| {
            ui.add(egui::TextEdit::singleline(&mut state.name).hint_text("Ada"))
        });
        let name = state.name.trim();
        let greeting = if name.is_empty() {
            tr("Type a first name to see the text follow what you type").to_string()
        } else {
            tr_with("Hello, {name}!", &[("name", &name)])
        };
        ui.label(RichText::new(greeting).color(look.p.text_muted));
        ui.add_space(4.0);
        // a field that cannot be changed (a `&str` is a text egui shows but does not edit)
        ui.add_enabled_ui(false, |ui| {
            let mut account = "BS-2041";
            let hint = tr("Given with the account; it does not change.");
            widgets::field(ui, look, tr("Account number"), Some(hint), None, |ui| {
                ui.add(egui::TextEdit::singleline(&mut account))
            });
        });
    });
    // @bodyshell-example-end
    // @bodyshell-example textarea
    widgets::card(ui, look, |ui| {
        // it grows with its text up to five lines or so, then scrolls
        let length = state.about.chars().count();
        let count = tr_with("{count} of {max} characters", &[("count", &length), ("max", &ABOUT_MAX)]);
        let too_long = tr_with("At most {max} characters: {count} now.", &[("count", &length), ("max", &ABOUT_MAX)]);
        let error = (length > ABOUT_MAX).then_some(too_long.as_str());
        widgets::field(ui, look, tr("About you"), Some(&count), error, |ui| {
            egui::ScrollArea::vertical()
                .id_salt("about you")
                .max_height(110.0)
                .show(ui, |ui| {
                    let editor = egui::TextEdit::multiline(&mut state.about)
                        .hint_text(tr("A few lines about yourself"))
                        .desired_rows(2)
                        .desired_width(f32::INFINITY);
                    ui.add(editor)
                })
                .inner
        });
    });
    // @bodyshell-example-end
}

fn choosing(ui: &mut egui::Ui, look: &Look, state: &mut State) {
    widgets::section(ui, tr("Choices"));
    // @bodyshell-example checkbox
    widgets::setting(ui, look, tr("Check box"), tr("A choice that is ticked and unticked"), |ui| {
        ui.checkbox(&mut state.remind, tr("Remind me"));
    });
    widgets::card(ui, look, |ui| {
        // a check box over others: ticked when they all are, mixed when only some are
        let (all, some) = (state.email && state.phone, state.email || state.phone);
        let mut every = all;
        let parent = egui::Checkbox::new(&mut every, tr("Every channel")).indeterminate(some && !all);
        if ui.add(parent).changed() {
            (state.email, state.phone) = (every, every);
        }
        ui.indent("channels", |ui| {
            ui.checkbox(&mut state.email, tr("Email"));
            ui.checkbox(&mut state.phone, tr("Text message"));
        });
    });
    // @bodyshell-example-end
    // @bodyshell-example switch
    widgets::setting(ui, look, tr("Switch"), tr("A setting with two states"), |ui| {
        widgets::switch(ui, look, &mut state.notifications, tr("Notifications"));
    });
    // @bodyshell-example-end
    // @bodyshell-example radio-group
    widgets::setting_wide(ui, look, tr("Radio buttons"), tr("One choice among a few"), |ui| {
        let chosen = Density::ALL.iter().position(|choice| *choice == state.density);
        let mut group = widgets::Choices::new(ui, widgets::Arrows::All, Density::ALL.len(), chosen);
        for (i, choice) in Density::ALL.into_iter().enumerate() {
            if group.picked(i, &widgets::radio(ui, group.sense(i), state.density == choice, choice.label())) {
                state.density = choice;
            }
        }
    });
    // @bodyshell-example-end
    // @bodyshell-example select
    widgets::setting(ui, look, tr("Combo box"), tr("One choice in a list that opens"), |ui| {
        widgets::select(ui, "status", tr("Status"), &STATUSES.map(tr), &mut state.status);
    });
    // @bodyshell-example-end

    widgets::section(ui, tr("Slider and progress bar"));
    widgets::card(ui, look, |ui| {
        // @bodyshell-example slider
        widgets::slider(ui, &mut state.volume, 0.0..=100.0, 1.0, tr("Volume"));
        // @bodyshell-example-end
        // @bodyshell-example progress-bar
        ui.add(egui::ProgressBar::new(state.volume / 100.0).desired_width(220.0).desired_height(6.0));
        // @bodyshell-example-end
        let level =
            tr_with("Level: {level} out of 100. The progress bar follows the slider.", &[("level", &state.volume)]);
        ui.label(RichText::new(level).color(look.p.text_muted));
    });

    widgets::section(ui, tr("List"));
    // @bodyshell-example list
    widgets::card(ui, look, |ui| {
        let rows = FOLDERS.map(tr);
        let listed = ui.scope(|ui| {
            ui.set_max_width(260.0);
            widgets::list(ui, look, tr("Folders"), &rows, &mut state.folder)
        });
        // Enter or a double click opens a folder: here a toast says which
        if let Some(row) = listed.inner {
            state.toasts.push(Tone::Information, tr_with("Opened: {folder}", &[("folder", &rows[row])]), None);
        }
        let selected = tr_with("Selected: {folder}", &[("folder", &rows[state.folder])]);
        ui.label(RichText::new(selected).color(look.p.text_muted));
    });
    // @bodyshell-example-end

    widgets::section(ui, tr("Table"));
    // @bodyshell-example table
    widgets::card(ui, look, |ui| {
        let columns = FILE_COLUMNS.map(tr);
        let rows: Vec<Vec<String>> = FILES
            .iter()
            .map(|(name, kind, size, changed)| {
                vec![name.to_string(), tr(kind).to_string(), size.to_string(), changed.to_string()]
            })
            .collect();
        widgets::table(ui, look, tr("Files"), &columns, &rows, &mut state.files);
        let selected = match state.files.selected {
            Some(row) => tr_with("Selected file: {file}", &[("file", &FILES[row].0)]),
            None => tr("No file selected").to_string(),
        };
        ui.label(RichText::new(selected).color(look.p.text_muted));
    });
    // @bodyshell-example-end

    widgets::section(ui, tr("Tabs"));
    // @bodyshell-example tabs
    widgets::card(ui, look, |ui| {
        widgets::tabs(ui, look, &TABS.map(|(name, _)| tr(name)), &mut state.tab);
        ui.label(tr(TABS[state.tab].1));
    });
    // @bodyshell-example-end
}

fn on_top_of_the_page(ui: &mut egui::Ui, look: &Look, state: &mut State) {
    widgets::section(ui, tr("Dialogs"));
    // @bodyshell-example dialog
    widgets::setting(ui, look, tr("Dialog"), &tr_with("Project: {name}", &[("name", &state.project)]), |ui| {
        if ui.button(tr("Rename")).clicked() {
            state.draft = state.project.clone();
            state.renaming = true;
        }
    });
    widgets::dialog(ui, "rename the project", &mut state.renaming, tr("Rename the project"), |ui, just_opened| {
        let name = widgets::field(ui, look, tr("Project name"), None, None, |ui| {
            ui.add(egui::TextEdit::singleline(&mut state.draft))
        });
        if just_opened {
            name.request_focus();
        }
        widgets::dialog_buttons(ui, |ui| {
            let save = widgets::accent_button(ui, look, tr("Save"));
            let cancel = ui.button(tr("Cancel"));
            if save.clicked() && !state.draft.trim().is_empty() {
                state.project = state.draft.trim().to_string();
            }
            save.clicked() || cancel.clicked()
        })
    });
    // @bodyshell-example-end
    // @bodyshell-example confirm-dialog
    widgets::setting(
        ui,
        look,
        tr("Confirmation"),
        tr("A question asked over the window, with its two answers"),
        |ui| {
            if ui.button(tr("Reset the demo")).clicked() {
                state.resetting = true;
            }
        },
    );
    let confirmed = widgets::confirm(
        ui,
        look,
        "reset the demo",
        &mut state.resetting,
        tr("Reset the demo?"),
        tr("The controls of this page go back to their starting state. Your appearance settings do not change."),
        tr("Reset"),
    );
    if confirmed {
        *state = State::default();
    }
    // @bodyshell-example-end

    widgets::section(ui, tr("Menu and tooltip"));
    // @bodyshell-example dropdown-menu
    widgets::setting(ui, look, tr("Dropdown menu"), tr("Actions in a menu opened from a button"), |ui| {
        widgets::dropdown_menu(ui, tr("Actions"), |ui| {
            let duplicate = egui::Button::new(tr("Duplicate")).shortcut_text(ui.ctx().format_shortcut(&DUPLICATE));
            if ui.add(duplicate).clicked() {
                state.chosen(tr_key("Duplicate"));
            }
            if ui.add(egui::Button::new(tr("Rename")).shortcut_text(ui.ctx().format_shortcut(&RENAME))).clicked() {
                state.chosen(tr_key("Rename"));
            }
            ui.separator();
            ui.checkbox(&mut state.pinned, tr("Pinned"));
            ui.add_enabled(false, egui::Button::new(tr("Move to another project")));
            ui.separator();
            if ui.button(RichText::new(tr("Remove")).color(look.p.danger)).clicked() {
                state.chosen(tr_key("Remove"));
            }
        });
    });
    // @bodyshell-example-end
    // @bodyshell-example tooltip
    widgets::setting(
        ui,
        look,
        tr("Tooltip"),
        tr("A short text about a control, for the pointer and the keyboard"),
        |ui| {
            widgets::tooltip(ui.button(tr("Share")), tr("Send a link to this page"));
        },
    );
    // @bodyshell-example-end
}

fn telling_what_happens(ui: &mut egui::Ui, look: &Look, state: &mut State) {
    widgets::section(ui, tr("Telling what happens"));
    // @bodyshell-example spinner progress-bar
    widgets::card(ui, look, |ui| {
        let now = ui.input(|i| i.time);
        if state.task.is_some_and(|start| now - start >= TASK_SECONDS) {
            (state.task, state.task_done) = (None, true);
        }
        ui.horizontal(|ui| match state.task {
            Some(start) => {
                // shown while the task runs, and so gone when it ends
                widgets::spinner(ui, look, tr("Working"));
                widgets::busy_bar(ui, look, tr("Working"), 160.0);
                ui.label(tr("Working"));
                ui.ctx().request_repaint_after_secs((start + TASK_SECONDS - now) as f32);
            }
            None => {
                if ui.button(tr("Start a task")).clicked() {
                    state.task = Some(now);
                }
                let what = if state.task_done { tr("The task is done.") } else { tr("A task whose end is unknown") };
                ui.label(RichText::new(what).color(look.p.text_muted));
            }
        });
    });
    // @bodyshell-example-end
    // @bodyshell-example toast
    widgets::setting_wide(ui, look, tr("Toasts"), tr("Notifications that go away by themselves"), |ui| {
        if ui.button(tr("Information")).clicked() {
            state.toasts.push(Tone::Information, tr("The draft is saved."), None);
        }
        if ui.button(tr("Success")).clicked() {
            state.sent = Some(state.toasts.push(Tone::Success, tr("The file is sent."), Some(tr("Undo"))));
        }
        if ui.button(tr("Warning")).clicked() {
            state.toasts.push(Tone::Warning, tr("The disk is almost full."), None);
        }
        if ui.button(tr("Error")).clicked() {
            state.failed =
                Some(state.toasts.push(Tone::Danger, tr("The file could not be sent."), Some(tr("Try again"))));
        }
    });
    let acted = state.toasts.show(ui.ctx(), look);
    if acted.is_some() && acted == state.sent {
        state.toasts.push(Tone::Information, tr("The sending is undone."), None);
    } else if acted.is_some() && acted == state.failed {
        state.toasts.push(Tone::Success, tr("The file is sent."), None);
    }
    // @bodyshell-example-end
    // @bodyshell-example alert
    widgets::card(ui, look, |ui| {
        let title = tr("A new version is out");
        widgets::alert(ui, look, Tone::Information, title, tr("It searches faster."), None);
        widgets::alert(ui, look, Tone::Success, tr("Saved"), tr("Your changes are kept."), None);
        widgets::alert(ui, look, Tone::Warning, tr("Almost full"), tr("Only 2 GB are left on the disk."), None);
        let retry = widgets::alert(
            ui,
            look,
            Tone::Danger,
            tr("Not sent"),
            tr("The server did not answer."),
            Some(tr("Send again")),
        );
        if retry.is_some_and(|button| button.clicked()) {
            state.toasts.push(Tone::Success, tr("The file is sent."), None);
        }
    });
    // @bodyshell-example-end
    // @bodyshell-example badge
    widgets::card(ui, look, |ui| {
        ui.horizontal_wrapped(|ui| {
            widgets::badge(ui, look, BadgeTone::Neutral, tr("Archived"));
            widgets::badge(ui, look, BadgeTone::Accent, tr("New"));
            widgets::badge(ui, look, BadgeTone::Success, tr("Paid"));
            widgets::badge(ui, look, BadgeTone::Warning, tr("Late"));
            // (a count)
            widgets::badge(ui, look, BadgeTone::Danger, "3");
        });
    });
    // @bodyshell-example-end
    // @bodyshell-example empty-state
    widgets::card(ui, look, |ui| {
        let title = tr("No messages yet");
        let write = widgets::empty_state(
            ui,
            look,
            Icon::Inbox,
            title,
            tr("The messages you get will show here."),
            Some(tr("Write a message")),
        );
        if write.is_some_and(|button| button.clicked()) {
            state.toasts.push(Tone::Information, tr("A new message is open."), None);
        }
    });
    // @bodyshell-example-end
}

fn arranging(ui: &mut egui::Ui, look: &Look) {
    widgets::section(ui, tr("Arranging"));
    // @bodyshell-example card
    widgets::card(ui, look, |ui| {
        ui.scope(|ui| widgets::caption(ui, look, tr("Weekly report"), tr("Every Monday morning")));
        ui.label(tr("The figures of the week, sent to the whole team."));
        ui.horizontal(|ui| {
            _ = widgets::accent_button(ui, look, tr("Open"));
            _ = widgets::quiet_button(ui, look, tr("Later"));
        });
    });
    // @bodyshell-example-end
    // @bodyshell-example separator
    widgets::card(ui, look, |ui| {
        ui.label(tr("Above the line"));
        ui.separator();
        ui.horizontal(|ui| {
            ui.label(tr("Left"));
            ui.separator();
            ui.label(tr("Right"));
        });
    });
    // @bodyshell-example-end
    // @bodyshell-example collapsible
    widgets::card(ui, look, |ui| {
        egui::CollapsingHeader::new(tr("Advanced options")).id_salt("advanced options").show(ui, |ui| {
            ui.label(tr("What most people never need to change."));
        });
    });
    // @bodyshell-example-end
}
