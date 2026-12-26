//! The base controls, drawn by hand on the palette with the look's shapes (smoothed corners, a sheen on glass). Each of
//! the 24 base components of `docs/gui-components.md` has a file of its own in `src/controls/`, and so have the six
//! besides: the tree, the clipped text, the disabled button with its reason, the password field, the radio group with
//! details and the confirm dialog with an option (the gallery's Components page shows each one). A few files hold what
//! several of them share: `common.rs` (the focus ring, the knob's shadow), `focus.rs` (what the Tab key reaches, and
//! where the focus goes when its control is gone), `keys.rs` (the keys that move a cursor among items), `tone.rs`,
//! `popup.rs` (the drop-down list's and menu's popup) and `context_menu.rs` (the menu a right click opens, whose rows the
//! drop-down menu takes too). This file declares them, re-exports what they offer (`controls::button`,
//! `controls::dialog`, …) and keeps the state they share.
//! Each control is a plain function that returns an element; state lives with the caller (or in [`Ui`] for what only
//! matters to the interface: open popups, open expanders, toasts). Menus, lists, the dialog and islands are glass
//! (`theme::glass`): they blur what is under them. Each control has a role and a name for assistive technology
//! (gpui-ce's AccessKit tree), and the keys the base asks.
//!
//! Each component's two lines below (its `mod` and its `pub use`) sit in a block of its own, so that the component
//! can be installed alone (`create-bodyshell add`); `popup.rs` and `context_menu.rs` come with the components that use
//! them. `common.rs`, `focus.rs`, `keys.rs`, `tone.rs`, `heading.rs` and `island.rs` belong to the base, with this
//! file's state.
//!
//! The functions themselves, the expander and the slider's handling come from rustyfiles
//! (`rf-app/src/settings_view.rs`, MIT).
// @bodyshell:if !gallery || !agents
// (the controls this app does not use yet stay ready: the gallery's Components page and the AI agents pages use them all)
#![allow(dead_code, unused_imports)]
// @bodyshell:end

use std::cell::Cell;
use std::collections::{HashMap, HashSet};
use std::time::Instant;

use gpui_kit::*;

// @bodyshell:if component:alert
mod alert;
pub use alert::{alert, banner, info_bar};
// @bodyshell:end
// @bodyshell:if component:badge
mod badge;
pub use badge::{badge, badge_of, chip};
// @bodyshell:end
// @bodyshell:if component:button
mod button;
pub use button::{ButtonKind, bar_button, button, button_of, disabled_button, icon_button, ringed, run_button};
// @bodyshell:end
// @bodyshell:if component:card
mod card;
pub use card::{card, card_body, card_with, panel, shell};
// @bodyshell:end
// @bodyshell:if component:checkbox
mod checkbox;
pub use checkbox::{Check, checkbox, checkbox_of};
// @bodyshell:end
// @bodyshell:if component:clipped-text
mod clipped_text;
pub use clipped_text::{clipped, clipped_inside};
// @bodyshell:end
// @bodyshell:if component:collapsible
mod collapsible;
pub use collapsible::{expander, sub};
// @bodyshell:end
mod common;
pub use common::{MenuRun, focus_ring, with_field_edge};
// @bodyshell:if component:confirm-dialog
mod confirm_dialog;
pub use confirm_dialog::confirm_dialog;
// @bodyshell:end
// @bodyshell:if component:confirm-option
mod confirm_option;
pub use confirm_option::{DialogOption, confirm_option};
// @bodyshell:end
// @bodyshell:if component:dropdown-menu || component:text-field || component:textarea || component:tree
mod context_menu;
pub use context_menu::{ContextMenuExt, MenuItem, close_context_menu, context_menu_layer, edit_menu, open_context_menu};
// @bodyshell:end
// @bodyshell:if component:dialog
mod dialog;
pub use dialog::{dialog, dialog_button, dialog_with};
// @bodyshell:end
// @bodyshell:if component:dialog && component:text-field
pub use dialog::dialog_field;
// @bodyshell:end
// @bodyshell:if component:dropdown-menu
mod dropdown_menu;
pub use dropdown_menu::{Choice, dropdown_menu, menu_button};
// @bodyshell:end
// @bodyshell:if component:empty-state
mod empty_state;
pub use empty_state::empty_state;
// @bodyshell:end
// @bodyshell:if component:explained-button
mod explained_button;
pub use explained_button::explained_button;
// @bodyshell:end
mod focus;
pub use focus::{focus_lost, leave, opened_by, row_keys, scroll_area, scroll_area_of, tab_stop, text_stop};
mod heading;
pub use heading::{page_header, section};
mod island;
pub use island::island;
mod keys;
// @bodyshell:if component:list
mod list;
pub use list::{ListRow, Selection, list};
// @bodyshell:end
// @bodyshell:if component:password-field
mod password_field;
pub use password_field::password_field;
// @bodyshell:end
// @bodyshell:if component:dropdown-menu || component:select
mod popup;
// @bodyshell:end
// @bodyshell:if component:progress-bar
mod progress_bar;
pub use progress_bar::progress_bar;
// @bodyshell:end
// @bodyshell:if component:radio-details
mod radio_details;
pub use radio_details::radio_details;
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
pub use separator::{separator, separator_vertical};
// @bodyshell:end
// @bodyshell:if component:slider
mod slider;
pub use slider::{slider, slider_draft, slider_on_release};
// @bodyshell:end
// @bodyshell:if component:spinner
mod spinner;
pub use spinner::{slow_spinner, spinner};
// @bodyshell:end
// @bodyshell:if component:switch
mod switch;
pub use switch::{switch, switch_labeled};
// @bodyshell:end
// @bodyshell:if component:table
mod table;
pub use table::{Column, Sort, table};
// @bodyshell:end
// @bodyshell:if component:tabs
mod tabs;
pub use tabs::{tabs, tabs_icons};
// @bodyshell:end
// @bodyshell:if component:text-field
mod text_field;
pub use text_field::{Note, field, text_field, text_input};
// @bodyshell:end
// @bodyshell:if component:textarea
mod textarea;
pub use textarea::textarea;
// @bodyshell:end
// @bodyshell:if component:toast
mod toast;
pub use toast::{in_the_corner, toast, toast_layer, toasts_above, toasts_reach};
// @bodyshell:end
mod tone;
pub use tone::Tone;
// @bodyshell:if component:tooltip
mod tooltip;
pub use tooltip::{explained, tip, tooltip_button};
// @bodyshell:end
// @bodyshell:if component:tree
mod tree;
pub use tree::{Filed, TreeRow, by_folder, tree};
// @bodyshell:end

// ---------------------------------------------------------------- interface state

/// What the interface itself remembers between two draws.
#[derive(Default)]
pub struct Ui {
    /// The expanders that are open, by key.
    pub open: HashSet<&'static str>,
    /// The dropdown or menu that is open, by its id, and the row the keyboard is on in it.
    pub popup: Option<SharedString>,
    pub popup_at: usize,
    /// Whether the menu a right click opened is on screen (its rows are the context menu's: see
    /// `open_context_menu`). Opening a popup closes it.
    pub context: bool,
    /// The focus of each control that keeps one, by its id (a focus handle must outlive the draw that made it).
    focus: HashMap<&'static str, FocusHandle>,
    /// What the keyboard can reach, and where its focus is (see `focus.rs`).
    kept: focus::Kept,
    /// The scroll of each list and table, by its id (the keyboard's row is kept in sight).
    scrolls: HashMap<&'static str, ScrollHandle>,
    /// What was typed to find an item by its first letters, and when (it starts again after a pause).
    typed: String,
    typed_at: Option<Instant>,
    /// The buttons of the dialog on screen, the safe answer first (the Tab key stays among them), whether a dialog was
    /// on screen at the last frame, and the control that had the focus before it opened.
    dialog_stops: Vec<FocusHandle>,
    dialog_shown: bool,
    dialog_back: Option<FocusHandle>,
    /// The tooltip Escape hid, until its control loses the focus.
    tip_hidden: Option<ElementId>,
    /// Whether the dialog's hold on the Tab key is installed (see `begin_frame`).
    tab_held: bool,
    /// Preview value of a `slider_on_release` while the pointer is dragging it, before release.
    #[allow(dead_code)]
    pub(crate) slider_draft: Option<(&'static str, u8)>,
}

thread_local! {
    /// Whether a dialog was drawn in the frame being built (the dialog functions take no `App`).
    static DIALOG_DRAWN: Cell<bool> = const { Cell::new(false) };
    /// Whether things may move in the frame being built (the Animations setting, read at its start).
    static ANIMATE: Cell<bool> = const { Cell::new(true) };
}

/// The frames a second of an animation that runs for as long as its task does. Each one draws the whole window again.
pub(crate) const WAITING_FPS: f32 = 30.;

/// Whether the spinner turns and the progress bar runs, or only breathe (the system asks for less motion).
fn animate() -> bool {
    ANIMATE.get()
}

impl Global for Ui {}

pub fn ui(cx: &mut App) -> &mut Ui {
    cx.default_global::<Ui>()
}

/// Whether a dialog, a list or a menu is open over the page: the keys are for it.
pub fn covered(cx: &mut App) -> bool {
    let u = ui(cx);
    u.dialog_shown || u.popup.is_some() || u.context
}

/// Whether a dialog is already in the frame being built: a second one would share its place and its keys.
pub fn dialog_drawn() -> bool {
    DIALOG_DRAWN.get()
}

/// The focus of the control `id`, a stop of the Tab key. (The handle says so itself: an element's `tab_index` does not
/// reach a handle it is given.)
fn focus_of(id: &'static str, cx: &mut App) -> FocusHandle {
    if let Some(f) = ui(cx).focus.get(id) {
        return f.clone();
    }
    let f = cx.focus_handle().tab_index(0).tab_stop(true);
    ui(cx).focus.insert(id, f.clone());
    f
}

fn scroll_of(id: &'static str, cx: &mut App) -> ScrollHandle {
    ui(cx).scrolls.entry(id).or_insert_with(ScrollHandle::new).clone()
}

// ---------------------------------------------------------------- frame

/// Call at the start of the window's draw: the Animations setting is read, the dialog's buttons are counted again.
pub fn begin_frame(cx: &mut App) {
    ANIMATE.set(crate::theme::appearance(cx).animations);
    if !ui(cx).tab_held {
        ui(cx).tab_held = true;
        // Tab closes the list or the menu that is open, choosing nothing, and goes on. While a dialog is open, Tab and
        // Shift+Tab go round its buttons. After a control that is gone, they go on from its place. (GPUI Kit binds Tab to
        // an action of its root, which runs before any element's keys: the keystroke is taken before that.)
        cx.intercept_keystrokes(|ev, window, cx| {
            let k = &ev.keystroke;
            if k.key != "tab" || k.modifiers.control || k.modifiers.alt || k.modifiers.platform {
                return;
            }
            let u = ui(cx);
            if u.popup.take().is_some() {
                window.refresh();
            }
            if !u.dialog_shown || u.dialog_stops.is_empty() {
                if let Some(next) = u.kept.tab(k.modifiers.shift, window) {
                    window.focus(&next, cx);
                    cx.stop_propagation();
                }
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
    ui(cx).kept.begin_frame();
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
    ui(cx).kept.end_frame(drawn, window);
}
