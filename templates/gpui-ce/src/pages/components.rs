//! A gallery of the base controls (`src/controls.rs` and `src/controls/`), each one live, with the states the base asks
//! for (`docs/gui-components.md`). Each component's block is marked `@bodyshell-example <name>`; its state is
//! `Shell::demo`, and the three dialogs at the end of this file are drawn by the window's root (`Shell::render`).

use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::*;

use crate::app::{Shell, act};
use crate::controls::{self, ButtonKind, Check, Choice, Column, DialogOption, ListRow, MenuItem, MenuRun, Note, Selection, Sort, Tone, TreeRow};
use crate::i18n::{tr, tr_key, tr_with};
use crate::theme::Palette;

const RADIO_LABELS: [&str; 3] = [tr_key("Compact"), tr_key("Normal"), tr_key("Airy")];
const DROPDOWN_LABELS: [&str; 4] = [tr_key("Draft"), tr_key("In review"), tr_key("Published"), tr_key("Archived")];
const MENU_LABELS: [&str; 3] = [tr_key("Duplicate"), tr_key("Rename"), tr_key("Export")];
const TAB_LABELS: [&str; 3] = [tr_key("Overview"), tr_key("Activity"), tr_key("Settings")];
const TAB_TEXTS: [&str; 3] = [
    tr_key("The overview: what the project is, at a glance."),
    tr_key("The activity: what changed, newest first."),
    tr_key("The settings: what the project lets you change."),
];
/// The files the list and the table show: name, icon, kind, size in KB.
const FILES: [(&str, L, &str, u32); 6] = [
    (tr_key("Report"), L::FileText, tr_key("Document"), 248),
    (tr_key("Holiday photo"), L::Image, tr_key("Image"), 3120),
    (tr_key("Budget"), L::Table, tr_key("Spreadsheet"), 96),
    (tr_key("Projects"), L::Folder, tr_key("Folder"), 15400),
    (tr_key("Interview"), L::Music, tr_key("Audio"), 8210),
    (tr_key("Notes"), L::FileText, tr_key("Document"), 12),
];
/// The files the tree shows, by folder.
const TREE_FILES: [&str; 7] = ["README.md", "locales/fr.toml", "src/app.rs", "src/controls/keys.rs", "src/controls/tree.rs", "src/main.rs", "src/pages/home.rs"];
/// What becomes of a file whose name is taken, and what each choice does.
const REPLACED: [(&str, &str); 3] = [
    (tr_key("Keep both"), tr_key("The new file gets a number at the end of its name.")),
    (tr_key("Replace"), tr_key("The new file takes the place of the old one, which is lost.")),
    (tr_key("Skip"), tr_key("The old file stays as it is, and the new one is not copied.")),
];
const NOTES_MAX: usize = 200;
const PASSWORD_MIN: usize = 8;

/// A button's handler that counts the press and says which button it was.
fn press(cx: &Context<Shell>, name: &'static str) -> impl Fn(&mut Window, &mut App) + 'static {
    act(cx, move |this, _| {
        this.demo.clicks += 1;
        this.demo.last_action = tr_with("{name} (click {count})", &[("name", &tr(name)), ("count", &this.demo.clicks)]).into();
    })
}

/// A picker's handler that changes the demo by the value picked.
fn pick<T: 'static>(cx: &Context<Shell>, change: impl Fn(&mut Shell, T) + 'static) -> impl Fn(T, &mut Window, &mut App) + 'static {
    let shell = cx.entity().downgrade();
    move |value: T, _: &mut Window, cx: &mut App| {
        let _ = shell.update(cx, |this, cx| {
            change(this, value);
            cx.notify();
        });
    }
}

/// A button that shows a toast of a tone. The one of an error stays, and says more than its two lines hold.
fn toast_button(id: &'static str, p: &Palette, tone: Tone, label: &'static str, title: &'static str, undo: Option<MenuRun>) -> AnyElement {
    controls::button(id, p, tr(label), move |window, cx| {
        let action = undo.clone().map(|run| (SharedString::from(tr("Undo")), run));
        let text = match tone {
            Tone::Danger => format!(
                "{}\nPUT https://files.example/upload/holiday-photos.zip\n413 Payload Too Large: 48 MB sent, 25 MB allowed",
                tr("An error stays until you close it. Click a text too long for two lines: it opens whole, with a button that copies it.")
            ),
            _ => tr("It goes away by itself, or stays while the pointer rests on it.").into(),
        };
        controls::toast(tone, tr(title), Some(text.into()), action, window, cx);
    })
}

pub fn render(shell: &mut Shell, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let demo = &shell.demo;
    let (switch_on, checked, parts, radio, choice, level) = (demo.switch_on, demo.checked, demo.parts, demo.radio, demo.choice, demo.level);
    let (tab, list, sort, row, working, wrap) = (demo.tab, demo.list.clone(), demo.sort, demo.row, demo.working, demo.wrap);
    let (closed, file, replaced) = (demo.closed.clone(), demo.file.clone(), demo.replaced);
    let last_action = demo.last_action.clone();
    let typed = shell.name_input.read(cx).value().to_string();
    let password_len = shell.password_input.read(cx).value().chars().count();
    let notes_len = shell.notes_input.read(cx).value().chars().count();

    // @bodyshell-example button
    let buttons = controls::panel(p)
        .child(
            h_flex()
                .flex_wrap()
                .gap_2()
                .items_center()
                .child(controls::button_of("demo-primary", p, ButtonKind::Primary, Some(L::Save), tr("Save"), press(cx, tr_key("Save"))))
                .child(controls::button("demo-standard", p, tr("Standard"), press(cx, tr_key("Standard"))))
                .child(controls::button_of("demo-accent", p, ButtonKind::Accent, None, tr("Accent"), press(cx, tr_key("Accent"))))
                .child(controls::button_of("demo-subtle", p, ButtonKind::Subtle, None, tr("Subtle"), press(cx, tr_key("Subtle"))))
                .child(controls::button_of("demo-danger", p, ButtonKind::Danger, Some(L::TriangleAlert), tr("Delete"), press(cx, tr_key("Delete"))))
                .child(controls::disabled_button(p, tr("Unavailable")))
                .child(controls::icon_button("demo-icon", p, L::Bell, tr("An icon button, named by its tooltip"), press(cx, tr_key("Icon button")))),
        )
        .child(div().text_xs().text_color(p.text_secondary).child(tr_with("Last action: {action}", &[("action", &last_action)])));
    // @bodyshell-example-end

    // @bodyshell-example explained-button
    let create = if typed.trim().is_empty() {
        controls::explained_button("demo-create", p, tr("Create the account"), tr("Type a first name in the field below: the button can then be pressed."))
    } else {
        controls::button("demo-create", p, tr("Create the account"), press(cx, tr_key("Create the account")))
    };
    let explained = controls::card(p, L::Ban, tr("Disabled button with its reason"), Some(tr("Point at it, or reach it with Tab, to read what is missing")), create);
    // @bodyshell-example-end

    // @bodyshell-example text-field
    let name_error = typed.chars().any(|c| c.is_ascii_digit());
    let name_note = if name_error {
        Note::Error(tr("A first name has no digits").into())
    } else if typed.trim().is_empty() {
        Note::Hint(tr("Type a first name to see the text follow what you type").into())
    } else {
        Note::Hint(tr_with("Hello, {name}!", &[("name", &typed.trim())]).into())
    };
    let name_focus = shell.name_input.read(cx).focus_handle(cx);
    let name_field = controls::field("demo-name-label", p, tr("First name"), name_focus, controls::text_input(p, &shell.name_input, tr("First name"), name_error, false), Some(name_note));
    let locked_focus = shell.locked_input.read(cx).focus_handle(cx);
    let locked_field = controls::field(
        "demo-locked-label",
        p,
        tr("Organisation"),
        locked_focus,
        controls::text_input(p, &shell.locked_input, tr("Organisation"), false, true),
        Some(Note::Hint(tr("A disabled field: it cannot be changed here").into())),
    );
    let text_fields = controls::panel(p).child(h_flex().flex_wrap().gap_4().items_start().child(div().w(px(260.)).child(name_field)).child(div().w(px(260.)).child(locked_field)));
    // @bodyshell-example-end

    // @bodyshell-example password-field
    let password_short = (1..PASSWORD_MIN).contains(&password_len);
    let password_note = if password_short {
        Note::Error(tr_with("Too short: {count} of {min} characters", &[("count", &password_len), ("min", &PASSWORD_MIN)]).into())
    } else {
        Note::Hint(tr("The eye at its end shows what is typed").into())
    };
    let password_focus = shell.password_input.read(cx).focus_handle(cx);
    let password_control = controls::password_field(p, &shell.password_input, tr("Password"), password_short, false);
    let password_field = controls::field("demo-password-label", p, tr("Password"), password_focus, password_control, Some(password_note));
    let password = controls::panel(p).child(div().w(px(260.)).child(password_field));
    // @bodyshell-example-end

    // @bodyshell-example textarea
    let notes_note = if notes_len > NOTES_MAX {
        Note::Error(tr_with("{count} characters: keep it under {max}", &[("count", &notes_len), ("max", &NOTES_MAX)]).into())
    } else {
        Note::Hint(tr_with("{count} / {max} characters. It grows up to six lines, then scrolls.", &[("count", &notes_len), ("max", &NOTES_MAX)]).into())
    };
    let notes_focus = shell.notes_input.read(cx).focus_handle(cx);
    let notes = controls::field("demo-notes-label", p, tr("About you"), notes_focus, controls::textarea(p, &shell.notes_input, tr("About you"), notes_len > NOTES_MAX, false), Some(notes_note));
    let textarea = controls::panel(p).child(div().max_w(px(540.)).child(notes));
    // @bodyshell-example-end

    // @bodyshell-example checkbox
    let all = match parts {
        [true, true] => Check::On,
        [false, false] => Check::Off,
        _ => Check::Mixed,
    };
    let checkboxes = controls::panel(p)
        .child(controls::checkbox_of("demo-check-all", p, all, tr("Notify me"), act(cx, move |this, _| this.demo.parts = if all == Check::On { [false, false] } else { [true, true] })))
        .child(
            v_flex()
                .pl_6()
                .gap_2()
                .child(controls::checkbox("demo-check-mail", p, parts[0], tr("By e-mail"), act(cx, |this, _| this.demo.parts[0] = !this.demo.parts[0])))
                .child(controls::checkbox("demo-check-desktop", p, parts[1], tr("On the desktop"), act(cx, |this, _| this.demo.parts[1] = !this.demo.parts[1]))),
        )
        .child(controls::checkbox("demo-check", p, checked, tr("Remind me"), act(cx, |this, _| this.demo.checked = !this.demo.checked)));
    // @bodyshell-example-end

    // @bodyshell-example switch
    let switch = controls::card(
        p,
        L::Zap,
        tr("Switch"),
        Some(tr("A setting applied at once; its label flips it too")),
        controls::switch_labeled("demo-switch", p, switch_on, if switch_on { tr("On") } else { tr("Off") }, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on)),
    );
    // @bodyshell-example-end

    // @bodyshell-example radio-group
    let radios = controls::card(
        p,
        L::MousePointerClick,
        tr("Radio buttons"),
        Some(tr("One choice among a few: one Tab stop, the arrows choose")),
        controls::radio_group("demo-radio", p, &RADIO_LABELS.map(tr), radio, pick(cx, |this, i: usize| this.demo.radio = i)),
    );
    // @bodyshell-example-end

    // @bodyshell-example radio-details
    let choices = REPLACED.map(|(label, detail)| (tr(label), tr(detail)));
    let details = controls::panel(p)
        .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(tr("When the name of a file is taken")))
        .child(controls::radio_details("demo-replaced", p, tr("When the name of a file is taken"), &choices, replaced, pick(cx, |this, i: usize| this.demo.replaced = i)));
    // @bodyshell-example-end

    // @bodyshell-example select
    let dropdown = controls::dropdown("demo-dropdown", p, choice, DROPDOWN_LABELS.iter().map(|l| SharedString::from(tr(l))).collect(), pick(cx, |this, i: usize| this.demo.choice = i), cx);
    let select = controls::card(p, L::Menu, tr("Drop-down list"), Some(tr("Enter, Space or Alt+Down opens it; the arrows and the first letters move in it")), dropdown);
    // @bodyshell-example-end

    // @bodyshell-example slider
    let level_to = {
        let shell = cx.entity().downgrade();
        move |value: u8, cx: &mut App| {
            let _ = shell.update(cx, |this, cx| {
                this.demo.level = value;
                cx.notify();
            });
        }
    };
    let slider = controls::slider("demo-slider", p, level, 100, level_to, cx);
    let slider = controls::card(p, L::Contrast, tr("Slider"), Some(&tr_with("Value: {level}%. The arrows, Page Up and Page Down, Home and End move it.", &[("level", &level)])), slider);
    // @bodyshell-example-end

    // @bodyshell-example tabs
    let tabs = controls::panel(p)
        .child(h_flex().child(controls::tabs("demo-tabs", p, &TAB_LABELS.map(tr), tab, pick(cx, |this, i: usize| this.demo.tab = i))))
        .child(div().text_sm().text_color(p.text_secondary).child(tr(TAB_TEXTS[tab.min(2)])));
    // @bodyshell-example-end

    // @bodyshell-example list
    let rows: Vec<ListRow> = FILES.iter().map(|(name, icon, _, size)| ListRow::new(tr(name)).icon(*icon).detail(tr_with("{size} KB", &[("size", size)]))).collect();
    let opened = pick(cx, |this, i: usize| this.demo.last_action = tr_with("Opened: {item}", &[("item", &tr(FILES[i.min(5)].0))]).into());
    let list = controls::list("demo-list", p, &rows, &list, true, pick(cx, |this, s: Selection| this.demo.list = s), opened, window, cx);
    let list = controls::panel(p)
        .child(list)
        .child(div().text_xs().text_color(p.text_secondary).child(tr("Ctrl or Shift and a click select several; Enter or a double click opens one.")));
    // @bodyshell-example-end

    // @bodyshell-example table
    let columns = [Column::new(tr("Name")), Column::new(tr("Kind")).width(140.), Column::new(tr("Size (KB)")).width(110.).numeric()];
    let cells: Vec<Vec<SharedString>> = FILES.iter().map(|(name, _, kind, size)| vec![tr(name).into(), tr(kind).into(), size.to_string().into()]).collect();
    let table = controls::table("demo-table", p, &columns, &cells, sort, row, pick(cx, |this, s: Sort| this.demo.sort = Some(s)), pick(cx, |this, r: usize| this.demo.row = Some(r)), window, cx);
    // @bodyshell-example-end

    // @bodyshell-example tree
    let rename: MenuRun = Rc::new(press(cx, tr_key("Rename")));
    let rows = controls::by_folder(&TREE_FILES, &closed).into_iter().map(|row| {
        let icon = Icon::new(if row.file.is_some() { L::FileText } else { L::Folder }).size(px(14.)).text_color(p.text_secondary);
        let face = h_flex().gap_2().items_center().child(icon).child(div().flex_1().min_w_0().text_sm().child(controls::clipped_inside("name", p, row.name.clone())));
        let (path, folder, rename) = (row.path.clone(), row.path.clone(), rename.clone());
        let menu = move |_: &mut Window, _: &mut App| {
            let rename = rename.clone();
            vec![MenuItem::new(tr("Rename"), move |window, cx| rename(window, cx)).icon(L::Pencil)]
        };
        let (open, chosen, fold) = (!closed.contains(&row.path), file.as_ref() == Some(&row.path), move |this: &mut Shell, _: &mut Context<Shell>| this.demo.fold(&folder));
        let twig = if row.file.is_some() {
            let twig = TreeRow::new(row.path, row.name, face, act(cx, move |this, _| this.demo.file = Some(path.clone()))).chosen(chosen);
            // (the one chosen has a button of its own under it, which Tab reaches after the tree)
            let under = || h_flex().justify_end().px_2().child(controls::button("tree-rename", p, tr("Rename"), press(cx, tr_key("Rename"))));
            if chosen { twig.under(under()) } else { twig }
        } else {
            TreeRow::new(row.path, row.name, face, act(cx, fold.clone())).opens(open, act(cx, fold))
        };
        twig.depth(row.depth).menu(menu)
    });
    let rows = rows.collect();
    let tree = controls::panel(p)
        .child(controls::tree("demo-tree", p, tr("Files"), rows))
        .child(div().text_xs().text_color(p.text_secondary).child(tr("Up and Down move, Right and Left open and close, the Menu key opens the menu of a row.")));
    // @bodyshell-example-end

    // @bodyshell-example dropdown-menu
    let toggle_wrap: MenuRun = Rc::new(act(cx, |this, _| this.demo.wrap = !this.demo.wrap));
    let menu_item = |label: &'static str| -> MenuRun { Rc::new(act(cx, move |this, _| this.demo.last_action = tr_with("Menu: {item}", &[("item", &tr(label))]).into())) };
    let (duplicate, rename, delete) = (menu_item(tr_key("Duplicate")), menu_item(tr_key("Rename")), menu_item(tr_key("Delete")));
    let actions = controls::dropdown_menu(
        "demo-actions",
        p,
        tr("Actions"),
        vec![
            MenuItem::new(tr("Duplicate"), move |w, cx| duplicate(w, cx)).icon(L::Copy).keys("Ctrl+D"),
            MenuItem::new(tr("Rename"), move |w, cx| rename(w, cx)).icon(L::Pencil).keys("F2"),
            MenuItem::separator(),
            MenuItem::new(tr("Wrap lines"), move |w, cx| toggle_wrap(w, cx)).checked(wrap),
            MenuItem::new(tr("Export"), |_, _| {}).icon(L::Download).disabled(true),
            MenuItem::separator(),
            MenuItem::new(tr("Delete"), move |w, cx| delete(w, cx)).icon(L::Trash).danger(),
        ],
        cx,
    );
    let more = controls::menu_button(
        "demo-menu",
        p,
        tr("More actions"),
        vec![Choice::new(tr(MENU_LABELS[0])).icon(L::Copy), Choice::new(tr(MENU_LABELS[1])).icon(L::Pencil), Choice::new(tr(MENU_LABELS[2])).icon(L::Download)],
        pick(cx, |this, i: usize| this.demo.last_action = tr_with("Menu: {item}", &[("item", &tr(MENU_LABELS[i.min(2)]))]).into()),
        cx,
    );
    let menus = controls::panel(p).child(h_flex().flex_wrap().gap_2().child(actions).child(more));
    // @bodyshell-example-end

    // @bodyshell-example tooltip
    let tip = controls::tooltip_button("demo-tip", p, L::Info, tr("A tooltip: on hover, and on keyboard focus"), press(cx, tr_key("Tooltip")), window, cx);
    let tooltip = controls::card(p, L::MessageSquare, tr("Tooltip"), Some(tr("Point at the button, or reach it with Tab; Escape hides the tooltip")), tip);
    // @bodyshell-example-end

    // @bodyshell-example progress-bar
    let progress = controls::panel(p)
        .child(div().text_xs().text_color(p.text_secondary).child(tr_with("{level}% (it follows the slider)", &[("level", &level)])))
        .child(controls::progress_bar("demo-progress", p, Some(f32::from(level) / 100.), tr("Progress")))
        .child(div().text_xs().text_color(p.text_secondary).child(if working { tr("The total is not known yet") } else { tr("Stopped") }))
        .children(working.then(|| controls::progress_bar("demo-progress-unknown", p, None, tr("Progress"))));
    // @bodyshell-example-end

    // @bodyshell-example spinner
    let spinner = controls::panel(p)
        .child(
            h_flex()
                .gap_3()
                .items_center()
                .children(working.then(|| controls::spinner("demo-spinner", p, 16., tr("Loading"))))
                .child(div().flex_1().text_sm().child(if working { tr("Loading") } else { tr("Done") }))
                .child(controls::run_button(
                    "demo-work",
                    p,
                    ButtonKind::Standard,
                    L::Play,
                    tr("Start"),
                    working,
                    act(cx, |this, _| this.demo.working = true),
                    act(cx, |this, _| this.demo.working = false),
                )),
        )
        .children(working.then(|| {
            h_flex()
                .gap_3()
                .items_center()
                .child(controls::slow_spinner("demo-slow-spinner", p, 16., tr("Loading")))
                .child(div().text_xs().text_color(p.text_secondary).child(tr("For minutes: it turns in steps, which draws less")))
        }));
    // @bodyshell-example-end

    // @bodyshell-example toast
    let undo: MenuRun = Rc::new(act(cx, |this, _| this.demo.last_action = tr("Undone").into()));
    let toasts = controls::panel(p).child(
        h_flex()
            .flex_wrap()
            .gap_2()
            .child(toast_button("demo-toast-info", p, Tone::Info, tr_key("Information"), tr_key("A new version is ready"), None))
            .child(toast_button("demo-toast-success", p, Tone::Success, tr_key("Success"), tr_key("The file was saved"), Some(undo)))
            .child(toast_button("demo-toast-warning", p, Tone::Warning, tr_key("Warning"), tr_key("The disk is almost full"), None))
            .child(toast_button("demo-toast-error", p, Tone::Danger, tr_key("Error"), tr_key("The upload failed"), None)),
    );
    // @bodyshell-example-end

    // @bodyshell-example alert
    let alerts = v_flex()
        .gap_2()
        .child(controls::alert(p, Tone::Info, tr("Information"), tr("A useful note, on a strip tinted with its tone."), None))
        .child(controls::alert(p, Tone::Success, tr("Success"), tr("The settings were saved."), None))
        .child(controls::alert(
            p,
            Tone::Warning,
            tr("Warning"),
            tr("The licence ends in three days."),
            Some(controls::button_of("demo-alert-renew", p, ButtonKind::Subtle, None, tr("Renew"), press(cx, tr_key("Renew")))),
        ))
        .child(controls::alert(p, Tone::Danger, tr("Error"), tr("The server cannot be reached."), None));
    // @bodyshell-example-end

    // @bodyshell-example badge
    let badges = controls::panel(p).child(
        h_flex()
            .flex_wrap()
            .gap_2()
            .items_center()
            .child(controls::badge_of(p, Tone::Neutral, tr("Draft")))
            .child(controls::badge_of(p, Tone::Accent, tr("New")))
            .child(controls::badge_of(p, Tone::Success, tr("Paid")))
            .child(controls::badge_of(p, Tone::Warning, tr("Pending")))
            .child(controls::badge_of(p, Tone::Danger, tr("Overdue")))
            .child(controls::badge(p, "3"))
            .child(controls::chip(p, "Rust")),
    );
    // @bodyshell-example-end

    // @bodyshell-example empty-state
    let empty = controls::panel(p).child(controls::empty_state(
        p,
        L::Inbox,
        tr("No messages yet"),
        tr("The messages you receive will show here."),
        Some(controls::button_of("demo-empty-write", p, ButtonKind::Primary, Some(L::Pencil), tr("Write one"), press(cx, tr_key("Write one")))),
    ));
    // @bodyshell-example-end

    // @bodyshell-example card
    let cards = v_flex()
        .gap_2()
        .child(controls::card_with(
            p,
            tr("Weekly report"),
            div().text_sm().text_color(p.text_secondary).child(tr("Twelve tasks done, three in review, one late.")).into_any_element(),
            vec![
                controls::button_of("demo-card-later", p, ButtonKind::Subtle, None, tr("Later"), press(cx, tr_key("Later"))),
                controls::button_of("demo-card-open", p, ButtonKind::Primary, None, tr("Open"), press(cx, tr_key("Open"))),
            ],
        ))
        .child(controls::card(p, L::Bell, tr("Setting card"), Some(tr("An icon, a title, a line under it and a control")), controls::switch("demo-card-switch", p, switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))));
    // @bodyshell-example-end

    // @bodyshell-example separator
    let separators = controls::panel(p)
        .child(div().text_sm().child(tr("Above the line")))
        .child(controls::separator(p))
        .child(
            h_flex()
                .gap_3()
                .items_center()
                .text_sm()
                .child(tr("Left"))
                .child(controls::separator_vertical(p))
                .child(tr("Middle"))
                .child(controls::separator_vertical(p))
                .child(tr("Right")),
        );
    // @bodyshell-example-end

    // @bodyshell-example collapsible
    let group = controls::expander(
        "demo-group",
        p,
        L::Blocks,
        tr("Expandable card"),
        Some(tr("A main setting and its secondary settings")),
        Some(controls::switch("demo-group-switch", p, switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))),
        |_| {
            vec![
                controls::sub(p, tr("First secondary setting"), Some(tr("A row with no icon, aligned under the title")), controls::chip(p, if switch_on { tr("On") } else { tr("Off") })),
                controls::sub(p, tr("Second secondary setting"), None, controls::badge(p, tr("Beta"))),
            ]
        },
        cx,
    );
    // @bodyshell-example-end

    // @bodyshell-example clipped-text
    let name = |id: &'static str, name: &'static str| {
        h_flex()
            .gap_2()
            .items_center()
            .child(Icon::new(L::FileText).size(px(14.)).flex_shrink_0().text_color(p.text_secondary))
            .child(div().flex_1().min_w_0().text_sm().child(controls::clipped(id, p, tr(name))))
    };
    let clipped = controls::panel(p)
        .child(
            v_flex()
                .w(px(320.))
                .max_w_full()
                .gap_2()
                .child(name("demo-clipped", tr_key("Minutes of the March meeting, with the budget, the people who came and the questions left for April.pdf")))
                .child(name("demo-whole", tr_key("Budget.xlsx"))),
        )
        .child(div().text_xs().text_color(p.text_secondary).child(tr("Point at the name that is cut, or reach it with Tab, to read it whole. The one that fits is plain text.")));
    // @bodyshell-example-end

    let dialogs = controls::panel(p).child(
        h_flex()
            .flex_wrap()
            .gap_2()
            .child(controls::button_of("demo-notice", p, ButtonKind::Standard, Some(L::AppWindow), tr("Open a dialog"), act(cx, |this, _| this.demo.notice_open = true)))
            .child(controls::button_of("demo-dialog", p, ButtonKind::Standard, Some(L::RotateCcw), tr("Reset the demo"), act(cx, |this, _| this.dialog_open = true)))
            .child(controls::button_of(
                "demo-delete",
                p,
                ButtonKind::Standard,
                Some(L::Trash),
                tr("Delete a photo"),
                act(cx, |this, _| (this.demo.deleting, this.demo.with_copies) = (true, false)),
            )),
    );

    vec![
        controls::page_header(p, tr("Components"), tr("The 24 base controls and six more, drawn on the palette with the look's shapes: smoothed corners, a sheen on the glass. Each one is a function of src/controls.rs or src/controls/.")),
        controls::section(p, tr("Acting and typing")),
        buttons.into_any_element(),
        explained,
        text_fields.into_any_element(),
        password.into_any_element(),
        textarea.into_any_element(),
        controls::section(p, tr("Choosing")),
        checkboxes.into_any_element(),
        switch,
        radios,
        details.into_any_element(),
        select,
        slider,
        tabs.into_any_element(),
        list.into_any_element(),
        table,
        tree.into_any_element(),
        controls::section(p, tr("On top of the page")),
        dialogs.into_any_element(),
        menus.into_any_element(),
        tooltip,
        controls::section(p, tr("Telling what happens")),
        progress.into_any_element(),
        spinner.into_any_element(),
        toasts.into_any_element(),
        alerts.into_any_element(),
        badges.into_any_element(),
        empty.into_any_element(),
        controls::section(p, tr("Arranging")),
        cards.into_any_element(),
        separators.into_any_element(),
        group,
        clipped.into_any_element(),
        v_flex().h(px(4.)).into_any_element(),
    ]
}

/// The confirm dialog of the Components (and Frosted glass) page: reset the demo?
pub fn confirm_dialog(p: &Palette, cx: &mut Context<Shell>) -> AnyElement {
    let close = act(cx, |this, _| this.dialog_open = false);
    let confirm = act(cx, |this, _| {
        this.dialog_open = false;
        this.demo = crate::app::Demo::default();
    });
    // @bodyshell-example confirm-dialog
    controls::confirm_dialog(
        p,
        tr("Reset the demo?"),
        tr("The controls of this page go back to how they started. Your appearance settings do not change."),
        tr("Cancel"),
        tr("Reset"),
        ButtonKind::Danger,
        close,
        confirm,
        cx,
    )
    // @bodyshell-example-end
}

/// The dialog with an option of the Components page: delete a photo, and its copies with it (`with_copies`)?
pub fn delete_dialog(p: &Palette, with_copies: bool, cx: &mut Context<Shell>) -> AnyElement {
    let close = act(cx, |this, _| this.demo.deleting = false);
    let delete = act(cx, |this, _| {
        this.demo.deleting = false;
        this.demo.last_action = if this.demo.with_copies { tr("Photo deleted, with its copies") } else { tr("Photo deleted; its copies stay") }.into();
    });
    // @bodyshell-example confirm-option
    let copies = DialogOption::new(tr("Delete its copies too"), with_copies, act(cx, |this, _| this.demo.with_copies = !this.demo.with_copies))
        .note(tr("Three copies are in the backup folder. Left unticked, they stay there."));
    controls::confirm_option(
        p,
        tr("Delete the holiday photo?"),
        tr("A photo that is deleted cannot be brought back."),
        copies,
        tr("Cancel"),
        tr("Delete"),
        ButtonKind::Danger,
        close,
        delete,
        cx,
    )
    // @bodyshell-example-end
}

/// The plain dialog of the Components page: a title, a text and one button.
pub fn notice_dialog(p: &Palette, cx: &mut Context<Shell>) -> AnyElement {
    // @bodyshell-example dialog
    let ok = controls::dialog_button("notice-ok", p, ButtonKind::Primary, tr("Got it"), act(cx, |this, _| this.demo.notice_open = false), cx);
    controls::dialog(
        p,
        tr("What a dialog does"),
        tr("It keeps the focus inside while it is open, closes with Escape, and gives the focus back to the button that opened it."),
        vec![ok],
        act(cx, |this, _| this.demo.notice_open = false),
    )
    // @bodyshell-example-end
}
