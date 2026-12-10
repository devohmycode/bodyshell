//! The Gallery page: the 24 base components of a windowed app (`docs/gui-components.md` in create-bodyshell), live,
//! each with what it does and the states it has. Handy while building; the `gallery` module can be left out of a new
//! app, or this file deleted with its entry in `src/app.rs`.
//!
//! Each example sits between two marker comments that name its component: create-bodyshell reads them as the
//! component's example.

use std::time::Duration;

use dioxus::prelude::*;

use crate::components::{
    Alert, AlertKind, Badge, BadgeKind, Button, ButtonKind, Checkbox, Choice, Collapsible, Column, ConfirmDialog, Dialog, DropdownMenu, EmptyState, IconButton,
    IconName, ListBox, MenuItem, PageHeader, ProgressBar, Section, Select, Separator, SettingCard, Slider, Spinner, Switch, Table, Tabs, TextArea,
    TextField, ToastKind, Tooltip, next_sort, notify, notify_with_action,
};
use crate::i18n::{tr, tr_with};

#[component]
pub fn Gallery() -> Element {
    rsx! {
        div { class: "page",
            PageHeader {
                title: tr("Gallery"),
                subtitle: tr("The 24 base components, live. Each one works with the keyboard (Tab, Space, Enter, the arrows, Escape) as with the mouse."),
            }
            Section { title: tr("Acting and typing") }
            Buttons {}
            Fields {}
            TextAreaDemo {}
            Section { title: tr("Choosing") }
            Checkboxes {}
            SwitchDemo {}
            RadioDemo {}
            SelectDemo {}
            SliderDemo {}
            TabsDemo {}
            Lists {}
            TableDemo {}
            Section { title: tr("On top of the page") }
            DialogDemo {}
            ConfirmDemo {}
            MenuDemo {}
            TooltipDemo {}
            Section { title: tr("Telling what happens") }
            ProgressDemo {}
            SpinnerDemo {}
            Notifications {}
            Alerts {}
            Badges {}
            EmptyDemo {}
            Section { title: tr("Arranging") }
            CardDemo {}
            SeparatorDemo {}
            CollapsibleDemo {}
        }
    }
}

// @bodyshell-example button
#[component]
fn Buttons() -> Element {
    let mut pressed = use_signal(|| 0u32);
    rsx! {
        SettingCard {
            icon: IconName::Grid,
            title: tr("Buttons"),
            description: tr("Four kinds, with or without an icon, or only an icon"),
            below: rsx! {
                div { class: "gallery-row",
                    Button { label: tr("Standard"), onclick: move |_| pressed += 1 }
                    Button { label: tr("Main action"), kind: ButtonKind::Accent, onclick: move |_| pressed += 1 }
                    Button { label: tr("Subtle"), kind: ButtonKind::Subtle, onclick: move |_| pressed += 1 }
                    Button { label: tr("Delete"), kind: ButtonKind::Danger, icon: IconName::CircleX, onclick: move |_| pressed += 1 }
                    Button { label: tr("Unavailable"), disabled: true, onclick: move |_| pressed += 1 }
                    IconButton { icon: IconName::Bell, label: tr("An icon button"), onclick: move |_| pressed += 1 }
                }
                p { class: "gallery-output", {tr_with("Pressed {count} times", &[("count", &pressed())])} }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example text-field
#[component]
fn Fields() -> Element {
    let mut name = use_signal(String::new);
    let mut email = use_signal(String::new);
    let mut sent = use_signal(String::new);
    let email_now = email();
    let email_invalid = !email_now.is_empty() && !email_now.contains('@');
    rsx! {
        SettingCard {
            icon: IconName::FileText,
            title: tr("Text fields"),
            description: tr("A label, a hint under the field, and what is wrong in red"),
            below: rsx! {
                div { class: "gallery-grid",
                    TextField {
                        label: tr("Name"),
                        value: name(),
                        placeholder: tr("Ada Lovelace"),
                        hint: tr("Enter keeps it"),
                        oninput: move |text| name.set(text),
                        onenter: move |text| sent.set(text),
                    }
                    TextField {
                        label: tr("Email"),
                        value: email_now,
                        placeholder: "ada@example.com",
                        hint: if email_invalid { tr("An email address holds an @") } else { tr("Checked as you type") },
                        invalid: email_invalid,
                        oninput: move |text| email.set(text),
                    }
                    TextField {
                        label: tr("Unavailable"),
                        value: tr("Read only"),
                        disabled: true,
                        oninput: move |_| {},
                    }
                }
                if !sent().is_empty() {
                    p { class: "gallery-output", {tr_with("Kept: {text}", &[("text", &sent())])} }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example textarea
#[component]
fn TextAreaDemo() -> Element {
    const LIMIT: usize = 200;
    let mut message = use_signal(String::new);
    let length = message().chars().count();
    let too_long = length > LIMIT;
    rsx! {
        SettingCard {
            icon: IconName::FileText,
            title: tr("Text area"),
            description: tr("It grows with its text up to eight lines, then scrolls"),
            below: rsx! {
                div { class: "gallery-grid",
                    TextArea {
                        label: tr("Message"),
                        value: message(),
                        placeholder: tr("Write a few lines…"),
                        hint: if too_long {
                            tr_with("At most {limit} characters", &[("limit", &LIMIT)])
                        } else {
                            tr_with("{count} characters", &[("count", &length)])
                        },
                        invalid: too_long,
                        oninput: move |text| message.set(text),
                    }
                    TextArea {
                        label: tr("Unavailable"),
                        value: tr("Read only"),
                        rows: 2,
                        disabled: true,
                        oninput: move |_| {},
                    }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example checkbox
#[component]
fn Checkboxes() -> Element {
    let mut news = use_signal(|| true);
    let mut tips = use_signal(|| false);
    let all = news() && tips();
    let some = news() != tips();
    rsx! {
        SettingCard {
            icon: IconName::Check,
            title: tr("Checkboxes"),
            description: tr("Space ticks the one that has the focus; the first one stands for the two below it"),
            below: rsx! {
                div { class: "gallery-column",
                    Checkbox {
                        label: tr("All the messages"),
                        checked: all,
                        mixed: some,
                        onchange: move |v| {
                            news.set(v);
                            tips.set(v);
                        },
                    }
                    div { class: "gallery-column gallery-indent",
                        Checkbox { label: tr("Send me the news"), checked: news(), onchange: move |v| news.set(v) }
                        Checkbox { label: tr("Show the tips"), checked: tips(), onchange: move |v| tips.set(v) }
                    }
                    Checkbox { label: tr("Unavailable"), checked: true, disabled: true, onchange: move |_| {} }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example switch
#[component]
fn SwitchDemo() -> Element {
    let mut sync = use_signal(|| true);
    rsx! {
        SettingCard {
            icon: IconName::Layers,
            title: tr("Switch"),
            description: if sync() { tr("Synchronisation is on") } else { tr("Synchronisation is off") },
            Switch { label: tr("Synchronise"), checked: sync(), onchange: move |v| sync.set(v) }
            Switch { label: tr("Unavailable"), checked: false, disabled: true, onchange: move |_| {} }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example radio-group
#[component]
fn RadioDemo() -> Element {
    let mut size = use_signal(|| "medium".to_string());
    let sizes = vec![
        ("small".to_string(), tr("Small").to_string()),
        ("medium".to_string(), tr("Medium").to_string()),
        ("large".to_string(), tr("Large").to_string()),
    ];
    rsx! {
        SettingCard {
            icon: IconName::Contrast,
            title: tr("Choice"),
            description: tr("Radio buttons: the arrows move the choice"),
            Choice { name: "gallery-size", label: tr("Size"), options: sizes, selected: size(), onchange: move |v| size.set(v) }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example select
#[component]
fn SelectDemo() -> Element {
    let mut country = use_signal(|| "fr".to_string());
    let countries: Vec<(String, String)> = [
        ("de", tr("Germany")),
        ("be", tr("Belgium")),
        ("ca", tr("Canada")),
        ("es", tr("Spain")),
        ("fr", tr("France")),
        ("it", tr("Italy")),
        ("jp", tr("Japan")),
        ("ch", tr("Switzerland")),
    ]
    .iter()
    .map(|(code, name)| (code.to_string(), name.to_string()))
    .collect();
    let chosen = countries.iter().find(|(code, _)| *code == country()).map(|(_, name)| name.clone()).unwrap_or_default();
    rsx! {
        SettingCard {
            icon: IconName::Languages,
            title: tr("Select"),
            description: tr("Enter, Space or Alt+Down opens it; the first letters find an item; Escape closes it unchanged"),
            below: rsx! {
                div { class: "gallery-grid",
                    Select {
                        label: tr("Country"),
                        options: countries.clone(),
                        selected: country(),
                        hint: tr_with("Chosen: {item}", &[("item", &chosen)]),
                        onchange: move |v| country.set(v),
                    }
                    Select {
                        label: tr("Unavailable"),
                        options: countries,
                        selected: "fr",
                        disabled: true,
                        onchange: move |_| {},
                    }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example slider
#[component]
fn SliderDemo() -> Element {
    let mut volume = use_signal(|| 60u32);
    rsx! {
        SettingCard {
            icon: IconName::Droplet,
            title: tr("Slider"),
            description: tr("The arrows, Page Up, Page Down, Home and End move it"),
            Slider { label: tr("Volume"), value: volume(), step: 5, suffix: " %", oninput: move |v| volume.set(v) }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example tabs
#[component]
fn TabsDemo() -> Element {
    let mut tab = use_signal(|| 0usize);
    let tabs = vec![tr("Overview").to_string(), tr("Activity").to_string(), tr("Settings").to_string()];
    let panel = match tab() {
        0 => tr("The overview: what matters at a glance."),
        1 => tr("The activity: what happened lately."),
        _ => tr("The settings: what can be changed here."),
    };
    rsx! {
        SettingCard {
            icon: IconName::PanelLeft,
            title: tr("Tabs"),
            description: tr("The left and right arrows open the next tab"),
            below: rsx! {
                Tabs { id: "gallery-tabs", label: tr("Tabs"), tabs, selected: tab(), onselect: move |i| tab.set(i),
                    p { style: "margin: 0", "{panel}" }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example list
#[component]
fn Lists() -> Element {
    let mut selected = use_signal(|| 0usize);
    let items: Vec<String> = [tr("Inbox"), tr("Drafts"), tr("Sent items"), tr("Archives"), tr("Bin")].iter().map(|s| s.to_string()).collect();
    let chosen = items.get(selected()).cloned().unwrap_or_default();
    let names = items.clone();
    rsx! {
        SettingCard {
            icon: IconName::Folder,
            title: tr("A list to choose from"),
            description: tr("The arrows and the first letters choose; Enter or a double click opens"),
            below: rsx! {
                ListBox {
                    id: "gallery-list",
                    label: tr("Folders"),
                    items,
                    selected: selected(),
                    onselect: move |i| selected.set(i),
                    onopen: move |i: usize| notify(ToastKind::Info, tr_with("Opened: {item}", &[("item", &names[i])])),
                }
                p { class: "gallery-output", {tr_with("Chosen: {item}", &[("item", &chosen)])} }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example table
#[component]
fn TableDemo() -> Element {
    let mut sort = use_signal(|| None::<(usize, bool)>);
    let mut selected = use_signal(|| None::<usize>);
    let columns = vec![Column::new(tr("Name")), Column::new(tr("Kind")).fixed(), Column::new(tr("Size (KB)")).numeric(), Column::new(tr("Modified"))];
    let files = [
        ("notes.md", tr("Text"), "12", "2026-11-30"),
        ("budget.xlsx", tr("Spreadsheet"), "96", "2026-11-28"),
        ("holiday.jpg", tr("Picture"), "2 480", "2026-08-14"),
        ("report.pdf", tr("Document"), "1 204", "2026-11-02"),
        ("song.mp3", tr("Audio"), "5 630", "2026-06-21"),
        ("todo.txt", tr("Text"), "3", "2026-12-04"),
        ("logo.png", tr("Picture"), "48", "2026-03-09"),
        ("plan.docx", tr("Document"), "310", "2026-10-17"),
        ("photos.zip", tr("Compressed folder"), "18 950", "2026-09-01"),
        ("data.csv", tr("Spreadsheet"), "742", "2026-11-19"),
        ("readme.md", tr("Text"), "7", "2026-12-01"),
        ("cover.jpg", tr("Picture"), "860", "2026-07-30"),
    ];
    let rows: Vec<Vec<String>> = files.iter().map(|(name, kind, size, date)| vec![name.to_string(), kind.to_string(), size.to_string(), date.to_string()]).collect();
    let names: Vec<&'static str> = files.iter().map(|f| f.0).collect();
    let chosen = selected().and_then(|row| names.get(row).copied()).unwrap_or_default();
    rsx! {
        SettingCard {
            icon: IconName::Grid,
            title: tr("Table"),
            description: tr("A header sorts its column; the arrows choose a row; Enter or a double click opens it"),
            below: rsx! {
                Table {
                    label: tr("Files"),
                    columns,
                    rows,
                    sort: sort(),
                    selected: selected(),
                    height: 220,
                    onsort: move |c| sort.set(next_sort(sort(), c)),
                    onselect: move |row| selected.set(Some(row)),
                    onopen: move |row: usize| notify(ToastKind::Info, tr_with("Opened: {item}", &[("item", &names[row])])),
                }
                if !chosen.is_empty() {
                    p { class: "gallery-output", {tr_with("Chosen: {item}", &[("item", &chosen)])} }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example dialog
#[component]
fn DialogDemo() -> Element {
    let mut open = use_signal(|| false);
    let mut name = use_signal(|| "notes.md".to_string());
    rsx! {
        SettingCard {
            icon: IconName::FileText,
            title: tr("Dialog"),
            description: tr("A window over the app: Tab stays inside, Escape closes it and gives the focus back"),
            Button { label: tr("Rename…"), onclick: move |_| open.set(true) }
        }
        Dialog {
            open: open(),
            title: tr("Rename the file"),
            confirm: tr("Rename"),
            cancel: tr("Cancel"),
            onconfirm: move |_| {
                open.set(false);
                notify(ToastKind::Success, tr_with("Renamed to {name}", &[("name", &name())]));
            },
            oncancel: move |_| open.set(false),
            TextField { label: tr("Name"), value: name(), oninput: move |text| name.set(text) }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example confirm-dialog
#[component]
fn ConfirmDemo() -> Element {
    let mut open = use_signal(|| false);
    rsx! {
        SettingCard {
            icon: IconName::TriangleAlert,
            title: tr("Confirm dialog"),
            description: tr("The focus starts on Cancel; Escape cancels; the destructive answer is in red"),
            Button { label: tr("Delete the draft…"), kind: ButtonKind::Danger, onclick: move |_| open.set(true) }
        }
        ConfirmDialog {
            open: open(),
            title: tr("Delete the draft?"),
            message: tr("This cannot be undone."),
            confirm: tr("Delete"),
            cancel: tr("Cancel"),
            danger: true,
            onconfirm: move |_| {
                open.set(false);
                notify(ToastKind::Success, tr("The draft is deleted"));
            },
            oncancel: move |_| open.set(false),
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example dropdown-menu
#[component]
fn MenuDemo() -> Element {
    let mut hidden_files = use_signal(|| false);
    let mut last = use_signal(String::new);
    let file_menu = vec![
        MenuItem::action("new", tr("New")).shortcut("Ctrl+N"),
        MenuItem::action("open", tr("Open…")).shortcut("Ctrl+O"),
        MenuItem::Separator,
        MenuItem::check("hidden", tr("Show hidden files"), hidden_files()),
        MenuItem::Separator,
        MenuItem::action("export", tr("Export as PDF")).disabled(),
        MenuItem::action("delete", tr("Delete")).shortcut("Del"),
    ];
    let more_menu = vec![MenuItem::action("share", tr("Share")), MenuItem::action("duplicate", tr("Duplicate"))];
    let label_of = |id: &str| -> &'static str {
        match id {
            "new" => tr("New"),
            "open" => tr("Open…"),
            "hidden" => tr("Show hidden files"),
            "delete" => tr("Delete"),
            "share" => tr("Share"),
            _ => tr("Duplicate"),
        }
    };
    rsx! {
        SettingCard {
            icon: IconName::Ellipsis,
            title: tr("Drop-down menu"),
            description: tr("The arrows go round its items; Enter chooses; Escape closes it"),
            below: rsx! {
                div { class: "gallery-row",
                    DropdownMenu {
                        label: tr("File"),
                        items: file_menu,
                        onselect: move |id: String| {
                            if id == "hidden" {
                                hidden_files.toggle();
                            }
                            last.set(label_of(&id).to_string());
                        },
                    }
                    DropdownMenu {
                        label: tr("More actions"),
                        icon: IconName::Ellipsis,
                        icon_only: true,
                        items: more_menu,
                        onselect: move |id: String| last.set(label_of(&id).to_string()),
                    }
                }
                if !last().is_empty() {
                    p { class: "gallery-output", {tr_with("Chosen: {item}", &[("item", &last())])} }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example tooltip
#[component]
fn TooltipDemo() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Info,
            title: tr("Tooltip"),
            description: tr("On hover or keyboard focus, after a short delay; Escape hides it"),
            Tooltip { text: tr("Saves the document (Ctrl+S)"),
                Button { label: tr("Save"), onclick: move |_| notify(ToastKind::Success, tr("Saved")) }
            }
            Tooltip { text: tr("Copies a link to the document"),
                Button { label: tr("Share"), kind: ButtonKind::Subtle, onclick: move |_| {} }
            }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example progress-bar
#[component]
fn ProgressDemo() -> Element {
    let mut copied = use_signal(|| 40u32);
    rsx! {
        SettingCard {
            icon: IconName::Layers,
            title: tr("Progress bar"),
            description: tr("Its value, or a running stripe while the total is unknown"),
            below: rsx! {
                div { class: "gallery-grid",
                    ProgressBar { label: tr("Copying the files"), value: Some(copied()) }
                    ProgressBar { label: tr("Looking for updates"), value: None }
                }
                div { class: "gallery-row",
                    Button { label: tr("Less"), kind: ButtonKind::Subtle, onclick: move |_| copied.set(copied().saturating_sub(10)) }
                    Button { label: tr("More"), kind: ButtonKind::Subtle, onclick: move |_| copied.set((copied() + 10).min(100)) }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example spinner
#[component]
fn SpinnerDemo() -> Element {
    let mut running = use_signal(|| false);
    let mut done = use_signal(|| false);
    let start = move |_: MouseEvent| {
        running.set(true);
        done.set(false);
        spawn(async move {
            tokio::time::sleep(Duration::from_secs(3)).await;
            running.set(false);
            done.set(true);
        });
    };
    rsx! {
        SettingCard {
            icon: IconName::Reset,
            title: tr("Spinner"),
            description: tr("It turns while a task runs and stops when it ends"),
            if running() {
                Spinner { label: tr("Loading…"), show_label: true }
            } else if done() {
                span { class: "gallery-output", {tr("The task is done")} }
            }
            Button { label: tr("Start a task"), disabled: running(), onclick: start }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example toast
#[component]
fn Notifications() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Bell,
            title: tr("Notifications"),
            description: tr("They stay a few seconds, and while the pointer rests on them; their button dismisses them sooner"),
            below: rsx! {
                div { class: "gallery-row",
                    Button { label: tr("Information"), icon: IconName::Info, onclick: move |_| notify(ToastKind::Info, tr("A piece of information")) }
                    Button { label: tr("Success"), icon: IconName::CircleCheck, onclick: move |_| notify(ToastKind::Success, tr("It worked")) }
                    Button { label: tr("Warning"), icon: IconName::TriangleAlert, onclick: move |_| notify(ToastKind::Warning, tr("Something needs a look")) }
                    Button { label: tr("Error"), icon: IconName::CircleX, onclick: move |_| notify(ToastKind::Error, tr("Something went wrong")) }
                    Button {
                        label: tr("With an action"),
                        onclick: move |_| {
                            notify_with_action(ToastKind::Info, tr("The file is in the bin"), tr("Undo"), || notify(ToastKind::Success, tr("The file is back")))
                        },
                    }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example alert
#[component]
fn Alerts() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::TriangleAlert,
            title: tr("Alert"),
            description: tr("A message inside the page, which stays until the page drops it"),
            below: rsx! {
                Alert { kind: AlertKind::Info, title: tr("A new version is out"), text: tr("It brings the drop-down menu and the table."),
                    Button { label: tr("View"), onclick: move |_| {} }
                }
                Alert { kind: AlertKind::Success, title: tr("Saved"), text: tr("Every change is kept.") }
                Alert { kind: AlertKind::Warning, title: tr("Low disk space"), text: tr("Less than 1 GB is left on this drive.") }
                Alert { kind: AlertKind::Error, title: tr("The synchronisation failed"), text: tr("The server cannot be reached."),
                    Button { label: tr("Try again"), onclick: move |_| notify(ToastKind::Info, tr("Trying again")) }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example badge
#[component]
fn Badges() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::CircleCheck,
            title: tr("Badges"),
            description: tr("Neutral, accent, success, warning and danger"),
            below: rsx! {
                div { class: "gallery-row",
                    Badge { label: tr("Draft") }
                    Badge { label: "12", kind: BadgeKind::Accent }
                    Badge { label: tr("Done"), kind: BadgeKind::Success }
                    Badge { label: tr("Pending"), kind: BadgeKind::Warning }
                    Badge { label: tr("Failed"), kind: BadgeKind::Danger }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example empty-state
#[component]
fn EmptyDemo() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Inbox,
            title: tr("Empty state"),
            description: tr("What a page shows when it has nothing yet"),
            below: rsx! {
                EmptyState { icon: IconName::Inbox, title: tr("No messages yet"), text: tr("The messages you receive will show here."),
                    Button { label: tr("Write a message"), kind: ButtonKind::Accent, onclick: move |_| {} }
                }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example card
#[component]
fn CardDemo() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Layers,
            title: tr("Card"),
            description: tr("A framed group: a title, content and actions, on the theme's surface"),
            below: rsx! {
                p { style: "margin: 0", {tr("Content goes here: any of the components.")} }
            },
            Button { label: tr("Edit"), onclick: move |_| {} }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example separator
#[component]
fn SeparatorDemo() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Minus,
            title: tr("Separator"),
            description: tr("Across between groups, upright between the items of a row"),
            below: rsx! {
                div { class: "gallery-row",
                    Button { label: tr("Cut"), kind: ButtonKind::Subtle, onclick: move |_| {} }
                    Button { label: tr("Copy"), kind: ButtonKind::Subtle, onclick: move |_| {} }
                    Separator { vertical: true }
                    Button { label: tr("Paste"), kind: ButtonKind::Subtle, onclick: move |_| {} }
                }
                Separator {}
                p { class: "gallery-output", {tr("Below the line, another group.")} }
            },
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example collapsible
#[component]
fn CollapsibleDemo() -> Element {
    let mut advanced = use_signal(|| false);
    let mut details = use_signal(|| true);
    rsx! {
        SettingCard {
            icon: IconName::PanelLeft,
            title: tr("Collapsible"),
            description: tr("A click, Enter or Space opens or closes it"),
            below: rsx! {
                Collapsible { title: tr("Advanced settings"), open: advanced(), ontoggle: move |v| advanced.set(v),
                    p { style: "margin: 0", {tr("More settings, shown when asked.")} }
                }
                Collapsible { title: tr("Details"), open: details(), ontoggle: move |v| details.set(v),
                    p { style: "margin: 0", {tr("The details stay folded until opened.")} }
                }
            },
        }
    }
}
// @bodyshell-example-end
