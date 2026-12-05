//! The base controls, drawn by hand on the palette with the look's shapes (smoothed corners, a sheen on glass): switch,
//! buttons, checkbox, radio group, drop-down list and menu, slider, text field, progress bar, badge, alert, cards,
//! expander, dialog, tooltip, island; the list, the table, the tabs, the text area, the spinner, the toasts, the empty
//! state and the separator have a file each in `src/controls/`. They are the 24 base components of
//! `docs/gui-components.md` (the gallery's Components page shows each one). Each is a plain function that returns an
//! element; state lives with the caller (or in [`Ui`] for what only matters to the interface: open popups, open
//! expanders, toasts). Menus, lists, the dialog and islands are glass (`theme::glass`): they blur what is under them.
//! Each control has a role and a name for assistive technology (gpui-ce's AccessKit tree), and the keys the base asks.
//!
//! The functions themselves, the expander and the slider's handling come from rustyfiles
//! (`rf-app/src/settings_view.rs`, MIT).
// @bodyshell:if !gallery
// (the controls this app does not use yet stay ready: the gallery's Components page shows them all)
#![allow(dead_code, unused_imports)]
// @bodyshell:end

use std::cell::Cell;
use std::collections::{HashMap, HashSet};
use std::rc::Rc;
use std::time::{Duration, Instant};

use gpui_kit::assets::IconName as L;
use gpui_kit::component::input::{Input, InputState};
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::theme::{self, AccentButton, Glass, Palette};
use crate::i18n::tr;

mod empty_state;
mod list;
mod separator;
mod spinner;
mod table;
mod tabs;
mod textarea;
mod toast;

pub use empty_state::empty_state;
pub use list::{ListRow, Selection, list};
pub use separator::{separator, separator_vertical};
pub use spinner::spinner;
pub use table::{Column, Sort, table};
pub use tabs::{tabs, tabs_icons};
pub use textarea::textarea;
pub use toast::{toast, toast_layer};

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

/// The colour a control's border takes while the keyboard's focus is on it (Tab reaches it; a click does not show it):
/// the accent at 60 %.
pub fn focus_ring(p: &Palette) -> Hsla {
    p.selection_border
}

/// The shadow that lifts a switch's or a slider's white knob off its track.
fn knob_lift() -> Vec<BoxShadow> {
    vec![BoxShadow { color: theme::hex8(0x00000059).into(), offset: point(px(0.), px(1.)), blur_radius: px(2.), spread_radius: px(0.), inset: false }]
}

fn scroll_of(id: &'static str, cx: &mut App) -> ScrollHandle {
    ui(cx).scrolls.entry(id).or_insert_with(ScrollHandle::new).clone()
}

fn toggled(on: bool) -> Toggled {
    if on { Toggled::True } else { Toggled::False }
}

/// Where a key moves a cursor among `len` items in a row or a column: the arrows by one, Page Up and Page Down by
/// `page`, Home and End to the ends. With `wrap`, an arrow past an end comes round to the other (a tab row, a radio
/// group). None for another key, or with no item. Pure.
fn step(at: usize, len: usize, key: &str, wrap: bool, page: usize) -> Option<usize> {
    let last = len.checked_sub(1)?;
    let at = at.min(last);
    Some(match key {
        "left" | "up" if at == 0 => {
            if wrap {
                last
            } else {
                0
            }
        }
        "left" | "up" => at - 1,
        "right" | "down" if at == last => {
            if wrap {
                0
            } else {
                last
            }
        }
        "right" | "down" => at + 1,
        "pageup" => at.saturating_sub(page.max(1)),
        "pagedown" => (at + page.max(1)).min(last),
        "home" => 0,
        "end" => last,
        _ => return None,
    })
}

/// Where a key moves the keyboard in a menu whose rows may be skipped (lines, disabled actions): the arrows to the
/// next row that can be chosen, coming round at the ends; Home and Page Up to the first, End and Page Down to the last.
/// Pure.
fn move_in(enabled: &[bool], at: usize, key: &str) -> Option<usize> {
    let first = enabled.iter().position(|e| *e)?;
    let last = enabled.iter().rposition(|e| *e)?;
    match key {
        "home" | "pageup" => Some(first),
        "end" | "pagedown" => Some(last),
        "down" => (at.saturating_add(1)..enabled.len()).find(|&i| enabled[i]).or(Some(first)),
        "up" => (0..at.min(enabled.len())).rev().find(|&i| enabled[i]).or(Some(last)),
        _ => None,
    }
}

/// The item to go to for what was typed: the first from `from` whose words start with it, coming round. One letter, or
/// the same letter again and again, goes to the next item with that letter. Pure.
fn type_ahead(labels: &[SharedString], from: usize, typed: &str) -> Option<usize> {
    let len = labels.len();
    let typed = typed.to_lowercase();
    let first = typed.chars().next()?;
    let (query, start) = if typed.chars().all(|c| c == first) { (first.to_string(), from + 1) } else { (typed, from) };
    (0..len).map(|k| (start + k) % len).find(|&i| labels[i].to_lowercase().starts_with(&query))
}

/// What has been typed to find an item: `c` after what came within the last second.
fn typed(c: &str, cx: &mut App) -> String {
    let (u, now) = (ui(cx), Instant::now());
    if u.typed_at.is_none_or(|at| now.duration_since(at) > Duration::from_millis(900)) {
        u.typed.clear();
    }
    u.typed.push_str(&c.to_lowercase());
    u.typed_at = Some(now);
    u.typed.clone()
}

/// The item a typed letter finds, for a key that types one (not with Ctrl or Alt, not Space).
fn typed_row(k: &Keystroke, labels: &[SharedString], from: usize, cx: &mut App) -> Option<usize> {
    let c = k.key_char.as_deref()?;
    if k.modifiers.control || k.modifiers.alt || k.modifiers.platform || k.key == "space" || c.chars().any(char::is_control) {
        return None;
    }
    let query = typed(c, cx);
    type_ahead(labels, from, &query)
}

/// The tone of a badge, an alert or a toast, from the palette.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Tone {
    Neutral,
    Accent,
    Info,
    Success,
    Warning,
    Danger,
}

impl Tone {
    pub fn color(self, p: &Palette) -> Hsla {
        match self {
            Tone::Neutral => p.text_secondary,
            Tone::Accent => p.accent,
            Tone::Info => p.info,
            Tone::Success => p.success,
            Tone::Warning => p.warning,
            Tone::Danger => p.danger,
        }
    }

    pub fn icon(self) -> L {
        match self {
            Tone::Neutral | Tone::Info => L::Info,
            Tone::Accent => L::Sparkles,
            Tone::Success => L::CircleCheck,
            Tone::Warning => L::TriangleAlert,
            Tone::Danger => L::CircleAlert,
        }
    }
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

// ---------------------------------------------------------------- switch, checkbox, radio

/// A switch's flat track (the accent's when on) and its white knob.
fn switch_track(p: &Palette, on: bool) -> Div {
    let track = if on { p.accent.opacity(if p.dark { 0.78 } else { 0.82 }) } else { p.switch_track };
    h_flex()
        // (40 by 24 with its edge, the 18 px knob 3 px in)
        .w(px(40.))
        .h(px(24.))
        .px(px(2.))
        .flex_shrink_0()
        .items_center()
        .rounded_full()
        .border_1()
        .border_color(transparent_black())
        .bg(track)
        .when(on, |d| d.justify_end())
        .child(div().size(px(18.)).rounded_full().bg(white()).shadow(knob_lift()))
}

/// An on / off switch, applied at once. Tab reaches it, Enter / Space flips it; assistive technology reads it as a
/// switch, on or off.
pub fn switch(id: impl Into<ElementId>, p: &Palette, on: bool, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let ring = focus_ring(p);
    switch_track(p, on)
        .id(id)
        .role(Role::Switch)
        .aria_toggled(toggled(on))
        .cursor_pointer()
        .tab_index(0)
        .focus_visible(move |s| s.border_color(ring))
        .on_click(move |_, window, cx| toggle(window, cx))
        .into_any_element()
}

/// A switch with its label before it: the label names it, and a press on the label flips it too.
pub fn switch_labeled(id: impl Into<ElementId>, p: &Palette, on: bool, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let (label, ring): (SharedString, Hsla) = (label.into(), focus_ring(p));
    h_flex()
        .id(id)
        .role(Role::Switch)
        .aria_toggled(toggled(on))
        .aria_label(label.clone())
        .gap_3()
        .px_1()
        .items_center()
        .cursor_pointer()
        .tab_index(0)
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .child(div().text_sm().child(label))
        .child(switch_track(p, on))
        .on_click(move |_, window, cx| toggle(window, cx))
        .into_any_element()
}

/// A check box's state: on, off, or mixed (some of what it stands for is on).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Check {
    Off,
    On,
    Mixed,
}

/// A check box with its label, on or off.
pub fn checkbox(id: impl Into<ElementId>, p: &Palette, checked: bool, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    checkbox_of(id, p, if checked { Check::On } else { Check::Off }, label, toggle)
}

/// A check box with its label, in any of its three states. The label toggles it too; Tab reaches it, Space ticks it.
pub fn checkbox_of(id: impl Into<ElementId>, p: &Palette, state: Check, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let (accent, secondary, ring) = (p.accent, p.text_secondary, focus_ring(p));
    let label: SharedString = label.into();
    // (the box of a choice not taken: cut into the glass, its rim the text's ink at 22 %)
    let (field, edge) = (p.field_bg, p.text.opacity(0.22));
    let filled = state != Check::Off;
    let mark = match state {
        Check::On => Some(L::Check),
        Check::Mixed => Some(L::Minus),
        Check::Off => None,
    };
    h_flex()
        .id(id)
        .role(Role::CheckBox)
        .aria_toggled(match state {
            Check::On => Toggled::True,
            Check::Off => Toggled::False,
            Check::Mixed => Toggled::Mixed,
        })
        .aria_label(label.clone())
        .gap_2()
        .px_1()
        .items_center()
        .cursor_pointer()
        .tab_index(0)
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .child(
            div()
                .size(px(16.))
                .flex_shrink_0()
                .flex()
                .items_center()
                .justify_center()
                .rounded(px(4.))
                .border_1()
                .when(filled, |d| d.bg(accent).border_color(accent))
                .when(!filled, |d| d.bg(field).border_color(edge).hover(move |s| s.border_color(secondary)))
                .children(mark.map(|m| Icon::new(m).size(px(12.)).text_color(p.accent_text))),
        )
        .child(div().text_sm().child(label))
        .on_click(move |_, window, cx| toggle(window, cx))
        .into_any_element()
}

/// The look of one radio choice: its round box and its label.
fn radio_face(p: &Palette, selected: bool, label: SharedString) -> Div {
    let (accent, secondary) = (p.accent, p.text_secondary);
    // (the box of a choice not taken: cut into the glass, its rim the text's ink at 22 %)
    let (field, edge) = (p.field_bg, p.text.opacity(0.22));
    h_flex()
        .gap_2()
        .px_1()
        .items_center()
        .cursor_pointer()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .child(
            div()
                .size(px(16.))
                .flex_shrink_0()
                .flex()
                .items_center()
                .justify_center()
                .rounded_full()
                .border_1()
                .when(selected, |d| d.bg(accent).border_color(accent))
                .when(!selected, |d| d.bg(field).border_color(edge).hover(move |s| s.border_color(secondary)))
                .when(selected, |d| d.child(div().size(px(6.)).rounded_full().bg(p.accent_text))),
        )
        .child(div().text_sm().child(label))
}

/// One choice among a few, all in sight: the group is one stop of the Tab key, and the arrows move the choice (coming
/// round at the ends), Home and End go to the first and the last.
pub fn radio_group(id: &'static str, p: &Palette, labels: &[impl Into<SharedString> + Clone], chosen: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static) -> AnyElement {
    let pick = Rc::new(pick);
    let (len, ring) = (labels.len(), focus_ring(p));
    let key_pick = pick.clone();
    h_flex()
        .id(id)
        .tab_index(0)
        .role(Role::RadioGroup)
        .flex_wrap()
        .gap_4()
        .p_1()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            if ev.keystroke.modifiers.modified() {
                return;
            }
            if let Some(i) = step(chosen, len, ev.keystroke.key.as_str(), true, 1) {
                if i != chosen {
                    key_pick(i, window, cx);
                }
                cx.stop_propagation();
            }
        })
        .children(labels.iter().enumerate().map(|(i, label)| {
            let (pick, label): (_, SharedString) = (pick.clone(), label.clone().into());
            let on = i == chosen;
            radio_face(p, on, label.clone())
                .id((id, i))
                .role(Role::RadioButton)
                .aria_toggled(toggled(on))
                .aria_label(label)
                .aria_position_in_set(i + 1)
                .aria_size_of_set(len)
                .when(on, |d| d.aria_active_descendant())
                .on_click(move |_, window, cx| pick(i, window, cx))
        }))
        .into_any_element()
}

// ---------------------------------------------------------------- buttons

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum ButtonKind {
    /// The neutral button of a settings row.
    Standard,
    /// The one action a surface is about: amber in Verre teinté (`primary_bg`, which a theme folder may change).
    Primary,
    /// An action in the accent colour, quieter than the main one: the accent's ink on its wash.
    Accent,
    /// No fill until the pointer is over it.
    Subtle,
    /// Something that cannot be undone.
    Danger,
}

pub fn button(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    button_of(id, p, ButtonKind::Standard, None, label, run)
}

/// A button's face, named by its label, without what it does.
fn button_face(id: impl Into<ElementId>, p: &Palette, kind: ButtonKind, icon: Option<L>, label: SharedString) -> Stateful<Div> {
    let (secondary, secondary_hover, text, ring) = (p.secondary_bg, p.secondary_hover, p.text, focus_ring(p));
    let base = div()
        .id(id)
        .role(Role::Button)
        .aria_label(label.clone())
        .h(px(32.))
        .px_3()
        .flex()
        .flex_shrink_0()
        .items_center()
        .gap_2()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        // (no edge of its own: the border is the room the focus ring takes)
        .border_1()
        .border_color(transparent_black())
        .text_sm()
        .font_weight(FontWeight::MEDIUM)
        .whitespace_nowrap()
        .cursor_pointer()
        .tab_index(0)
        .active(|s| s.opacity(0.8));
    let styled = match kind {
        ButtonKind::Standard => base.bg(secondary).hover(move |s| s.bg(secondary_hover)),
        ButtonKind::Primary => base.bg(p.primary_bg).text_color(p.primary_text).hover(|s| s.opacity(0.9)),
        ButtonKind::Accent => match theme::style().accent_button {
            AccentButton::Wash => {
                let (wash, wash_hover) = (Hsla { alpha: 0.16, ..p.accent }, Hsla { alpha: 0.24, ..p.accent });
                base.bg(wash).text_color(p.accent).hover(move |s| s.bg(wash_hover))
            }
            AccentButton::Solid => base.bg(p.accent).text_color(p.accent_text).hover(|s| s.opacity(0.9)),
        },
        ButtonKind::Subtle => base.text_color(p.text_secondary).hover(move |s| s.bg(secondary).text_color(text)),
        ButtonKind::Danger => base.bg(p.destructive_bg).text_color(white()).hover(|s| s.opacity(0.9)),
    };
    let icon_color = match kind {
        ButtonKind::Primary => p.primary_text,
        ButtonKind::Accent => match theme::style().accent_button {
            AccentButton::Wash => p.accent,
            AccentButton::Solid => p.accent_text,
        },
        ButtonKind::Danger => white(),
        _ => p.text_secondary,
    };
    styled.focus_visible(move |s| s.border_color(ring)).children(icon.map(|i| Icon::new(i).size(px(14.)).text_color(icon_color))).child(label)
}

/// A button of a kind, with an optional icon before its label. Tab reaches it, Enter / Space presses it.
pub fn button_of(id: impl Into<ElementId>, p: &Palette, kind: ButtonKind, icon: Option<L>, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    button_face(id, p, kind, icon, label.into()).on_click(move |_, window, cx| run(window, cx)).into_any_element()
}

/// A button of a dialog: while the dialog is open the Tab key stays among its buttons, and the first one gets the focus
/// when it opens (give the safe answer first).
pub fn dialog_button(id: &'static str, p: &Palette, kind: ButtonKind, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let focus = focus_of(id, cx);
    ui(cx).dialog_stops.push(focus.clone());
    button_face(id, p, kind, None, label.into()).track_focus(&focus).on_click(move |_, window, cx| run(window, cx)).into_any_element()
}

/// A button that cannot be pressed.
pub fn disabled_button(p: &Palette, label: impl Into<SharedString>) -> AnyElement {
    div()
        .h(px(32.))
        .px_3()
        .flex()
        .flex_shrink_0()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.secondary_bg)
        .text_sm()
        .font_weight(FontWeight::MEDIUM)
        .whitespace_nowrap()
        .opacity(0.4)
        .child(label.into())
        .into_any_element()
}

/// A square button with only an icon; its name is its tooltip (and what assistive technology reads).
pub fn icon_button(id: impl Into<ElementId>, p: &Palette, icon: L, tip: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let tip: SharedString = tip.into();
    let (hover, ring) = (p.secondary_hover, focus_ring(p));
    div()
        .id(id)
        .role(Role::Button)
        .aria_label(tip.clone())
        .size(px(32.))
        .flex()
        .flex_shrink_0()
        .items_center()
        .justify_center()
        .cursor_pointer()
        .tab_index(0)
        .active(|s| s.opacity(0.8))
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.secondary_bg)
        .border_1()
        .border_color(transparent_black())
        .hover(move |s| s.bg(hover))
        .focus_visible(move |s| s.border_color(ring))
        .tooltip(move |w, cx| Tooltip::new(tip.clone()).build(w, cx))
        .child(Icon::new(icon).size(px(16.)).text_color(p.text_secondary))
        .on_click(move |_, window, cx| run(window, cx))
        .into_any_element()
}

/// A small button with only an icon and no fill of its own, for an island or a title bar.
pub fn bar_button(id: impl Into<ElementId>, p: &Palette, icon: L, tip: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let tip: SharedString = tip.into();
    let (hover, ring) = (p.secondary_hover, focus_ring(p));
    div()
        .id(id)
        .role(Role::Button)
        .aria_label(tip.clone())
        .size(px(26.))
        .flex()
        .flex_shrink_0()
        .items_center()
        .justify_center()
        .cursor_pointer()
        .tab_index(0)
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .hover(move |s| s.bg(hover))
        .focus_visible(move |s| s.border_color(ring))
        .tooltip(move |w, cx| Tooltip::new(tip.clone()).build(w, cx))
        .child(Icon::new(icon).size(px(15.)).text_color(p.text_secondary))
        // (a bar under it may drag the window: the press stays here)
        .on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation())
        .on_click(move |_, window, cx| run(window, cx))
        .into_any_element()
}

// ---------------------------------------------------------------- dropdown and menu

/// One row of a dropdown list or a menu.
#[derive(Clone)]
pub struct Choice {
    pub label: SharedString,
    pub icon: Option<L>,
    pub selected: bool,
}

impl Choice {
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self { label: label.into(), icon: None, selected: false }
    }

    pub fn icon(mut self, icon: L) -> Self {
        self.icon = Some(icon);
        self
    }
}

/// A row of a popup, as drawn: a value of a list, an action of a menu, or a line between two groups of actions.
struct PopRow {
    label: SharedString,
    icon: Option<L>,
    keys: Option<SharedString>,
    checked: bool,
    danger: bool,
    disabled: bool,
    line: bool,
}

impl PopRow {
    fn of(label: SharedString, icon: Option<L>, checked: bool) -> Self {
        Self { label, icon, keys: None, checked, danger: false, disabled: false, line: false }
    }
}

/// What a popup holds: the values of a drop-down list (one of them chosen), or the actions of a menu.
#[derive(Clone, Copy, PartialEq, Eq)]
enum PopKind {
    List,
    Menu,
}

type Pick = Rc<dyn Fn(usize, &mut Window, &mut App)>;

/// A list to choose one value from: the current one on a button, the others in a popup under it. Enter, Space or
/// Alt+Down opens it; the arrows and the first letters of a value move in it; Enter chooses; Escape closes it and keeps
/// the value. Closed, the arrows and the letters change the value in place.
pub fn dropdown(id: &'static str, p: &Palette, current: usize, options: Vec<SharedString>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let label = options.get(current).cloned().unwrap_or_default();
    let name = label.clone();
    let rows = options.into_iter().enumerate().map(|(i, label)| PopRow::of(label, None, i == current)).collect();
    // (a field's own look: cut into the glass, with a field's edge)
    let face = h_flex()
        .min_w(px(180.))
        .h(px(32.))
        .pl_3()
        .pr_2()
        .gap_2()
        .items_center()
        .justify_between()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .border_1()
        .border_color(p.field_edge)
        .text_sm()
        .child(label)
        .child(Icon::new(L::ChevronDown).size(px(14.)).text_color(p.text_secondary));
    with_popup(id, p, face, name, PopKind::List, rows, Some(current), Rc::new(pick), cx)
}

/// The face of a button that opens a menu.
fn menu_face(p: &Palette, label: SharedString) -> Div {
    h_flex()
        .h(px(32.))
        .px_3()
        .gap_2()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.secondary_bg)
        .border_1()
        .border_color(transparent_black())
        .text_sm()
        .font_weight(FontWeight::MEDIUM)
        .child(label)
        .child(Icon::new(L::ChevronDown).size(px(14.)).text_color(p.text_secondary))
}

/// A button that opens a menu of actions.
pub fn menu_button(id: &'static str, p: &Palette, label: impl Into<SharedString>, items: Vec<Choice>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let (label, rows): (SharedString, _) = (label.into(), items.into_iter().map(|c| PopRow::of(c.label, c.icon, c.selected)).collect());
    with_popup(id, p, menu_face(p, label.clone()), label, PopKind::Menu, rows, None, Rc::new(pick), cx)
}

/// A button that opens a menu of [`MenuItem`]s: actions with their icon, their keys, ticked or disabled, and lines
/// between groups. The arrows move in it (past the lines and the disabled rows), Enter chooses, Escape closes it; the
/// focus stays on the button all along.
pub fn dropdown_menu(id: &'static str, p: &Palette, label: impl Into<SharedString>, items: Vec<MenuItem>, cx: &mut App) -> AnyElement {
    let items = tidy(items);
    let mut runs: Vec<Option<MenuRun>> = Vec::with_capacity(items.len());
    let rows = items
        .into_iter()
        .map(|item| match item {
            MenuItem::Separator => {
                runs.push(None);
                PopRow { line: true, ..PopRow::of(SharedString::default(), None, false) }
            }
            MenuItem::Action { label, icon, keys, checked, danger, disabled, run } => {
                runs.push(Some(run));
                PopRow { keys, danger, disabled, ..PopRow::of(label, icon, checked) }
            }
        })
        .collect();
    let pick: Pick = Rc::new(move |i, window, cx| {
        if let Some(Some(run)) = runs.get(i) {
            run(window, cx);
        }
    });
    let label: SharedString = label.into();
    with_popup(id, p, menu_face(p, label.clone()), label, PopKind::Menu, rows, None, pick, cx)
}

/// `face`, which opens the `rows` under it when pressed. The popup is a glass panel drawn over everything else in the
/// window (deferred), blurring what is under it, and it never leaves the window (anchored); a press outside, Escape or
/// a choice closes it. The face keeps the focus and the keys (see [`dropdown`] and [`dropdown_menu`]).
#[allow(clippy::too_many_arguments)]
fn with_popup(id: &'static str, p: &Palette, face: Div, name: SharedString, kind: PopKind, rows: Vec<PopRow>, current: Option<usize>, pick: Pick, cx: &mut App) -> AnyElement {
    let key: SharedString = id.into();
    let (open, at) = (ui(cx).popup.as_ref() == Some(&key), ui(cx).popup_at);
    let focus = focus_of(id, cx);
    let (hover, ring) = (p.secondary_hover, focus_ring(p));
    let enabled: Rc<Vec<bool>> = Rc::new(rows.iter().map(|r| !r.line && !r.disabled).collect());
    let labels: Rc<Vec<SharedString>> = Rc::new(rows.iter().map(|r| r.label.clone()).collect());
    let start = current.filter(|c| enabled.get(*c) == Some(&true)).or_else(|| enabled.iter().position(|e| *e)).unwrap_or(0);
    let show = move |key: &SharedString, cx: &mut App| {
        let u = ui(cx);
        u.context = None;
        u.popup = Some(key.clone());
        u.popup_at = start;
    };
    let click_key = key.clone();
    let keys = {
        let (pick, enabled, labels) = (pick.clone(), enabled.clone(), labels.clone());
        move |ev: &KeyDownEvent, window: &mut Window, cx: &mut App| {
            let k = &ev.keystroke;
            let open = ui(cx).popup.as_ref() == Some(&key);
            let used = if !open {
                let plain = !k.modifiers.modified();
                if k.key == "down" && (k.modifiers.alt || (plain && kind == PopKind::Menu)) {
                    show(&key, cx);
                    true
                } else if kind == PopKind::List {
                    let from = current.unwrap_or(0);
                    let to = if plain { step(from, enabled.len(), k.key.as_str(), false, 1) } else { None }.or_else(|| typed_row(k, &labels, from, cx));
                    if let Some(to) = to.filter(|to| Some(*to) != current) {
                        pick(to, window, cx);
                    }
                    to.is_some()
                } else {
                    false
                }
            } else {
                match k.key.as_str() {
                    "escape" => {
                        ui(cx).popup = None;
                        true
                    }
                    "tab" => {
                        ui(cx).popup = None;
                        window.refresh();
                        false
                    }
                    "enter" | "space" => {
                        let u = ui(cx);
                        let i = u.popup_at;
                        u.popup = None;
                        if enabled.get(i) == Some(&true) {
                            pick(i, window, cx);
                        }
                        true
                    }
                    other => {
                        let at = ui(cx).popup_at;
                        match move_in(&enabled, at, other).or_else(|| typed_row(k, &labels, at, cx).filter(|i| enabled[*i])) {
                            Some(i) => {
                                ui(cx).popup_at = i;
                                true
                            }
                            None => false,
                        }
                    }
                }
            };
            if used {
                // (in the capture phase: Enter and Space go no further, so they do not press the face again)
                cx.stop_propagation();
                window.refresh();
            }
        }
    };
    let face = face
        .id(id)
        .track_focus(&focus)
        .role(if kind == PopKind::List { Role::ComboBox } else { Role::Button })
        .aria_expanded(open)
        .aria_label(name)
        .cursor_pointer()
        .tab_index(0)
        .hover(move |s| s.bg(hover))
        .focus_visible(move |s| s.border_color(ring))
        .capture_key_down(keys)
        .on_click(move |_, window, cx| {
            if ui(cx).popup.as_ref() == Some(&click_key) {
                ui(cx).popup = None;
            } else {
                show(&click_key, cx);
            }
            window.refresh();
        });
    let mut root = div().relative().child(face);
    if open {
        root = root.child(div().absolute().top(px(36.)).left_0().child(deferred(anchored().snap_to_window_with_margin(px(8.)).child(menu_panel(id, p, kind, rows, at, pick))).priority(1)));
    }
    root.into_any_element()
}

/// The glass panel of a menu or a list, with its rows: a wash under the pointer and under the keyboard's row, a tick
/// at the end of the chosen value, at the start of a ticked action; a disabled action greyed, a destructive one red.
fn menu_panel(id: &'static str, p: &Palette, kind: PopKind, rows: Vec<PopRow>, at: usize, pick: Pick) -> Stateful<Div> {
    let (hover, chosen, danger, muted) = (p.hover, p.pressed, p.danger, p.text_tertiary);
    let items = rows.into_iter().enumerate().map(|(i, r)| {
        if r.line {
            return div().mx_1().my(px(3.)).h(px(1.)).flex_shrink_0().bg(p.divider).into_any_element();
        }
        let pick = pick.clone();
        let (off, here) = (r.disabled, i == at);
        let ink = if off { muted } else if r.danger { danger } else { p.text };
        let role = match kind {
            PopKind::List => Role::ListBoxOption,
            PopKind::Menu if r.checked => Role::MenuItemCheckBox,
            PopKind::Menu => Role::MenuItem,
        };
        let lead = match kind {
            // (a menu's rows keep a column for the tick or the icon, so their words line up)
            PopKind::Menu => Some(
                div()
                    .w(px(15.))
                    .flex_shrink_0()
                    .children(if r.checked { Some(L::Check) } else { r.icon }.map(|icon| Icon::new(icon).size(px(15.)).text_color(if off || r.danger { ink } else { p.text_secondary })))
                    .into_any_element(),
            ),
            PopKind::List => r.icon.map(|icon| Icon::new(icon).size(px(15.)).text_color(p.text_secondary).into_any_element()),
        };
        h_flex()
            .id((id, i))
            .role(role)
            .aria_label(r.label.clone())
            .aria_disabled(off)
            .when(kind == PopKind::List, |d| d.aria_selected(r.checked))
            .when(kind == PopKind::Menu && r.checked, |d| d.aria_toggled(Toggled::True))
            .flex_shrink_0()
            .h(theme::row_h())
            .px_2()
            .gap_2()
            .items_center()
            // (concentric with the panel: its corner less the room round the row)
            .rounded(px(5.))
            .text_sm()
            .text_color(ink)
            .when(kind == PopKind::List && r.checked, |d| d.bg(chosen))
            .when(here, |d| d.bg(hover).aria_active_descendant())
            .when(!off, |d| d.cursor_pointer().hover(move |s| s.bg(hover)))
            .children(lead)
            .child(div().flex_1().min_w_0().whitespace_nowrap().child(r.label))
            .children(r.keys.map(|k| div().pl_4().text_xs().text_color(muted).whitespace_nowrap().child(k)))
            .when(kind == PopKind::List && r.checked, |d| d.child(Icon::new(L::Check).size(px(14.)).text_color(p.text_secondary)))
            .when(!off, |d| {
                d.on_click(move |_, window, cx| {
                    ui(cx).popup = None;
                    pick(i, window, cx);
                    window.refresh();
                })
            })
            .into_any_element()
    });
    theme::glass(v_flex(), p, Glass::Menu)
        .id((id, usize::MAX))
        .role(if kind == PopKind::List { Role::ListBox } else { Role::Menu })
        .occlude()
        .min_w(px(180.))
        // (a long list, such as the installed fonts, scrolls)
        .max_h(px(320.))
        .overflow_y_scroll()
        .p_1()
        .gap(px(2.))
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .text_color(p.text)
        .children(items)
        .on_mouse_down_out(|_, window, cx| {
            ui(cx).popup = None;
            window.refresh();
        })
}

// ---------------------------------------------------------------- context menu

/// What a row of a context menu does.
pub type MenuRun = Rc<dyn Fn(&mut Window, &mut App)>;

/// One row of a context menu: an action, or a line between two groups of them.
#[derive(Clone)]
pub enum MenuItem {
    Action {
        label: SharedString,
        icon: Option<L>,
        /// The keys that do the same, written at the end of the row ("Ctrl+C").
        keys: Option<SharedString>,
        /// A setting the action turns on and off, ticked while on.
        checked: bool,
        danger: bool,
        disabled: bool,
        run: MenuRun,
    },
    Separator,
}

impl MenuItem {
    pub fn new(label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        Self::Action { label: label.into(), icon: None, keys: None, checked: false, danger: false, disabled: false, run: Rc::new(run) }
    }

    pub fn separator() -> Self {
        Self::Separator
    }

    pub fn icon(mut self, with: L) -> Self {
        if let Self::Action { icon, .. } = &mut self {
            *icon = Some(with);
        }
        self
    }

    pub fn keys(mut self, with: &'static str) -> Self {
        if let Self::Action { keys, .. } = &mut self {
            *keys = Some(with.into());
        }
        self
    }

    /// A setting that is on: its row is ticked.
    pub fn checked(mut self, on: bool) -> Self {
        if let Self::Action { checked, .. } = &mut self {
            *checked = on;
        }
        self
    }

    /// An action that destroys something: its row is red.
    pub fn danger(mut self) -> Self {
        if let Self::Action { danger, .. } = &mut self {
            *danger = true;
        }
        self
    }

    /// Greyed, and does nothing, when `off`.
    pub fn disabled(mut self, off: bool) -> Self {
        if let Self::Action { disabled, .. } = &mut self {
            *disabled = off;
        }
        self
    }
}

/// A menu a right click opened: its rows, and the point of the window it hangs from.
#[derive(Clone)]
pub struct ContextMenu {
    pub position: Point<Pixels>,
    pub items: Rc<Vec<MenuItem>>,
}

/// Opens a context menu at `position` (in the window), in place of any other menu or list that is open. Lines at the
/// start, at the end or twice in a row are left out; with no action at all, nothing opens.
pub fn open_context_menu(position: Point<Pixels>, items: Vec<MenuItem>, window: &mut Window, cx: &mut App) {
    let items = tidy(items);
    let u = ui(cx);
    u.popup = None;
    u.context = (!items.is_empty()).then(|| ContextMenu { position, items: Rc::new(items) });
    window.refresh();
}

/// Closes the context menu, if one is open. Whether one was.
pub fn close_context_menu(cx: &mut App) -> bool {
    ui(cx).context.take().is_some()
}

/// The rows without a line at the start, at the end or after another line. Pure.
fn tidy(items: Vec<MenuItem>) -> Vec<MenuItem> {
    let mut out: Vec<MenuItem> = Vec::with_capacity(items.len());
    for item in items {
        let line = matches!(item, MenuItem::Separator);
        if line && out.last().is_none_or(|last| matches!(last, MenuItem::Separator)) {
            continue;
        }
        out.push(item);
    }
    if matches!(out.last(), Some(MenuItem::Separator)) {
        out.pop();
    }
    out
}

/// What a right click on an element does: it opens the menu `items` builds, where the pointer is. The press stays
/// with the element (a card's menu does not also open the page's).
pub trait ContextMenuExt: InteractiveElement + Sized {
    fn context_menu(self, items: impl Fn(&mut Window, &mut App) -> Vec<MenuItem> + 'static) -> Self {
        self.on_mouse_down(MouseButton::Right, move |event, window, cx| {
            cx.stop_propagation();
            let items = items(window, cx);
            open_context_menu(event.position, items, window, cx);
        })
    }
}

impl<E: InteractiveElement> ContextMenuExt for E {}

/// The open context menu, drawn over everything else in the window (deferred) and never leaving it (anchored): a
/// glass panel like the other menus. A press outside, Escape or a choice closes it. Put it once at the window's root.
pub fn context_menu_layer(p: &Palette, cx: &mut App) -> Option<AnyElement> {
    let menu = ui(cx).context.clone()?;
    let (hover, danger, muted, keys) = (p.hover, p.danger, p.text_tertiary, p.text_tertiary);
    let rows = menu.items.iter().enumerate().map(|(i, item)| match item {
        MenuItem::Separator => div().mx_1().my(px(3.)).h(px(1.)).bg(p.divider).into_any_element(),
        MenuItem::Action { label, icon, keys: shortcut, checked, danger: red, disabled, run } => {
            let (run, off, red) = (run.clone(), *disabled, *red);
            let ink = if off { muted } else if red { danger } else { p.text };
            h_flex()
                .id(("context-menu", i))
                .h(theme::row_h())
                .px_2()
                .gap_2()
                .items_center()
                .rounded(px(5.))
                .text_sm()
                .text_color(ink)
                .when(!off, |d| d.cursor_pointer().hover(move |s| s.bg(hover)))
                .child(div().w(px(15.)).flex_shrink_0().children(if *checked { Some(L::Check) } else { *icon }.map(|icon| Icon::new(icon).size(px(15.)).text_color(if off || red { ink } else { p.text_secondary }))))
                .child(div().flex_1().min_w_0().whitespace_nowrap().child(label.clone()))
                .children(shortcut.clone().map(|k| div().pl_4().text_xs().text_color(keys).whitespace_nowrap().child(k)))
                .when(!off, |d| {
                    d.on_click(move |_, window, cx| {
                        ui(cx).context = None;
                        run(window, cx);
                        window.refresh();
                    })
                })
                .into_any_element()
        }
    });
    let panel = theme::glass(v_flex(), p, Glass::Menu)
        .id("context-menu")
        .occlude()
        .min_w(px(200.))
        .p_1()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .text_color(p.text)
        .children(rows)
        // (a right click on the menu itself opens nothing under it)
        .on_mouse_down(MouseButton::Right, |_, _, cx| cx.stop_propagation())
        .on_mouse_down_out(|_, window, cx| {
            if close_context_menu(cx) {
                window.refresh();
            }
        });
    Some(deferred(anchored().position(menu.position).snap_to_window_with_margin(px(8.)).child(panel)).priority(3).into_any_element())
}

/// The French edit menu of a text field (an `InputState`, `TextareaState` or `EditorState` entity), for the field's
/// `context_menu`: it opens [`edit_menu`] as a context menu where the pointer is (once gpui-kit is done with the field), in place of gpui-kit's own (English,
/// and native on Windows), and gives gpui-kit an empty menu, which shows nothing.
#[macro_export]
macro_rules! field_menu {
    ($state:expr) => {{
        let state = $state.clone();
        move |menu, window: &mut ::gpui_kit::Window, cx: &mut ::gpui_kit::App| {
            // (called while the field itself is being updated: it is read once that is over)
            let (state, position) = (state.clone(), window.mouse_position());
            window.defer(cx, move |window, cx| {
                let (focus, selected, editable, empty) = {
                    let s = state.read(cx);
                    let can = s.context_menu_capabilities();
                    (::gpui_kit::Focusable::focus_handle(s, cx), can.is_copyable(), can.is_editable(), s.text().len() == 0)
                };
                $crate::controls::open_context_menu(position, $crate::controls::edit_menu(focus, selected, editable, empty), window, cx);
            });
            menu
        }
    }};
}

/// The rows of a text field's menu: cut, copy, paste, select all, sent to the field as its own actions (so its keys
/// and its undo see them the same way).
pub fn edit_menu(focus: FocusHandle, selected: bool, editable: bool, empty: bool) -> Vec<MenuItem> {
    use gpui_kit::component::input::{Copy, Cut, Paste, SelectAll};
    let send = |action: Box<dyn Action>| {
        let focus = focus.clone();
        move |window: &mut Window, cx: &mut App| {
            window.focus(&focus, cx);
            focus.dispatch_action(action.as_ref(), window, cx);
        }
    };
    vec![
        MenuItem::new(tr("Cut"), send(Box::new(Cut))).icon(L::Scissors).keys("Ctrl+X").disabled(!(selected && editable)),
        MenuItem::new(tr("Copy"), send(Box::new(Copy))).icon(L::Copy).keys("Ctrl+C").disabled(!selected),
        MenuItem::new(tr("Paste"), send(Box::new(Paste))).icon(L::ClipboardPaste).keys("Ctrl+V").disabled(!editable),
        MenuItem::separator(),
        MenuItem::new(tr("Select all"), send(Box::new(SelectAll))).keys("Ctrl+A").disabled(empty),
    ]
}

// ---------------------------------------------------------------- slider

const SLIDER_W: f32 = 220.;
const THUMB: f32 = 16.;

/// The position (0..=`max`) under the pointer: `left` and `width` are the slider's box, the thumb's centre travels from
/// half a thumb inside the left edge to half a thumb inside the right one. Pure.
fn slider_position_at(x: f32, left: f32, width: f32, max: u8) -> u8 {
    let run = (width - THUMB).max(1.0);
    (((x - left - THUMB / 2.0) / run).clamp(0.0, 1.0) * f32::from(max)).round() as u8
}

/// What a key does to a slider's value: the arrows move it by one step (by `big` with Shift), Page Up and Page Down by
/// `big`, Home and End go to the ends.
fn slider_key(value: u8, key: &str, shift: bool, max: u8, big: u8) -> Option<u8> {
    let (big, step) = (big.max(1), if shift { big.max(1) } else { 1 });
    match key {
        "left" | "down" => Some(value.saturating_sub(step)),
        "right" | "up" => Some(value.saturating_add(step).min(max)),
        "pagedown" => Some(value.saturating_sub(big)),
        "pageup" => Some(value.saturating_add(big).min(max)),
        "home" => Some(0),
        "end" => Some(max),
        _ => None,
    }
}

struct SliderDrag(&'static str);

struct SliderGhost;
impl Render for SliderGhost {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div()
    }
}

/// A slider over the positions 0..=`max` (each one a step): a thin track filled up to a round thumb. A click puts the
/// thumb there, a drag moves it; while it has the focus the arrows move it by a step, Page Up and Page Down by a tenth,
/// Home and End to the ends. `apply` is called with every new position; show the value beside it.
pub fn slider(id: &'static str, p: &Palette, value: u8, max: u8, apply: impl Fn(u8, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let max = max.max(1);
    let value = value.min(max);
    let frac = f32::from(value) / f32::from(max);
    let focus = focus_of(id, cx);
    let apply = Rc::new(apply);
    let bounds = Rc::new(std::cell::Cell::new(Bounds::<Pixels>::default()));
    let (apply_down, apply_drag, apply_key) = (apply.clone(), apply.clone(), apply);
    let (b_down, b_drag, b_probe) = (bounds.clone(), bounds.clone(), bounds);
    let f_down = focus.clone();
    let accent = p.accent;
    div()
        .id(id)
        .role(Role::Slider)
        .aria_numeric_value(f64::from(value))
        .aria_min_numeric_value(0.)
        .aria_max_numeric_value(f64::from(max))
        .aria_numeric_value_step(1.)
        .relative()
        .w(px(SLIDER_W))
        .h(px(24.))
        .flex_shrink_0()
        .cursor_pointer()
        .rounded(px(12.))
        .border_1()
        .border_color(transparent_black())
        .track_focus(&focus)
        .focus(move |s| s.border_color(accent))
        // (the probe records where the slider is; the mouse events do not carry the element's box)
        .child(canvas(move |b, _, _| b_probe.set(b), |_, _, _, _| {}).absolute().top_0().left_0().size_full())
        .child(
            // the track, filled up to the thumb
            div()
                .absolute()
                .left(px(THUMB / 2.0))
                .right(px(THUMB / 2.0))
                .top(px(10.))
                .h(px(4.))
                .rounded_full()
                .bg(p.switch_track)
                .child(div().h_full().rounded_full().bg(p.accent).w(relative(frac))),
        )
        .child(
            // the thumb's lane is the slider's inner width less one thumb, and the thumb sits at a share of it
            div().absolute().top(px(4.)).left_0().right(px(THUMB)).h(px(THUMB)).child(
                div()
                    .absolute()
                    .top_0()
                    .left(relative(frac))
                    .size(px(THUMB))
                    .rounded_full()
                    // (a white knob, the switch's: a hairline holds its edge on a pale window)
                    .bg(white())
                    .border_1()
                    .border_color(theme::hex8(0x0000001F))
                    .shadow(knob_lift()),
            ),
        )
        .on_mouse_down(MouseButton::Left, move |e, window, cx| {
            window.focus(&f_down, cx);
            let b = b_down.get();
            apply_down(slider_position_at(f32::from(e.position.x), f32::from(b.left()), f32::from(b.size.width), max), cx);
            cx.stop_propagation();
        })
        .on_drag(SliderDrag(id), |_, _, _, cx| cx.new(|_| SliderGhost))
        .on_drag_move(move |e: &DragMoveEvent<SliderDrag>, _, cx| {
            if e.drag(cx).0 == id {
                // the same box as a click uses, so a click and a drag agree on the value under the pointer
                let b = b_drag.get();
                apply_drag(slider_position_at(f32::from(e.event.position.x), f32::from(b.left()), f32::from(b.size.width), max), cx);
            }
        })
        .capture_key_down(move |ev: &KeyDownEvent, _, cx| {
            if let Some(v) = slider_key(value, ev.keystroke.key.as_str(), ev.keystroke.modifiers.shift, max, (max / 10).max(1)) {
                apply_key(v, cx);
                cx.stop_propagation();
            }
        })
        .into_any_element()
}

// ---------------------------------------------------------------- text field, progress, labels

/// A single-line text field around an [`InputState`] (kept by the caller, so the text survives a redraw).
pub fn text_field(p: &Palette, state: &Entity<InputState>) -> AnyElement {
    h_flex()
        .w_full()
        .h(px(32.))
        .px_1()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .border_1()
        .border_color(p.field_edge)
        .child(Input::new(state).appearance(false).cleanable(true).context_menu(crate::field_menu!(state)))
        .into_any_element()
}

/// What a form field says under itself: a hint, or an error (in the danger colour, with its icon).
#[derive(Clone)]
pub enum Note {
    Hint(SharedString),
    Error(SharedString),
}

/// A form field: its label over the control (a press on the label puts the focus in the control, whose focus is
/// `focus`), then a hint or an error under it, if `note` has one.
pub fn field(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, focus: FocusHandle, control: AnyElement, note: Option<Note>) -> AnyElement {
    let note = note.map(|note| match note {
        Note::Hint(text) => div().text_xs().text_color(p.text_secondary).child(text).into_any_element(),
        Note::Error(text) => h_flex().gap_1().text_xs().text_color(p.danger).child(Icon::new(L::CircleAlert).size(px(12.)).flex_shrink_0()).child(text).into_any_element(),
    });
    v_flex()
        .w_full()
        .gap_1()
        .child(
            div()
                .id(id)
                .role(Role::Label)
                .text_sm()
                .font_weight(FontWeight::MEDIUM)
                .cursor_pointer()
                .child(label.into())
                .on_click(move |_, window, cx| window.focus(&focus, cx)),
        )
        .child(control)
        .children(note)
        .into_any_element()
}

/// A single-line text field around `state`, named `name` for assistive technology: its placeholder is the state's;
/// `invalid` draws its edge in the danger colour, `disabled` greys it and refuses the focus. Put it in [`field`] for
/// its label, hint and error.
pub fn text_input(p: &Palette, state: &Entity<InputState>, name: impl Into<SharedString>, invalid: bool, disabled: bool) -> AnyElement {
    h_flex()
        .w_full()
        .h(px(32.))
        .px_1()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .border_1()
        .border_color(if invalid { p.danger } else { p.field_edge })
        .when(disabled, |d| d.opacity(0.5))
        .child(Input::new(state).appearance(false).cleanable(!disabled).disabled(disabled).aria_label(name).context_menu(crate::field_menu!(state)))
        .into_any_element()
}

/// A progress bar named `name` for assistive technology: filled to `value` (0 to 1), or, with None, a stretch that
/// runs along it while the total is unknown (where the system asks for less motion, the bar breathes in place).
pub fn progress_bar(id: impl Into<ElementId>, p: &Palette, value: Option<f32>, name: impl Into<SharedString>) -> AnyElement {
    let track = div().id(id).role(Role::ProgressIndicator).aria_label(name).relative().w_full().h(px(4.)).rounded_full().overflow_hidden().bg(p.switch_track);
    let accent = p.accent;
    match value {
        Some(v) => {
            let v = v.clamp(0., 1.);
            track
                .aria_numeric_value(f64::from(v * 100.))
                .aria_min_numeric_value(0.)
                .aria_max_numeric_value(100.)
                .child(div().h_full().rounded_full().bg(accent).w(relative(v)))
        }
        None if animate() => track.child(
            div()
                .absolute()
                .top_0()
                .h_full()
                .w(relative(0.3))
                .rounded_full()
                .bg(accent)
                .with_animation("run", Animation::new(Duration::from_millis(1400)).repeat().with_easing(ease_in_out), |d, t| d.left(relative(-0.3 + 1.3 * t))),
        ),
        None => track.child(
            div()
                .size_full()
                .rounded_full()
                .bg(accent)
                .with_animation("breathe", Animation::new(Duration::from_millis(1800)).repeat().with_easing(pulsating_between(0.25, 0.7)), |d, t| d.opacity(t)),
        ),
    }
    .into_any_element()
}

/// A small rounded label.
pub fn chip(p: &Palette, label: impl Into<SharedString>) -> AnyElement {
    div().h(px(20.)).px(px(6.)).flex().flex_shrink_0().items_center().rounded(px(6.)).bg(p.secondary_bg).text_xs().font_weight(FontWeight::MEDIUM).text_color(p.text_secondary).whitespace_nowrap().child(label.into()).into_any_element()
}

/// A small label in the accent colour (a count, "new").
pub fn badge(p: &Palette, label: impl Into<SharedString>) -> AnyElement {
    div().h(px(20.)).min_w(px(20.)).px(px(6.)).flex().flex_shrink_0().items_center().justify_center().rounded(px(6.)).bg(p.accent).text_xs().font_weight(FontWeight::MEDIUM).text_color(p.accent_text).whitespace_nowrap().child(label.into()).into_any_element()
}

/// A small label in a tone: neutral (the chip's grey), the accent, or the ink of success, warning or danger on its wash.
pub fn badge_of(p: &Palette, tone: Tone, label: impl Into<SharedString>) -> AnyElement {
    let (bg, ink) = match tone {
        Tone::Neutral => (p.secondary_bg, p.text_secondary),
        Tone::Accent => (p.accent, p.accent_text),
        other => (other.color(p).opacity(0.16), other.color(p)),
    };
    div().h(px(20.)).min_w(px(20.)).px(px(6.)).flex().flex_shrink_0().items_center().justify_center().rounded(px(6.)).bg(bg).text_xs().font_weight(FontWeight::MEDIUM).text_color(ink).whitespace_nowrap().child(label.into()).into_any_element()
}

/// A message inside the page, in a tone (info, success, warning or danger) with its icon: a title, a text, and an
/// optional action at the end, on a strip washed with the tone.
pub fn alert(p: &Palette, tone: Tone, title: impl Into<SharedString>, text: impl Into<SharedString>, action: Option<AnyElement>) -> AnyElement {
    let tint = tone.color(p);
    h_flex()
        .w_full()
        .px_4()
        .py_3()
        .gap_3()
        .items_start()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(tint.opacity(0.14))
        .border_1()
        .border_color(tint.opacity(0.30))
        .child(Icon::new(tone.icon()).size(px(16.)).mt(px(1.)).flex_shrink_0().text_color(tint))
        .child(
            v_flex()
                .flex_1()
                .min_w_0()
                .gap(px(2.))
                .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(title.into()))
                .child(div().text_sm().text_color(p.text_secondary).child(text.into())),
        )
        .children(action.map(|a| div().flex_shrink_0().child(a)))
        .into_any_element()
}

/// A line of information with an icon, on a strip washed with its tone.
pub fn info_bar(p: &Palette, icon: L, text: impl Into<SharedString>, danger: bool) -> AnyElement {
    let tint = if danger { p.danger } else { p.info };
    h_flex()
        .w_full()
        .min_h(px(40.))
        .px_4()
        .py_3()
        .gap_3()
        .items_center()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(tint.opacity(0.14))
        .border_1()
        .border_color(tint.opacity(0.30))
        .child(Icon::new(icon).size(px(16.)).flex_shrink_0().text_color(tint))
        .child(div().text_sm().child(text.into()))
        .into_any_element()
}

/// A note with a title and a line under it, on a strip washed with its tone.
pub fn banner(p: &Palette, icon: L, title: impl Into<SharedString>, text: impl Into<SharedString>, danger: bool) -> AnyElement {
    let tint = if danger { p.danger } else { p.info };
    h_flex()
        .w_full()
        .px_4()
        .py_3()
        .gap_3()
        .items_start()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(tint.opacity(0.14))
        .border_1()
        .border_color(tint.opacity(0.30))
        .child(Icon::new(icon).size(px(16.)).mt(px(1.)).flex_shrink_0().text_color(tint))
        .child(
            v_flex()
                .flex_1()
                .min_w_0()
                .gap(px(2.))
                .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(title.into()))
                .child(div().text_sm().text_color(p.text_secondary).child(text.into())),
        )
        .into_any_element()
}

// ---------------------------------------------------------------- layout pieces: cards, expander, section

/// The narrowest a setting's words (its title and the line under it) are drawn, logical px. Below it the control goes
/// to a line of its own under the words ([`beside`]), as a form does on a narrow page.
pub const WORDS_MIN: f32 = 120.0;

/// A setting's control, placed after its words: it keeps its own width, stays at the right end, and wraps to a line of
/// its own when the row is too narrow for both. It is never wider than the row.
pub fn beside(control: AnyElement) -> Div {
    h_flex().flex_shrink_0().max_w_full().ml_auto().child(control)
}

pub fn card_body(p: &Palette, icon: L, title: SharedString, desc: Option<SharedString>, control: Option<AnyElement>) -> Div {
    h_flex()
        .min_h(px(64.))
        .px_4()
        .py_3()
        .gap_x_4()
        .gap_y_2()
        .items_center()
        .flex_wrap()
        .child(
            // (the picture and the words stay together: it is the control that wraps)
            h_flex()
                .flex_1()
                .min_w(px(WORDS_MIN + 34.))
                .gap_4()
                .items_center()
                .child(Icon::new(icon).size(px(18.)).flex_shrink_0().text_color(p.text))
                .child(
                    v_flex()
                        .flex_1()
                        .min_w_0()
                        .gap_0p5()
                        .child(div().text_sm().child(title))
                        .children(desc.map(|d| div().text_xs().text_color(p.text_secondary).child(d))),
                ),
        )
        .children(control.map(beside))
}

/// The surface of a card.
pub fn shell(p: &Palette) -> Div {
    v_flex().relative().w_full().rounded(theme::radius()).rounded_smoothing(theme::smoothing()).bg(p.tile_bg).border_1().border_color(p.divider).children(theme::sheen(p))
}

/// A card with free content: a padded surface to put a few controls on.
pub fn panel(p: &Palette) -> Div {
    shell(p).p_4().gap_3()
}

/// One setting row: an icon, a title, a line under it, and the control at the right.
pub fn card(p: &Palette, icon: L, title: &str, desc: Option<&str>, control: AnyElement) -> AnyElement {
    shell(p).child(card_body(p, icon, title.to_string().into(), desc.map(|d| d.to_string().into()), Some(control))).into_any_element()
}

/// A card of the page's own: a title, its content, and actions at its foot, on the surface cards wear.
pub fn card_with(p: &Palette, title: impl Into<SharedString>, content: AnyElement, actions: Vec<AnyElement>) -> AnyElement {
    let foot = (!actions.is_empty()).then(|| h_flex().pt_1().gap_2().justify_end().children(actions));
    panel(p).child(div().text_base().font_weight(FontWeight::SEMIBOLD).child(title.into())).child(content).children(foot).into_any_element()
}

/// A card that opens to show `children` (state kept per `key`). The whole header opens and closes it, as in Windows
/// 11's own Settings: a click, or Enter or Space once Tab has reached it; assistive technology reads whether it is
/// open. A control in the header keeps its press to itself.
pub fn expander(key: &'static str, p: &Palette, icon: L, title: &str, desc: Option<&str>, control: Option<AnyElement>, children: impl FnOnce(&mut App) -> Vec<AnyElement>, cx: &mut App) -> AnyElement {
    let open = ui(cx).open.contains(key);
    let (pressed, ring) = (p.pressed, focus_ring(p));
    let chevron = div()
        .size(px(28.))
        .flex()
        .items_center()
        .justify_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .child(Icon::new(if open { L::ChevronUp } else { L::ChevronDown }).size(px(14.)));
    let control = control.map(|c| div().on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation()).child(c));
    let header_control = h_flex().gap_2().items_center().children(control).child(chevron).into_any_element();
    let body = div()
        .id(SharedString::from(format!("exp-head-{key}")))
        .role(Role::Button)
        .aria_expanded(open)
        .aria_label(title.to_string())
        .tab_index(0)
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .cursor_pointer()
        .hover(move |s| s.bg(pressed))
        .on_click(move |_, window, cx| {
            let u = ui(cx);
            if !u.open.remove(key) {
                u.open.insert(key);
            }
            window.refresh();
        })
        .child(card_body(p, icon, title.to_string().into(), desc.map(|d| d.to_string().into()), Some(header_control)));
    let kids = open.then(|| children(cx));
    shell(p).child(body).when_some(kids, |d, kids| d.child(div().h(px(1.)).bg(p.divider)).child(v_flex().py_1().children(kids))).into_any_element()
}

/// A child row inside an expander (no icon, indented under the title).
pub fn sub(p: &Palette, title: &str, desc: Option<&str>, control: AnyElement) -> AnyElement {
    h_flex()
        .min_h(px(48.))
        .pl(px(50.))
        .pr_4()
        .py_2()
        .gap_x_4()
        .gap_y_2()
        .items_center()
        .flex_wrap()
        .child(
            v_flex()
                .flex_1()
                .min_w(px(WORDS_MIN))
                .child(div().text_sm().child(title.to_string()))
                .children(desc.map(|d| div().text_xs().text_color(p.text_secondary).child(d.to_string()))),
        )
        .child(beside(control))
        .into_any_element()
}

/// The title over a group of cards.
pub fn section(p: &Palette, title: &str) -> AnyElement {
    div().pt_5().pb_1().text_xs().font_weight(FontWeight::MEDIUM).text_color(p.text_tertiary).child(title.to_string()).into_any_element()
}

/// A page's title and the line under it.
pub fn page_header(p: &Palette, title: &str, subtitle: &str) -> AnyElement {
    let style = theme::style();
    v_flex()
        .gap_2()
        .pb_3()
        // (30 px at the normal text size, bold and drawn a little tighter, over a line of body text)
        .child(
            // the style's title: its size given at the normal text size, so it follows the text size chosen
            div()
                .text_size(rems(style.title_size / 13. * 0.875))
                .line_height(rems((style.title_size + 6.) / 13. * 0.875))
                .font_weight(FontWeight(style.title_weight))
                .letter_spacing(px(style.title_tracking))
                .child(title.to_string()),
        )
        .child(div().max_w(px(620.)).text_sm().text_color(p.text_secondary).child(subtitle.to_string()))
        .into_any_element()
}

// ---------------------------------------------------------------- dialog

/// A modal dialog over the whole window: a scrim that dims it and takes every press, and a glass card (it blurs the
/// page under it) with a title, a text and its buttons (`actions`, the main one last). Draw it last in the window's
/// root. Escape closes it (the window's root does), and the focus goes back where it was when it closes; give it
/// [`dialog_button`]s, and the focus goes to the first one and the Tab key stays among them.
pub fn dialog(p: &Palette, title: &str, text: &str, actions: Vec<AnyElement>, dismiss: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let body = div().text_sm().text_color(p.text_secondary).child(text.to_string()).into_any_element();
    dialog_with(p, title, body, 420., actions, dismiss)
}

/// A dialog whose body is any element (a list of what is asked, …), at a width of its own.
pub fn dialog_with(p: &Palette, title: &str, body: AnyElement, width: f32, actions: Vec<AnyElement>, dismiss: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    dialog_of(p, Role::Dialog, title, body, width, actions, dismiss)
}

/// A dialog that asks before an action: the focus goes to the safe answer (`cancel`), the destructive one wears the
/// danger colour, and Escape (the window's root) or a press beside the dialog is the safe answer.
#[allow(clippy::too_many_arguments)]
pub fn confirm_dialog(
    p: &Palette,
    title: &str,
    text: &str,
    cancel_label: impl Into<SharedString>,
    confirm_label: impl Into<SharedString>,
    cancel: impl Fn(&mut Window, &mut App) + 'static,
    confirm: impl Fn(&mut Window, &mut App) + 'static,
    cx: &mut App,
) -> AnyElement {
    let cancel = Rc::new(cancel);
    let (on_cancel, on_dismiss) = (cancel.clone(), cancel);
    let actions = vec![
        dialog_button("confirm-cancel", p, ButtonKind::Standard, cancel_label, move |window, cx| on_cancel(window, cx), cx),
        dialog_button("confirm-ok", p, ButtonKind::Danger, confirm_label, confirm, cx),
    ];
    let body = div().text_sm().text_color(p.text_secondary).child(text.to_string()).into_any_element();
    dialog_of(p, Role::AlertDialog, title, body, 420., actions, move |window, cx| on_dismiss(window, cx))
}

fn dialog_of(p: &Palette, role: Role, title: &str, body: AnyElement, width: f32, actions: Vec<AnyElement>, dismiss: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    DIALOG_DRAWN.set(true);
    let card = theme::glass(v_flex(), p, Glass::Menu)
        .id("dialog-card")
        .role(role)
        .aria_modal(true)
        .aria_label(title.to_string())
        .occlude()
        .w(px(width))
        .max_w_full()
        .rounded(theme::radius_dialog()).rounded_smoothing(theme::smoothing())
        .text_color(p.text)
        .child(
            v_flex()
                .p_6()
                .pb_4()
                .gap_2()
                .child(div().text_lg().font_weight(FontWeight::SEMIBOLD).child(title.to_string()))
                .child(body),
        )
        .child(h_flex().px_6().pb_5().pt_2().gap_2().justify_end().children(actions))
        .on_mouse_down_out(move |_, window, cx| dismiss(window, cx));
    deferred(div().id("dialog-scrim").occlude().absolute().top_0().left_0().size_full().flex().items_center().justify_center().p_6().bg(p.scrim).child(card))
        .priority(2)
        .into_any_element()
}

// ---------------------------------------------------------------- tooltip

/// An icon button whose name shows in a tooltip: on hover (GPUI Kit's), and also while the keyboard's focus is on it,
/// after a short delay; Escape hides it until the focus leaves.
pub fn tooltip_button(id: &'static str, p: &Palette, icon: L, tip: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static, window: &Window, cx: &mut App) -> AnyElement {
    let tip: SharedString = tip.into();
    let focus = focus_of(id, cx);
    let focused = focus.is_focused(window);
    let u = ui(cx);
    if !focused && u.tip_hidden == Some(id) {
        u.tip_hidden = None;
    }
    let show = focused && window.last_input_was_keyboard() && u.tip_hidden != Some(id);
    let (hover, ring) = (p.secondary_hover, focus_ring(p));
    let hover_tip = tip.clone();
    let button = div()
        .id(id)
        .track_focus(&focus)
        .role(Role::Button)
        .aria_label(tip.clone())
        .size(px(32.))
        .flex()
        .flex_shrink_0()
        .items_center()
        .justify_center()
        .cursor_pointer()
        .tab_index(0)
        .active(|s| s.opacity(0.8))
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.secondary_bg)
        .border_1()
        .border_color(transparent_black())
        .hover(move |s| s.bg(hover))
        .focus_visible(move |s| s.border_color(ring))
        .tooltip(move |w, cx| Tooltip::new(hover_tip.clone()).build(w, cx))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            if ev.keystroke.key == "escape" && ui(cx).tip_hidden != Some(id) {
                ui(cx).tip_hidden = Some(id);
                window.refresh();
                cx.stop_propagation();
            }
        })
        .child(Icon::new(icon).size(px(16.)).text_color(p.text_secondary))
        .on_click(move |_, window, cx| run(window, cx));
    let mut root = div().relative().child(button);
    if show {
        let panel = theme::glass(div(), p, Glass::Menu)
            .id((id, 1usize))
            .role(Role::Tooltip)
            .aria_label(tip.clone())
            .px_2()
            .py_1()
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .text_xs()
            .text_color(p.text)
            .whitespace_nowrap()
            .child(tip)
            // (shown after half a second of focus)
            .with_animation("tip", Animation::new(Duration::from_millis(800)), |d, t| d.opacity(((t - 0.6) / 0.4).clamp(0., 1.)));
        root = root.child(div().absolute().top(px(36.)).left_0().child(deferred(anchored().snap_to_window_with_margin(px(8.)).child(panel)).priority(1)));
    }
    root.into_any_element()
}

// ---------------------------------------------------------------- island

/// An island: a few controls gathered on glass, resting over the content. It blurs what passes
/// under it; place it yourself (absolute, over a page that scrolls).
pub fn island(p: &Palette, controls: Vec<AnyElement>) -> Div {
    theme::glass(h_flex(), p, Glass::Island).occlude().p_1().gap(px(2.)).items_center().rounded(theme::radius()).rounded_smoothing(theme::smoothing()).text_color(p.text).children(controls)
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{MenuItem, move_in, slider_key, slider_position_at, step, tidy, type_ahead};
    use gpui_kit::SharedString;

    #[test]
    fn tidies_the_lines_of_a_menu() {
        let action = |label: &'static str| MenuItem::new(label, |_, _| {});
        let lines = |items: &[MenuItem]| items.iter().map(|i| matches!(i, MenuItem::Separator)).collect::<Vec<_>>();
        let menu = tidy(vec![MenuItem::separator(), action("a"), MenuItem::separator(), MenuItem::separator(), action("b"), MenuItem::separator()]);
        assert_eq!(lines(&menu), [false, true, false]);
        assert!(tidy(vec![MenuItem::separator(), MenuItem::separator()]).is_empty());
    }

    #[test]
    fn the_keys_step_through_a_row_and_come_round_only_when_asked() {
        assert_eq!(step(0, 4, "down", false, 2), Some(1));
        assert_eq!(step(3, 4, "down", false, 2), Some(3));
        assert_eq!(step(3, 4, "right", true, 2), Some(0));
        assert_eq!(step(0, 4, "left", true, 2), Some(3));
        assert_eq!(step(1, 4, "pagedown", false, 2), Some(3));
        assert_eq!(step(1, 4, "pageup", false, 2), Some(0));
        assert_eq!((step(2, 4, "home", false, 2), step(1, 4, "end", false, 2)), (Some(0), Some(3)));
        assert_eq!(step(9, 4, "up", false, 1), Some(2), "a cursor past the end starts from the last item");
        assert_eq!(step(0, 0, "down", false, 1), None);
        assert_eq!(step(0, 4, "x", false, 1), None);
    }

    #[test]
    fn a_menus_keys_skip_its_lines_and_disabled_rows() {
        let rows = [true, false, false, true, true, false];
        assert_eq!(move_in(&rows, 0, "down"), Some(3));
        assert_eq!(move_in(&rows, 4, "down"), Some(0), "past the last row it comes round");
        assert_eq!(move_in(&rows, 3, "up"), Some(0));
        assert_eq!(move_in(&rows, 0, "up"), Some(4));
        assert_eq!((move_in(&rows, 3, "home"), move_in(&rows, 0, "end")), (Some(0), Some(4)));
        assert_eq!(move_in(&[false, false], 0, "down"), None);
    }

    #[test]
    fn typing_finds_an_item_by_its_first_letters() {
        let labels: Vec<SharedString> = ["Draft", "Deleted", "Published", "draw"].into_iter().map(SharedString::from).collect();
        assert_eq!(type_ahead(&labels, 0, "d"), Some(1), "one letter goes to the next item with it");
        assert_eq!(type_ahead(&labels, 3, "d"), Some(0), "and comes round");
        assert_eq!(type_ahead(&labels, 0, "dd"), Some(1), "the same letter again goes on");
        assert_eq!(type_ahead(&labels, 0, "dra"), Some(0), "several letters start at the item itself");
        assert_eq!(type_ahead(&labels, 1, "draw"), Some(3));
        assert_eq!(type_ahead(&labels, 0, "z"), None);
        assert_eq!(type_ahead(&labels, 0, ""), None);
    }

    #[test]
    fn a_click_and_the_ends_of_a_slider_agree() {
        // the thumb's centre runs from 8 px to width - 8 px
        assert_eq!(slider_position_at(0., 0., 220., 100), 0);
        assert_eq!(slider_position_at(8., 0., 220., 100), 0);
        assert_eq!(slider_position_at(110., 0., 220., 100), 50);
        assert_eq!(slider_position_at(212., 0., 220., 100), 100);
        assert_eq!(slider_position_at(500., 0., 220., 100), 100);
        assert_eq!(slider_position_at(110., 0., 220., 3), 2, "four positions: the middle rounds up");
    }

    #[test]
    fn the_keys_move_a_slider_within_its_ends() {
        assert_eq!(slider_key(5, "right", false, 10, 3), Some(6));
        assert_eq!(slider_key(9, "right", true, 10, 3), Some(10));
        assert_eq!(slider_key(1, "left", true, 10, 3), Some(0));
        assert_eq!(slider_key(4, "home", false, 10, 3), Some(0));
        assert_eq!(slider_key(4, "end", false, 10, 3), Some(10));
        assert_eq!(slider_key(4, "pageup", false, 10, 3), Some(7));
        assert_eq!(slider_key(2, "pagedown", false, 10, 3), Some(0));
        assert_eq!(slider_key(4, "a", false, 10, 3), None);
    }
}
