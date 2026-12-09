//! The base controls, drawn by hand on the palette with the look's shapes (smoothed corners, a sheen on glass). Each of
//! the 24 base components of `docs/gui-components.md` has a file of its own in `src/controls/` (the gallery's
//! Components page shows each one), and a few files hold what several of them share: `common.rs` (the focus ring, the
//! knob's shadow), `keys.rs` (the keys that move a cursor among items), `tone.rs`, `popup.rs` (the drop-down list's and
//! menu's popup) and `context_menu.rs` (the menu a right click opens, whose rows the drop-down menu takes too). This
//! file declares them, re-exports what they offer (`controls::button`, `controls::dialog`, …) and keeps the state they
//! share. Each control is a plain function that returns an element; state lives with the caller (or in [`Ui`] for
//! what only matters to the interface: open popups, open expanders, toasts). Menus, lists, the dialog and islands are
//! glass (`theme::glass`): they blur what is under them. Each control has a role and a name for assistive technology
//! (gpui-ce's AccessKit tree), and the keys the base asks.
//!
//! The functions themselves, the expander and the slider's handling come from rustyfiles
//! (`rf-app/src/settings_view.rs`, MIT).
// @bodyshell:if !gallery
// (the controls this app does not use yet stay ready: the gallery's Components page shows them all)
#![allow(dead_code, unused_imports)]
// @bodyshell:end

use std::cell::Cell;
use std::collections::{HashMap, HashSet};
use std::time::Instant;

use gpui_kit::*;

mod alert;
mod badge;
mod button;
mod card;
mod checkbox;
mod collapsible;
mod common;
mod confirm_dialog;
mod context_menu;
mod dialog;
mod dropdown_menu;
mod empty_state;
mod heading;
mod island;
mod keys;
mod list;
mod popup;
mod progress_bar;
mod radio_group;
mod select;
mod separator;
mod slider;
mod spinner;
mod switch;
mod table;
mod tabs;
mod text_field;
mod textarea;
mod toast;
mod tone;
mod tooltip;

pub use alert::{alert, banner, info_bar};
pub use badge::{badge, badge_of, chip};
pub use button::{ButtonKind, bar_button, button, button_of, disabled_button, icon_button};
pub use card::{card, card_body, card_with, panel, shell};
pub use checkbox::{Check, checkbox, checkbox_of};
pub use collapsible::{expander, sub};
pub use common::{MenuRun, focus_ring};
pub use confirm_dialog::confirm_dialog;
pub use context_menu::{ContextMenu, ContextMenuExt, MenuItem, close_context_menu, context_menu_layer, edit_menu, open_context_menu};
pub use dialog::{dialog, dialog_button, dialog_with};
pub use dropdown_menu::{Choice, dropdown_menu, menu_button};
pub use empty_state::empty_state;
pub use heading::{page_header, section};
pub use island::island;
pub use list::{ListRow, Selection, list};
pub use progress_bar::progress_bar;
pub use radio_group::radio_group;
pub use select::dropdown;
pub use separator::{separator, separator_vertical};
pub use slider::slider;
pub use spinner::spinner;
pub use switch::{switch, switch_labeled};
pub use table::{Column, Sort, table};
pub use tabs::{tabs, tabs_icons};
pub use text_field::{Note, field, text_field, text_input};
pub use textarea::textarea;
pub use toast::{toast, toast_layer};
pub use tone::Tone;
pub use tooltip::tooltip_button;

// ---------------------------------------------------------------- interface state

/// What the interface itself remembers between two draws.
#[derive(Default)]
pub struct Ui {
    /// The expanders that are open, by key.
    pub open: HashSet<&'static str>,
    /// The dropdown or menu that is open, by its id, and the row the keyboard is on in it.
    pub popup: Option<SharedString>,
    pub popup_at: usize,
    /// The menu a right click opened, where it was opened (see [`open_context_menu`]).
    pub context: Option<ContextMenu>,
    /// The focus of each control that keeps one, by its id (a focus handle must outlive the draw that made it).
    focus: HashMap<&'static str, FocusHandle>,
    /// The scroll of each list and table, by its id (the keyboard's row is kept in sight).
    scrolls: HashMap<&'static str, ScrollHandle>,
    /// What was typed to find an item by its first letters, and when (it starts again after a pause).
    typed: String,
    typed_at: Option<Instant>,
    /// The toasts on screen, the last one's number, and whether their clock runs (see `toast`).
    toasts: Vec<toast::Toast>,
    next_toast: u64,
    toast_clock: bool,
    /// The buttons of the dialog on screen, the safe answer first (the Tab key stays among them), whether a dialog was
    /// on screen at the last frame, and the control that had the focus before it opened.
    dialog_stops: Vec<FocusHandle>,
    dialog_shown: bool,
    dialog_back: Option<FocusHandle>,
    /// The tooltip Escape hid, until its control loses the focus.
    tip_hidden: Option<&'static str>,
    /// Whether the dialog's hold on the Tab key is installed (see `begin_frame`).
    tab_held: bool,
}

thread_local! {
    /// Whether a dialog was drawn in the frame being built (the dialog functions take no `App`).
    static DIALOG_DRAWN: Cell<bool> = const { Cell::new(false) };
    /// Whether things may move in the frame being built (the Animations setting, read at its start).
    static ANIMATE: Cell<bool> = const { Cell::new(true) };
}

/// Whether the spinner turns and the progress bar runs, or only breathe (the system asks for less motion).
fn animate() -> bool {
    ANIMATE.get()
}

impl Global for Ui {}

pub fn ui(cx: &mut App) -> &mut Ui {
    cx.default_global::<Ui>()
}

fn focus_of(id: &'static str, cx: &mut App) -> FocusHandle {
    if let Some(f) = ui(cx).focus.get(id) {
        return f.clone();
    }
    let f = cx.focus_handle();
    ui(cx).focus.insert(id, f.clone());
    f
}

fn scroll_of(id: &'static str, cx: &mut App) -> ScrollHandle {
    ui(cx).scrolls.entry(id).or_insert_with(ScrollHandle::new).clone()
}

// ---------------------------------------------------------------- frame

/// Call at the start of the window's draw: the Animations setting is read, the dialog's buttons are counted again.
pub fn begin_frame(cx: &mut App) {
    ANIMATE.set(crate::settings::get(cx).animations());
    if !ui(cx).tab_held {
        ui(cx).tab_held = true;
        // While a dialog is open, Tab and Shift+Tab go round its buttons. (GPUI Kit binds Tab to an action of its root,
        // which runs before any element's keys: the keystroke is taken before that.)
        cx.intercept_keystrokes(|ev, window, cx| {
            let k = &ev.keystroke;
            if k.key != "tab" || k.modifiers.control || k.modifiers.alt || k.modifiers.platform {
                return;
            }
            let u = ui(cx);
            if !u.dialog_shown || u.dialog_stops.is_empty() {
                return;
            }
            let stops = u.dialog_stops.clone();
            let next = match (stops.iter().position(|f| f.is_focused(window)), k.modifiers.shift) {
                (Some(i), false) => (i + 1) % stops.len(),
                (Some(i), true) => (i + stops.len() - 1) % stops.len(),
                (None, _) => 0,
            };
            window.focus(&stops[next], cx);
            cx.stop_propagation();
        })
        .detach();
    }
    ui(cx).dialog_stops.clear();
    DIALOG_DRAWN.set(false);
}

/// Call once the window's root is built: a dialog that has just opened puts the focus on its first button (the safe
/// answer), and one that has just closed gives the focus back to what had it before.
pub fn end_frame(window: &mut Window, cx: &mut App) {
    let drawn = DIALOG_DRAWN.get();
    let focused = window.focused(cx);
    let u = ui(cx);
    if drawn && !u.dialog_shown {
        u.dialog_shown = true;
        u.dialog_back = focused;
        if let Some(first) = u.dialog_stops.first().cloned() {
            window.focus(&first, cx);
        }
    } else if !drawn && u.dialog_shown {
        u.dialog_shown = false;
        if let Some(back) = u.dialog_back.take() {
            window.focus(&back, cx);
        }
    }
}
