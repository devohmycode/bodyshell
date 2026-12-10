//! The base controls, drawn by hand on the palette in the Windows 11 Settings manner. Each of the 24 base components of
//! `docs/gui-components.md` has a file of its own in `src/controls/` (the gallery's Components page shows each one),
//! and a few files hold what several of them share: `common.rs` (the focus ring, the place of a setting's control),
//! `keys.rs` (the keys that move a choice among items), `tone.rs` (the tones of a badge, the kinds of a message),
//! `heading.rs` (a page's titles) and `popup.rs` (the list the drop-down list and the drop-down menu open). This file
//! declares them, re-exports what they offer (`controls::button`, `controls::dialog`, …) and keeps the state they share.
//! Each control is a plain function that returns an element; state lives with the caller (or in [`Ui`] for what only
//! matters to the interface: open popups, open expanders, the focus of the tooltips and of the dialog).
//!
//! Where gpui-component has the control, it is taken from there and dressed in the palette (`theme::dress_components`):
//! the text fields, the multi-line text, the table, the spinner, the tooltip, the empty state and the separator. The
//! dialog keeps the focus with gpui-base's focus trap.
//!
//! Each component's two lines below (its `mod` and its `pub use`) sit in a block of its own, so that the component
//! can be installed alone (`create-bodyshell add`); `popup.rs` comes with the components that use it. `common.rs`,
//! `keys.rs`, `tone.rs` and `heading.rs` belong to the base, with this file's state.
//!
//! The switch, buttons, cards, expander and slider come from rustyfiles (`rf-app/src/settings_view.rs`, MIT).
// @bodyshell:if !gallery
// (the controls this app does not use yet stay ready: the gallery's Components page shows them all)
#![allow(dead_code, unused_imports)]
// @bodyshell:end

use std::collections::{HashMap, HashSet};

use gpui_kit::*;

// @bodyshell:if component:alert
mod alert;
pub use alert::{alert, info_bar};
// @bodyshell:end
// @bodyshell:if component:badge
mod badge;
pub use badge::{badge, badge_of, chip};
// @bodyshell:end
// @bodyshell:if component:button
mod button;
pub use button::{ButtonKind, button, button_of, disabled_button, icon_button};
// @bodyshell:end
// @bodyshell:if component:card
mod card;
pub use card::{card, panel, shell};
// @bodyshell:end
// @bodyshell:if component:checkbox
mod checkbox;
pub use checkbox::{Check, checkbox, checkbox_of};
// @bodyshell:end
// @bodyshell:if component:collapsible
mod collapsible;
pub use collapsible::{expander, sub};
// @bodyshell:end
mod common;
pub use common::focus_ring;
// @bodyshell:if component:confirm-dialog
mod confirm_dialog;
pub use confirm_dialog::confirm_dialog;
// @bodyshell:end
// @bodyshell:if component:dialog
mod dialog;
pub use dialog::dialog;
// @bodyshell:end
// @bodyshell:if component:dropdown-menu
mod dropdown_menu;
pub use dropdown_menu::menu_button;
// @bodyshell:end
// @bodyshell:if component:empty-state
mod empty_state;
pub use empty_state::empty_state;
// @bodyshell:end
mod heading;
pub use heading::{page_header, section};
mod keys;
// @bodyshell:if component:list
mod list;
pub use list::{ListSelection, list};
// @bodyshell:end
// @bodyshell:if component:dropdown-menu || component:select
mod popup;
pub use popup::Choice;
// @bodyshell:end
// @bodyshell:if component:progress-bar
mod progress_bar;
pub use progress_bar::{progress, progress_indeterminate};
// @bodyshell:end
// @bodyshell:if component:radio-group
mod radio_group;
pub use radio_group::radio_group;
// @bodyshell:end
// @bodyshell:if component:select
mod select;
pub use select::dropdown;
// @bodyshell:end
// @bodyshell:if component:separator
mod separator;
pub use separator::separator;
// @bodyshell:end
// @bodyshell:if component:slider
mod slider;
pub use slider::slider;
// @bodyshell:end
// @bodyshell:if component:spinner
mod spinner;
pub use spinner::spinner;
// @bodyshell:end
// @bodyshell:if component:switch
mod switch;
pub use switch::{labelled_switch, switch};
// @bodyshell:end
// @bodyshell:if component:table
mod table;
pub use table::table;
// @bodyshell:end
// @bodyshell:if component:tabs
mod tabs;
pub use tabs::tabs;
// @bodyshell:end
// @bodyshell:if component:text-field
mod text_field;
pub use text_field::{Note, labelled_text_field, text_field};
// @bodyshell:end
// @bodyshell:if component:textarea
mod textarea;
pub use textarea::textarea;
// @bodyshell:end
// @bodyshell:if component:toast
mod toast;
pub use toast::{Toast, toast, toast_layer};
// @bodyshell:end
mod tone;
pub use tone::{Severity, Tone};
// @bodyshell:if component:tooltip
mod tooltip;
pub use tooltip::{focusable, tooltip_on_hover, with_tooltip};
// @bodyshell:end

// ---------------------------------------------------------------- interface state

/// What the interface itself remembers between two draws.
#[derive(Default)]
pub struct Ui {
    /// The expanders that are open, by key.
    pub open: HashSet<&'static str>,
    /// The dropdown or menu that is open, by its id.
    pub popup: Option<SharedString>,
    /// The row the keys have reached in the open dropdown or menu.
    popup_cursor: usize,
    /// The focus of each slider, tab row, radio group and list, by its id (a focus handle must outlive the draw that
    /// made it).
    focus: HashMap<&'static str, FocusHandle>,
    /// The scroll position of each list, by its id.
    scroll: HashMap<&'static str, ScrollHandle>,
    /// The focus of each control with a tooltip, by its id.
    tip_focus: HashMap<ElementId, FocusHandle>,
    /// Where the focus was at the start of this draw, and whether the keys brought it there (`begin_frame`).
    focused: Option<WeakFocusHandle>,
    by_keys: bool,
    /// The control whose tooltip Escape hid while it had the focus; it shows again once the focus has moved on.
    tip_hidden_on: Option<WeakFocusHandle>,
    /// Escape hid the tooltip under the pointer; the next one shows.
    hover_tip_hidden: bool,
    /// Whether the last draw showed a tooltip: the focused control's, the one under the pointer.
    focus_tip_live: bool,
    hover_tip_live: bool,
    /// The watch that lets Escape hide the tooltips, from the first draw on.
    escape: Option<Subscription>,
    /// The dialog on screen, and whether this draw drew it.
    dialog: Option<DialogFocus>,
    dialog_drawn: bool,
}

/// Call at the start of each draw of the window's root view, before its controls (`Shell::render` does): the tooltips
/// learn where the focus is and whether the keys brought it there.
pub fn begin_frame(window: &mut Window, cx: &mut App) {
    if ui(cx).escape.is_none() {
        let watch = cx.intercept_keystrokes(escape_hides_tooltips);
        ui(cx).escape = Some(watch);
    }
    let focused = window.focused(cx).map(|f| f.downgrade());
    let by_keys = window.last_input_was_keyboard();
    let ui = ui(cx);
    if ui.tip_hidden_on.is_some() && ui.tip_hidden_on != focused {
        ui.tip_hidden_on = None;
    }
    ui.focused = focused;
    ui.by_keys = by_keys;
    ui.focus_tip_live = false;
    ui.hover_tip_live = false;
    ui.dialog_drawn = false;
}

/// Call at the end of each draw of the window's root view, after its dialog (`Shell::render` does): a dialog that has
/// just opened takes the focus, on its first button; one that has just closed gives it back to what had it before.
pub fn end_frame(window: &mut Window, cx: &mut App) {
    let (drawn, entered) = {
        let ui = ui(cx);
        (ui.dialog_drawn, ui.dialog.as_ref().map(|d| d.entered))
    };
    match entered {
        Some(false) if drawn => {
            let back = window.focused(cx).map(|f| f.downgrade());
            let Some(dialog) = ui(cx).dialog.as_mut() else { return };
            dialog.entered = true;
            dialog.back = back;
            let trap = dialog.trap.clone();
            // (once this draw is done: its order of Tab stops has the dialog's buttons, the first one right after the card)
            window.defer(cx, move |window, cx| {
                window.focus(&trap, cx);
                window.focus_next(cx);
                if !trap.contains_focused(window, cx) {
                    window.focus(&trap, cx);
                }
            });
        }
        Some(_) if !drawn => {
            let back = ui(cx).dialog.take().and_then(|d| d.back).and_then(|b| b.upgrade());
            if let Some(back) = back {
                window.defer(cx, move |window, cx| window.focus(&back, cx));
            }
        }
        _ => {}
    }
}

impl Global for Ui {}

pub fn ui(cx: &mut App) -> &mut Ui {
    cx.default_global::<Ui>()
}

fn focus_of(id: &'static str, cx: &mut App) -> FocusHandle {
    if let Some(f) = ui(cx).focus.get(id) {
        return f.clone();
    }
    // (a stop of the Tab key: a slider, a tab row, a radio group or a list is one stop, the arrows move inside it)
    let f = cx.focus_handle().tab_stop(true);
    ui(cx).focus.insert(id, f.clone());
    f
}

fn scroll_of(id: &'static str, cx: &mut App) -> ScrollHandle {
    ui(cx).scroll.entry(id).or_insert_with(ScrollHandle::new).clone()
}

/// Escape hides the tooltips on screen, and then does nothing else: what is open under them stays open.
fn escape_hides_tooltips(event: &KeystrokeEvent, window: &mut Window, cx: &mut App) {
    if event.keystroke.key != "escape" || event.keystroke.modifiers.modified() {
        return;
    }
    let ui = ui(cx);
    if !ui.focus_tip_live && !ui.hover_tip_live {
        return;
    }
    if ui.focus_tip_live {
        ui.tip_hidden_on = ui.focused.clone();
    }
    if ui.hover_tip_live {
        ui.hover_tip_hidden = true;
    }
    cx.stop_propagation();
    window.refresh();
}

/// The dialog on screen: the focus trap around its card, and what had the focus before it opened.
struct DialogFocus {
    trap: FocusHandle,
    back: Option<WeakFocusHandle>,
    /// Whether the focus has gone into it yet (`end_frame`).
    entered: bool,
}
