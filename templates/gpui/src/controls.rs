//! The base controls, drawn by hand on the palette in the Windows 11 Settings manner: switch, buttons, checkbox,
//! radio group, dropdown, menu, slider, text field, tabs, list, toast, alert, badge, cards, expander, dialog. Each is a
//! plain function that returns an element; state lives with the caller (or in [`Ui`] for what only matters to the
//! interface: open popups, open expanders, the toasts on screen).
//!
//! Where gpui-component has the control, it is taken from there and dressed in the palette (`theme::dress_components`):
//! the text fields, the multi-line text, the table, the spinner, the tooltip, the empty state and the separator. The
//! dialog keeps the focus with gpui-base's focus trap.
//!
//! The switch, buttons, cards, expander and slider come from rustyfiles (`rf-app/src/settings_view.rs`, MIT).
// @bodyshell:if !gallery
// (the controls this app does not use yet stay ready: the gallery's Components page shows them all)
#![allow(dead_code)]
// @bodyshell:end

use std::collections::{BTreeSet, HashMap, HashSet};
use std::rc::Rc;
use std::time::{Duration, Instant};

use gpui_kit::assets::IconName as L;
use gpui_kit::base::FocusTrapElement as _;
use gpui_kit::component::empty::{Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle};
use gpui_kit::component::input::{Input, InputState, Textarea, TextareaState};
use gpui_kit::component::live_region::LiveRegion;
use gpui_kit::component::separator::Separator;
use gpui_kit::component::spinner::Spinner;
use gpui_kit::component::table::{DataTable, TableDelegate, TableState};
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::i18n::tr;
use crate::theme::{self, Palette};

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
    /// The toasts on screen, oldest first.
    toasts: Vec<Toast>,
    /// The number the next toast takes.
    next_toast: u64,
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

/// Where a key moves a choice among `count` items: the arrows by one (left and up back, right and down on), Home and
/// End to the ends, Page Up and Page Down by ten. With `wrap`, an arrow at an end goes round to the other. Pure.
fn step_key(current: usize, count: usize, key: &str, wrap: bool) -> Option<usize> {
    let last = count.checked_sub(1)?;
    let current = current.min(last);
    Some(match key {
        "left" | "up" if wrap && current == 0 => last,
        "right" | "down" if wrap && current == last => 0,
        "left" | "up" => current.saturating_sub(1),
        "right" | "down" => (current + 1).min(last),
        "pageup" => current.saturating_sub(10),
        "pagedown" => (current + 10).min(last),
        "home" => 0,
        "end" => last,
        _ => return None,
    })
}

/// The colour a control's border takes while the keyboard's focus is on it (Tab reaches it; a click does not show it).
pub fn focus_ring(p: &Palette) -> Hsla {
    p.text
}

// ---------------------------------------------------------------- switch, checkbox, radio

/// An on / off switch with its state word before it. Tab reaches it, Enter / Space flips it.
pub fn switch(id: impl Into<ElementId>, p: &Palette, on: bool, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    switch_named(id, p, None, on, toggle)
}

/// A switch after its label; a press on the label flips it too.
pub fn labelled_switch(id: &'static str, p: &Palette, label: impl Into<SharedString>, on: bool, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let label: SharedString = label.into();
    let toggle = Rc::new(toggle);
    let by_label = toggle.clone();
    h_flex()
        .gap_4()
        .items_center()
        .child(div().id((id, 1usize)).text_sm().cursor_pointer().child(label.clone()).on_click(move |_, window, cx| by_label(window, cx)))
        .child(switch_named((id, 0usize), p, Some(label), on, move |window, cx| toggle(window, cx)))
        .into_any_element()
}

/// The switch itself; assistive technology reads its `name` and whether it is on.
fn switch_named(id: impl Into<ElementId>, p: &Palette, name: Option<SharedString>, on: bool, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let knob = if on { p.accent_text } else { p.text_secondary };
    let (accent, hover, secondary, ring) = (p.accent, p.hover, p.text_secondary, focus_ring(p));
    let track = h_flex()
        .id(id)
        .w(px(40.))
        .h(px(20.))
        .px(px(3.))
        .items_center()
        .rounded_full()
        .border_1()
        .cursor_pointer()
        .tab_index(0)
        .role(Role::Switch)
        .aria_toggled(if on { Toggled::True } else { Toggled::False })
        .when_some(name, |d, name| d.aria_label(name))
        .when(on, |d| d.bg(accent).border_color(accent).justify_end())
        .when(!on, |d| d.border_color(secondary).hover(move |s| s.bg(hover)))
        .focus_visible(move |s| s.border_color(ring))
        .child(div().size(px(12.)).rounded_full().bg(knob))
        .on_click(move |_, window, cx| toggle(window, cx));
    h_flex()
        .gap_3()
        .items_center()
        .child(div().text_sm().text_color(p.text_secondary).child(if on { tr("On") } else { tr("Off") }))
        .child(track)
        .into_any_element()
}

/// The state of a check box: a group of boxes whose children are partly ticked is mixed.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Check {
    Off,
    On,
    Mixed,
}

impl Check {
    /// The state of a box that stands for `on` of `count` others.
    pub fn of(on: usize, count: usize) -> Self {
        match on {
            0 => Check::Off,
            n if n >= count => Check::On,
            _ => Check::Mixed,
        }
    }
}

/// A check box with its label.
pub fn checkbox(id: impl Into<ElementId>, p: &Palette, checked: bool, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    checkbox_of(id, p, if checked { Check::On } else { Check::Off }, label, toggle)
}

/// A check box that may also be mixed, with its label. The whole row toggles it; Tab reaches it, Space flips it.
pub fn checkbox_of(id: impl Into<ElementId>, p: &Palette, state: Check, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let label: SharedString = label.into();
    let checked = state != Check::Off;
    let mark = match state {
        Check::Mixed => Some(L::Minus),
        Check::On => Some(L::Check),
        Check::Off => None,
    };
    let (accent, hover, secondary, ring) = (p.accent, p.hover, p.text_secondary, focus_ring(p));
    h_flex()
        .id(id)
        .role(Role::CheckBox)
        .aria_label(label.clone())
        .aria_toggled(match state {
            Check::On => Toggled::True,
            Check::Off => Toggled::False,
            Check::Mixed => Toggled::Mixed,
        })
        .gap_2()
        .px_1()
        .items_center()
        .cursor_pointer()
        .tab_index(0)
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .child(
            div()
                .size(px(18.))
                .flex()
                .items_center()
                .justify_center()
                .rounded(px(4.))
                .border_1()
                .when(checked, |d| d.bg(accent).border_color(accent))
                .when(!checked, |d| d.border_color(secondary).hover(move |s| s.bg(hover)))
                .children(mark.map(|m| Icon::new(m).size(px(12.)).text_color(p.accent_text))),
        )
        .child(div().text_sm().child(label))
        .on_click(move |_, window, cx| toggle(window, cx))
        .into_any_element()
}

/// One choice among a few, all in sight. The group is one stop for Tab; the arrows move the choice, and a press picks
/// one.
pub fn radio_group(id: &'static str, p: &Palette, labels: Vec<SharedString>, selected: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let focus = focus_of(id, cx);
    let count = labels.len();
    let pick = Rc::new(pick);
    let by_key = pick.clone();
    let ring = focus_ring(p);
    h_flex()
        .id(id)
        .role(Role::RadioGroup)
        .track_focus(&focus)
        .flex_wrap()
        .gap_4()
        .px_1()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            if let Some(i) = step_key(selected, count, ev.keystroke.key.as_str(), true) {
                by_key(i, window, cx);
                cx.stop_propagation();
            }
        })
        .children(labels.into_iter().enumerate().map(|(i, label)| {
            let (pick, focus) = (pick.clone(), focus.clone());
            radio_face((id, i), p, i == selected, label).when(i == selected, |d| d.aria_active_descendant()).on_click(move |_, window, cx| {
                window.focus(&focus, cx);
                pick(i, window, cx);
            })
        }))
        .into_any_element()
}

/// The look of a radio choice: a round mark and its label.
fn radio_face(id: impl Into<ElementId>, p: &Palette, selected: bool, label: SharedString) -> Stateful<Div> {
    let (accent, hover, secondary) = (p.accent, p.hover, p.text_secondary);
    h_flex()
        .id(id)
        .role(Role::RadioButton)
        .aria_label(label.clone())
        .aria_toggled(if selected { Toggled::True } else { Toggled::False })
        .gap_2()
        .px_1()
        .items_center()
        .cursor_pointer()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(transparent_black())
        .child(
            div()
                .size(px(18.))
                .flex()
                .items_center()
                .justify_center()
                .rounded_full()
                .border_1()
                .when(selected, |d| d.bg(accent).border_color(accent))
                .when(!selected, |d| d.border_color(secondary).hover(move |s| s.bg(hover)))
                .when(selected, |d| d.child(div().size(px(8.)).rounded_full().bg(p.accent_text))),
        )
        .child(div().text_sm().child(label))
}

// ---------------------------------------------------------------- buttons

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum ButtonKind {
    /// The neutral button of a settings row.
    Standard,
    /// The one action a surface is about: filled with the accent.
    Accent,
    /// No fill until the pointer is over it.
    Subtle,
    /// Something that cannot be undone.
    Danger,
}

pub fn button(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    button_of(id, p, ButtonKind::Standard, None, label, run)
}

/// A button of a kind, with an optional icon before its label. Tab reaches it, Enter / Space presses it.
pub fn button_of(id: impl Into<ElementId>, p: &Palette, kind: ButtonKind, icon: Option<L>, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let label: SharedString = label.into();
    let (hover, pressed, ring) = (p.hover, p.pressed, focus_ring(p));
    let base = div()
        .id(id)
        .role(Role::Button)
        .aria_label(label.clone())
        .h(px(32.))
        .px_4()
        .flex()
        .items_center()
        .gap_2()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .text_sm()
        .cursor_pointer()
        .tab_index(0)
        .active(|s| s.opacity(0.8));
    // (the ring is set last: a kind's own border must not hide it)
    let styled = match kind {
        ButtonKind::Standard => base.bg(p.hover).border_color(p.border).hover(move |s| s.bg(pressed)),
        ButtonKind::Accent => base.bg(p.accent).border_color(p.accent).text_color(p.accent_text).hover(|s| s.opacity(0.9)),
        ButtonKind::Subtle => base.border_color(transparent_black()).hover(move |s| s.bg(hover)),
        ButtonKind::Danger => base.bg(p.hover).border_color(p.border).text_color(p.danger).hover(move |s| s.bg(pressed)),
    };
    let icon_color = match kind {
        ButtonKind::Accent => p.accent_text,
        ButtonKind::Danger => p.danger,
        _ => p.text_secondary,
    };
    styled
        .focus_visible(move |s| s.border_color(ring))
        .children(icon.map(|i| Icon::new(i).size(px(14.)).text_color(icon_color)))
        .child(label)
        .on_click(move |_, window, cx| run(window, cx))
        .into_any_element()
}

/// A button that cannot be pressed.
pub fn disabled_button(p: &Palette, label: impl Into<SharedString>) -> AnyElement {
    div()
        .h(px(32.))
        .px_4()
        .flex()
        .items_center()
        .rounded(theme::RADIUS_SM)
        .bg(p.hover)
        .border_1()
        .border_color(p.border)
        .text_sm()
        .text_color(p.text_tertiary)
        .child(label.into())
        .into_any_element()
}

/// A square button with only an icon; its name is its tooltip.
pub fn icon_button(id: impl Into<ElementId>, p: &Palette, icon: L, tip: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let tip: SharedString = tip.into();
    let (pressed, ring) = (p.pressed, focus_ring(p));
    let button = div()
        .id(id)
        .role(Role::Button)
        .aria_label(tip.clone())
        .size(px(32.))
        .flex()
        .items_center()
        .justify_center()
        .cursor_pointer()
        .active(|s| s.opacity(0.8))
        .rounded(theme::RADIUS_SM)
        .bg(p.hover)
        .border_1()
        .border_color(p.border)
        .hover(move |s| s.bg(pressed))
        .focus_visible(move |s| s.border_color(ring))
        .child(Icon::new(icon).size(px(16.)).text_color(p.text_secondary))
        .on_click(move |_, window, cx| run(window, cx));
    with_tooltip(button, tip, cx).into_any_element()
}

// ---------------------------------------------------------------- tooltip

/// How long the focus stays on a control before its tooltip shows, the last fifth fading in (GPUI waits as long under
/// the pointer).
const FOCUS_TIP_DELAY: Duration = Duration::from_millis(600);

/// Gives `control` a tooltip, gpui-component's `Tooltip`: it shows after a short delay when the pointer rests on the
/// control and when the keys bring the focus to it, and Escape hides it. The control takes its focus (a stop of the
/// Tab key) from here, in place of `.tab_index(0)`; its id names that focus, so keep it from one draw to the next.
pub fn with_tooltip(control: Stateful<Div>, text: impl Into<SharedString>, cx: &mut App) -> Stateful<Div> {
    let text: SharedString = text.into();
    let focus = focusable_by_id(&control, cx);
    let owner = focus.downgrade();
    let control = control.relative().track_focus(&focus).tooltip(hover_tip(text.clone(), Some(owner.clone())));
    let shown = {
        let ui = ui(cx);
        ui.by_keys && ui.focused.as_ref() == Some(&owner) && ui.tip_hidden_on.as_ref() != Some(&owner)
    };
    if !shown {
        return control;
    }
    ui(cx).focus_tip_live = true;
    let tip: AnyView = cx.new(|_| Tooltip::new(text)).into();
    let bubble = div().child(tip).with_animation("focus-tip", Animation::new(FOCUS_TIP_DELAY), |bubble, t| bubble.opacity(((t - 0.8) * 5.).clamp(0., 1.)));
    // (under the control, and kept inside the window)
    control.child(div().absolute().top_full().left_0().child(deferred(anchored().snap_to_window_with_margin(px(8.)).child(bubble)).with_priority(4)))
}

/// Takes the focus of a control from here, by its id, in place of `.tab_index(0)`: the same handle from one draw to
/// the next, which `with_tooltip` asks whether the focus is on it. For a control that has a tooltip only at times.
pub fn focusable(control: Stateful<Div>, cx: &mut App) -> Stateful<Div> {
    let focus = focusable_by_id(&control, cx);
    control.track_focus(&focus)
}

fn focusable_by_id(control: &Stateful<Div>, cx: &mut App) -> FocusHandle {
    let id = Element::id(control).expect("a stateful element has an id");
    if let Some(f) = ui(cx).tip_focus.get(&id) {
        return f.clone();
    }
    let f = cx.focus_handle().tab_stop(true);
    ui(cx).tip_focus.insert(id, f.clone());
    f
}

/// The tooltip GPUI shows while the pointer rests on a control that the keys do not reach: `.tooltip(tooltip_on_hover(text))`.
/// Escape hides it.
pub fn tooltip_on_hover(text: impl Into<SharedString>) -> impl Fn(&mut Window, &mut App) -> AnyView + 'static {
    hover_tip(text.into(), None)
}

fn hover_tip(text: SharedString, owner: Option<WeakFocusHandle>) -> impl Fn(&mut Window, &mut App) -> AnyView + 'static {
    move |window, cx| {
        ui(cx).hover_tip_hidden = false;
        let tip = Tooltip::new(text.clone()).build(window, cx);
        cx.new(|_| HoverTip { tip, owner: owner.clone() }).into()
    }
}

/// gpui-component's `Tooltip` under the pointer, gone once Escape is pressed.
struct HoverTip {
    tip: AnyView,
    /// The control's focus, when it has one: while the keys keep the focus there, its tooltip shows already.
    owner: Option<WeakFocusHandle>,
}

impl Render for HoverTip {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let ui = ui(cx);
        if ui.hover_tip_hidden || (ui.focus_tip_live && self.owner.is_some() && ui.focused == self.owner) {
            return div();
        }
        ui.hover_tip_live = true;
        div().child(self.tip.clone())
    }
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

// ---------------------------------------------------------------- dropdown and menu

/// One row of a dropdown list or a menu.
#[derive(Clone)]
pub struct Choice {
    pub label: SharedString,
    pub icon: Option<L>,
    pub selected: bool,
    /// A menu item that is on (a tick before it).
    pub checked: bool,
    /// Shown, but cannot be chosen.
    pub disabled: bool,
    /// The keys that run it elsewhere, shown at the right (the menu does not bind them).
    pub shortcut: Option<SharedString>,
    /// A line between two groups of items, not an item.
    pub separator: bool,
}

impl Choice {
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self { label: label.into(), icon: None, selected: false, checked: false, disabled: false, shortcut: None, separator: false }
    }

    /// A line between two groups of a menu's items.
    pub fn separator() -> Self {
        Self { separator: true, ..Self::new("") }
    }

    pub fn icon(mut self, icon: L) -> Self {
        self.icon = Some(icon);
        self
    }

    pub fn checked(mut self, checked: bool) -> Self {
        self.checked = checked;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn shortcut(mut self, keys: impl Into<SharedString>) -> Self {
        self.shortcut = Some(keys.into());
        self
    }

    fn can_choose(&self) -> bool {
        !self.separator && !self.disabled
    }
}

/// Where a key moves the highlighted row of an open list: the arrows to the next row that can be chosen, Home and End
/// to the first and the last such row; letters to the next row whose label starts with them. Pure.
fn popup_key(choices: &[Choice], current: usize, key: &str, typed: Option<&str>) -> Option<usize> {
    let open: Vec<usize> = (0..choices.len()).filter(|&i| choices[i].can_choose()).collect();
    let (first, last) = (*open.first()?, *open.last()?);
    match key {
        "down" => open.iter().copied().find(|&i| i > current).or(Some(current.clamp(first, last))),
        "up" => open.iter().rev().copied().find(|&i| i < current).or(Some(current.clamp(first, last))),
        "home" | "pageup" => Some(first),
        "end" | "pagedown" => Some(last),
        _ => {
            let letter = typed.filter(|t| t.chars().count() == 1 && !t.trim().is_empty())?.to_lowercase();
            let n = choices.len();
            (1..=n).map(|k| (current + k) % n).find(|&i| choices[i].can_choose() && choices[i].label.to_lowercase().starts_with(&letter))
        }
    }
}

/// A list to choose one value from: the current one on a button, the others in a popup under it. Enter, Space or
/// Alt+Down open it; the arrows and the first letters move in it; Enter chooses; Escape closes it and keeps the value.
pub fn dropdown(id: &'static str, p: &Palette, current: usize, options: Vec<SharedString>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let label = options.get(current).cloned().unwrap_or_default();
    let choices = options.into_iter().enumerate().map(|(i, label)| Choice { selected: i == current, ..Choice::new(label) }).collect();
    let face = h_flex()
        .min_w(px(180.))
        .h(px(32.))
        .pl_3()
        .pr_2()
        .gap_2()
        .items_center()
        .justify_between()
        .rounded(theme::RADIUS_SM)
        .bg(p.hover)
        .border_1()
        .border_color(p.border)
        .text_sm()
        .child(label)
        .child(Icon::new(L::ChevronDown).size(px(14.)).text_color(p.text_secondary));
    with_popup(id, p, face, false, current, choices, pick, cx)
}

/// A button that opens a menu of actions: items with an icon, a tick or their keys, separators, items that cannot be
/// chosen. The arrows move in it, Enter chooses, Escape closes it; the focus stays on the button.
pub fn menu_button(id: &'static str, p: &Palette, label: impl Into<SharedString>, items: Vec<Choice>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let face = h_flex()
        .h(px(32.))
        .px_4()
        .gap_2()
        .items_center()
        .rounded(theme::RADIUS_SM)
        .bg(p.hover)
        .border_1()
        .border_color(p.border)
        .text_sm()
        .child(label.into())
        .child(Icon::new(L::ChevronDown).size(px(14.)).text_color(p.text_secondary));
    let first = items.iter().position(Choice::can_choose).unwrap_or(0);
    with_popup(id, p, face, true, first, items, pick, cx)
}

fn open_popup(key: &SharedString, at: usize, cx: &mut App) {
    let u = ui(cx);
    u.popup = Some(key.clone());
    u.popup_cursor = at;
}

/// `face`, which opens a list of `choices` under it when pressed. The list is drawn over everything else in the window
/// (deferred) and never leaves it (anchored); a press outside, Escape or a choice closes it. The focus stays on the face,
/// which takes the keys of the open list. `start` is the row highlighted when it opens.
#[allow(clippy::too_many_arguments)]
fn with_popup(id: &'static str, p: &Palette, face: Div, menu: bool, start: usize, choices: Vec<Choice>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let key: SharedString = id.into();
    let open = ui(cx).popup.as_ref() == Some(&key);
    let cursor = ui(cx).popup_cursor;
    let (pressed, ring) = (p.pressed, focus_ring(p));
    let pick = Rc::new(pick);
    let choices = Rc::new(choices);
    let (click_key, click_pick, click_choices) = (key.clone(), pick.clone(), choices.clone());
    let (key_key, key_choices) = (key.clone(), choices.clone());
    let face = face
        .id(id)
        .role(if menu { Role::Button } else { Role::ComboBox })
        .aria_expanded(open)
        .cursor_pointer()
        .tab_index(0)
        .hover(move |s| s.bg(pressed))
        .focus_visible(move |s| s.border_color(ring))
        .on_click(move |e, window, cx| {
            let u = ui(cx);
            let was_open = u.popup.as_ref() == Some(&click_key);
            let at = u.popup_cursor;
            if was_open && e.is_keyboard() {
                // Enter or Space in an open list chooses the highlighted row
                ui(cx).popup = None;
                if click_choices.get(at).is_some_and(Choice::can_choose) {
                    click_pick(at, window, cx);
                }
            } else if was_open {
                ui(cx).popup = None;
            } else {
                open_popup(&click_key, start, cx);
            }
            window.refresh();
        })
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            let k = &ev.keystroke;
            let is_open = ui(cx).popup.as_ref() == Some(&key_key);
            if !is_open {
                if k.modifiers.alt && k.key == "down" {
                    open_popup(&key_key, start, cx);
                    window.refresh();
                    cx.stop_propagation();
                }
                return;
            }
            let at = ui(cx).popup_cursor;
            if let Some(to) = popup_key(&key_choices, at, k.key.as_str(), k.key_char.as_deref().filter(|_| !k.modifiers.control && !k.modifiers.alt)) {
                ui(cx).popup_cursor = to;
                window.refresh();
                cx.stop_propagation();
            }
        });
    let mut root = div().relative().child(face);
    if open {
        let (hover, accent) = (p.hover, p.accent);
        let ticks = choices.iter().any(|c| c.checked);
        let rows = choices.iter().cloned().enumerate().map(|(i, c)| {
            if c.separator {
                return div().h(px(1.)).mx_1().my_1().bg(p.divider).into_any_element();
            }
            let pick = pick.clone();
            let enabled = !c.disabled;
            h_flex()
                .id((id, i))
                .role(match (menu, ticks) {
                    (false, _) => Role::ListBoxOption,
                    (true, true) => Role::MenuItemCheckBox,
                    (true, false) => Role::MenuItem,
                })
                .aria_label(c.label.clone())
                .aria_selected(i == cursor)
                .when(menu && ticks, |d| d.aria_toggled(if c.checked { Toggled::True } else { Toggled::False }))
                .relative()
                .h(theme::ROW_H)
                .px_3()
                .gap_2()
                .items_center()
                .rounded(theme::RADIUS_SM)
                .text_sm()
                .when(!enabled, |d| d.text_color(p.text_tertiary))
                .when(enabled, |d| d.cursor_pointer().hover(move |s| s.bg(hover)))
                .when(i == cursor && enabled, |d| d.bg(hover))
                .when(c.selected, |d| d.bg(hover).child(div().absolute().left_0().top(px(8.)).bottom(px(8.)).w(px(3.)).rounded_full().bg(accent)))
                // (a menu with ticks keeps their column, ticked or not)
                .when(ticks, |d| d.child(div().w(px(14.)).flex_shrink_0().when(c.checked, |d| d.child(Icon::new(L::Check).size(px(14.)).text_color(p.text)))))
                .children(c.icon.map(|icon| Icon::new(icon).size(px(14.)).text_color(if enabled { p.text_secondary } else { p.text_tertiary })))
                .child(div().flex_1().child(c.label))
                .children(c.shortcut.map(|keys| div().pl_4().text_xs().text_color(p.text_tertiary).child(keys)))
                .when(enabled, |d| {
                    d.on_click(move |_, window, cx| {
                        ui(cx).popup = None;
                        pick(i, window, cx);
                        window.refresh();
                    })
                })
                .into_any_element()
        });
        let list = v_flex()
            .id((id, usize::MAX))
            .role(if menu { Role::Menu } else { Role::ListBox })
            .occlude()
            .min_w(px(180.))
            // (a long list, such as the installed fonts, scrolls)
            .max_h(px(320.))
            .overflow_y_scroll()
            .p_1()
            .gap_0p5()
            .rounded(theme::RADIUS)
            .bg(p.popup_fill())
            .border_1()
            .border_color(p.border)
            .shadow_lg()
            .text_color(p.text)
            .children(rows)
            .on_mouse_down_out(|_, window, cx| {
                ui(cx).popup = None;
                window.refresh();
            });
        root = root.child(div().absolute().top(px(36.)).left_0().child(deferred(anchored().snap_to_window_with_margin(px(8.)).child(list)).with_priority(1)));
    }
    root.into_any_element()
}

// ---------------------------------------------------------------- slider

const SLIDER_W: f32 = 220.;
const THUMB: f32 = 18.;

/// The position (0..=`max`) under the pointer: `left` and `width` are the slider's box, the thumb's centre travels from
/// half a thumb inside the left edge to half a thumb inside the right one. Pure.
fn slider_position_at(x: f32, left: f32, width: f32, max: u8) -> u8 {
    let run = (width - THUMB).max(1.0);
    (((x - left - THUMB / 2.0) / run).clamp(0.0, 1.0) * f32::from(max)).round() as u8
}

/// What a key does to a slider's value: the arrows move it by one step (by `big` with Shift), Page Up and Page Down by
/// `big`, Home and End go to the ends.
fn slider_key(value: u8, key: &str, shift: bool, max: u8, big: u8) -> Option<u8> {
    let step = if shift { big.max(1) } else { 1 };
    match key {
        "left" | "down" => Some(value.saturating_sub(step)),
        "right" | "up" => Some(value.saturating_add(step).min(max)),
        "pagedown" => Some(value.saturating_sub(big.max(1))),
        "pageup" => Some(value.saturating_add(big.max(1)).min(max)),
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

/// A slider over the positions 0..=`max`: a thin track filled up to a round thumb. A click puts the thumb there, a drag
/// moves it, the arrow keys move it while it has the focus. `apply` is called with every new position.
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
        .relative()
        .w(px(SLIDER_W))
        .h(px(24.))
        .flex_shrink_0()
        .cursor_pointer()
        .rounded(px(12.))
        .border_1()
        .border_color(transparent_black())
        .track_focus(&focus)
        .role(Role::Slider)
        .aria_numeric_value(f64::from(value))
        .aria_min_numeric_value(0.)
        .aria_max_numeric_value(f64::from(max))
        .aria_numeric_value_step(1.)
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
                .bg(p.pressed)
                .child(div().h_full().rounded_full().bg(p.accent).w(relative(frac))),
        )
        .child(
            // the thumb's lane is the slider's inner width less one thumb, and the thumb sits at a share of it
            div().absolute().top(px(3.)).left_0().right(px(THUMB)).h(px(THUMB)).child(
                div()
                    .absolute()
                    .top_0()
                    .left(relative(frac))
                    .size(px(THUMB))
                    .rounded_full()
                    .bg(p.card_bg)
                    .border_1()
                    .border_color(p.border)
                    .child(div().m(px(4.)).size(px(8.)).rounded_full().bg(p.accent)),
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

// ---------------------------------------------------------------- text fields

/// What a field says under it: a hint, or an error in its place.
#[derive(Clone, Default)]
pub enum Note {
    #[default]
    None,
    Hint(SharedString),
    Error(SharedString),
}

/// A single-line text field around an [`InputState`] (kept by the caller, so the text survives a redraw).
pub fn text_field(p: &Palette, state: &Entity<InputState>) -> AnyElement {
    field_box(p, false, false).h(px(32.)).px_1().child(Input::new(state).appearance(false).cleanable(true)).into_any_element()
}

/// A single-line text field under its label, with a hint or an error under it. A press on the label puts the focus in
/// the field; a disabled field shows its text but takes none.
pub fn labelled_text_field(id: &'static str, p: &Palette, label: impl Into<SharedString>, state: &Entity<InputState>, note: Note, disabled: bool) -> AnyElement {
    let label: SharedString = label.into();
    let invalid = matches!(note, Note::Error(_));
    let input = Input::new(state).appearance(false).cleanable(!disabled).disabled(disabled).aria_label(label.clone());
    let control = field_box(p, invalid, disabled).h(px(32.)).px_1().child(input).into_any_element();
    let state = state.clone();
    field_frame(id, p, label, note, control, move |window, cx| state.update(cx, |s, cx| s.focus(window, cx)))
}

/// Several lines of text under a label: the field grows with its text from 2 to 6 lines, then scrolls. The same label,
/// hint and error as [`labelled_text_field`].
pub fn textarea(id: &'static str, p: &Palette, label: impl Into<SharedString>, state: &Entity<TextareaState>, note: Note, disabled: bool) -> AnyElement {
    let label: SharedString = label.into();
    let invalid = matches!(note, Note::Error(_));
    let input = Textarea::new(state).appearance(false).disabled(disabled).aria_label(label.clone());
    let control = field_box(p, invalid, disabled).px_1().py_1().child(input).into_any_element();
    let state = state.clone();
    field_frame(id, p, label, note, control, move |window, cx| state.update(cx, |s, cx| s.focus(window, cx)))
}

/// The frame of a field's input: the danger colour when its text is wrong, no fill when it is disabled.
fn field_box(p: &Palette, invalid: bool, disabled: bool) -> Div {
    h_flex()
        .w_full()
        .items_center()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(if invalid { p.danger } else { p.border })
        .when(!disabled, |d| d.bg(p.tile_bg))
        .when(disabled, |d| d.text_color(p.text_tertiary))
}

/// A field's label over its input and its note under it.
fn field_frame(id: &'static str, p: &Palette, label: SharedString, note: Note, control: AnyElement, focus: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let note = match note {
        Note::None => None,
        Note::Hint(text) => Some(div().text_xs().text_color(p.text_secondary).child(text).into_any_element()),
        Note::Error(text) => Some(h_flex().gap_1().items_center().text_xs().text_color(p.danger).child(Icon::new(L::CircleAlert).size(px(12.))).child(text).into_any_element()),
    };
    v_flex()
        .w_full()
        .gap_1()
        .child(div().id(id).text_sm().cursor_pointer().child(label).on_click(move |_, window, cx| focus(window, cx)))
        .child(control)
        .children(note)
        .into_any_element()
}

// ---------------------------------------------------------------- progress, spinner

/// A progress bar filled to `frac` (0 to 1).
pub fn progress(p: &Palette, frac: f32) -> AnyElement {
    div().w_full().h(px(4.)).rounded_full().bg(p.pressed).child(div().h_full().rounded_full().bg(p.accent).w(relative(frac.clamp(0., 1.)))).into_any_element()
}

/// A progress bar for a task whose total is not known: a short stretch runs along the track. It stands still, in the
/// middle, where the animations are off (`moving`).
pub fn progress_indeterminate(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, moving: bool) -> AnyElement {
    let bar = div().absolute().top_0().h_full().w(relative(0.3)).rounded_full().bg(p.accent);
    let bar = if moving {
        bar.with_animation("run", Animation::new(Duration::from_millis(1400)).repeat().with_easing(ease_in_out), |bar, t| bar.left(relative(t * 1.3 - 0.3)))
            .into_any_element()
    } else {
        bar.left(relative(0.35)).into_any_element()
    };
    div().id(id).role(Role::ProgressIndicator).aria_label(label).relative().w_full().h(px(4.)).overflow_hidden().rounded_full().bg(p.pressed).child(bar).into_any_element()
}

/// Something going on for a time nobody knows: a turning ring, its label beside it for everyone and for assistive
/// technology. It stands still where the animations are off (`moving`). gpui-component's `Spinner`.
pub fn spinner(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, moving: bool) -> AnyElement {
    let label: SharedString = label.into();
    let ring = if moving { Spinner::new().color(p.accent).into_any_element() } else { Icon::new(L::LoaderCircle).size(px(16.)).text_color(p.accent).into_any_element() };
    h_flex()
        .id(id)
        .role(Role::ProgressIndicator)
        .aria_label(label.clone())
        .gap_2()
        .items_center()
        .child(ring)
        .child(div().text_sm().text_color(p.text_secondary).child(label))
        .into_any_element()
}

// ---------------------------------------------------------------- labels, badges, alerts

/// A small rounded label.
pub fn chip(p: &Palette, label: impl Into<SharedString>) -> AnyElement {
    div().h(px(24.)).px_2p5().flex().items_center().rounded_full().bg(p.hover).border_1().border_color(p.border).text_xs().child(label.into()).into_any_element()
}

/// The colour of a badge.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Tone {
    Neutral,
    Accent,
    Success,
    Warning,
    Danger,
}

/// A small label in the accent colour (a count, "new").
pub fn badge(p: &Palette, label: impl Into<SharedString>) -> AnyElement {
    badge_of(p, Tone::Accent, label)
}

/// A small label or count in a tone: neutral on the surface, the others filled with their colour.
pub fn badge_of(p: &Palette, tone: Tone, label: impl Into<SharedString>) -> AnyElement {
    let fill = match tone {
        Tone::Neutral => None,
        Tone::Accent => Some(p.accent),
        Tone::Success => Some(p.success),
        Tone::Warning => Some(p.warning),
        Tone::Danger => Some(p.danger),
    };
    let base = div().h(px(20.)).px_2().flex().items_center().rounded_full().text_xs().child(label.into());
    match fill {
        // (the accent's text colour reads on every filled tone: white on the light palette, near black on the dark ones)
        Some(fill) => base.bg(fill).text_color(p.accent_text),
        None => base.bg(p.hover).border_1().border_color(p.border).text_color(p.text),
    }
    .into_any_element()
}

/// What a message tells: each kind has its colour and its icon.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Severity {
    Info,
    Success,
    Warning,
    Error,
}

impl Severity {
    pub fn color(self, p: &Palette) -> Hsla {
        match self {
            Severity::Info => p.accent,
            Severity::Success => p.success,
            Severity::Warning => p.warning,
            Severity::Error => p.danger,
        }
    }

    pub fn icon(self) -> L {
        match self {
            Severity::Info => L::Info,
            Severity::Success => L::CircleCheck,
            Severity::Warning => L::TriangleAlert,
            Severity::Error => L::CircleX,
        }
    }
}

/// A line of information with an icon, on a tinted strip (Fluent's InfoBar).
pub fn info_bar(p: &Palette, icon: L, text: impl Into<SharedString>, danger: bool) -> AnyElement {
    let tint = if danger { p.danger } else { p.accent };
    h_flex()
        .w_full()
        .min_h(px(40.))
        .px_3()
        .py_2()
        .gap_3()
        .items_center()
        .rounded(theme::RADIUS_SM)
        .bg(tint.opacity(0.12))
        .border_1()
        .border_color(tint.opacity(0.35))
        .child(Icon::new(icon).size(px(16.)).flex_shrink_0().text_color(tint))
        .child(div().text_sm().child(text.into()))
        .into_any_element()
}

/// A message inside the page, on a strip tinted with its kind's colour: its icon, an optional title, its text and an
/// optional action at the right.
pub fn alert(p: &Palette, kind: Severity, title: Option<SharedString>, text: impl Into<SharedString>, action: Option<AnyElement>) -> AnyElement {
    let tint = kind.color(p);
    h_flex()
        .w_full()
        .min_h(px(48.))
        .px_3()
        .py_2()
        .gap_3()
        .items_center()
        .flex_wrap()
        .rounded(theme::RADIUS_SM)
        .bg(tint.opacity(0.12))
        .border_1()
        .border_color(tint.opacity(0.35))
        .child(Icon::new(kind.icon()).size(px(16.)).flex_shrink_0().text_color(tint))
        .child(
            v_flex()
                .flex_1()
                .min_w(px(WORDS_MIN))
                .gap_0p5()
                .children(title.map(|t| div().text_sm().font_weight(FontWeight::SEMIBOLD).child(t)))
                .child(div().text_sm().child(text.into())),
        )
        .children(action)
        .into_any_element()
}

// ---------------------------------------------------------------- separator, empty state

/// A line between two groups, across (`vertical` false) or upright; an upright one takes its parent's height.
/// gpui-component's `Separator`, in the palette's divider colour.
pub fn separator(p: &Palette, vertical: bool) -> AnyElement {
    if vertical { Separator::vertical() } else { Separator::horizontal() }.color(p.divider).into_any_element()
}

/// What a page shows while it has nothing yet: an icon, a title, a line of text and an optional action.
/// gpui-component's `Empty`.
pub fn empty_state(p: &Palette, icon: L, title: impl Into<SharedString>, text: impl Into<SharedString>, action: Option<AnyElement>) -> AnyElement {
    let header = EmptyHeader::new()
        .media(EmptyMedia::new().child(Icon::new(icon).size(px(20.)).text_color(p.text_secondary)))
        .title(EmptyTitle::new().child(title.into()))
        .description(EmptyDescription::new().child(text.into()));
    Empty::new().w_full().header(header).when_some(action, |e, action| e.content(EmptyContent::new().child(action))).into_any_element()
}

// ---------------------------------------------------------------- tabs

/// A row of tabs over the panels of one page; the open one is marked with the accent. The row is one stop for Tab; the
/// arrows go to the tab before or after (round at the ends), Home and End to the first and the last.
pub fn tabs(id: &'static str, p: &Palette, labels: Vec<SharedString>, selected: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let focus = focus_of(id, cx);
    let count = labels.len();
    let pick = Rc::new(pick);
    let by_key = pick.clone();
    let (ring, hover, accent) = (focus_ring(p), p.hover, p.accent);
    let tabs = labels.into_iter().enumerate().map(|(i, label)| {
        let (pick, focus) = (pick.clone(), focus.clone());
        let open = i == selected;
        div()
            .id((id, i))
            .role(Role::Tab)
            .aria_label(label.clone())
            .aria_selected(open)
            .aria_position_in_set(i + 1)
            .aria_size_of_set(count)
            .when(open, |d| d.aria_active_descendant())
            .relative()
            .h(px(36.))
            .px_3()
            .flex()
            .items_center()
            .rounded(theme::RADIUS_SM)
            .text_sm()
            .cursor_pointer()
            .text_color(if open { p.text } else { p.text_secondary })
            .when(open, |d| d.font_weight(FontWeight::SEMIBOLD))
            .hover(move |s| s.bg(hover))
            .child(label)
            // the open tab's mark: a short accent bar under its label, as in Fluent's SelectorBar
            .child(div().absolute().bottom(px(2.)).left(px(12.)).right(px(12.)).h(px(3.)).rounded_full().when(open, |d| d.bg(accent)))
            .on_click(move |_, window, cx| {
                window.focus(&focus, cx);
                pick(i, window, cx);
            })
    });
    h_flex()
        .id(id)
        .role(Role::TabList)
        .track_focus(&focus)
        .gap_1()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            if let Some(i) = step_key(selected, count, ev.keystroke.key.as_str(), true).filter(|_| !ev.keystroke.key.starts_with("page")) {
                by_key(i, window, cx);
                cx.stop_propagation();
            }
        })
        .children(tabs)
        .into_any_element()
}

// ---------------------------------------------------------------- list

/// What a [`list`] has selected, and its cursor: the row the keys move from. Kept by the caller.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct ListSelection {
    pub selected: BTreeSet<usize>,
    pub cursor: usize,
    /// Where a range chosen with Shift starts.
    anchor: usize,
    /// The letters typed in a row, to go to the row that starts with them.
    typed: String,
    typed_at: Option<Instant>,
}

/// What a key or a press did to a list.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ListOutcome {
    Nothing,
    Changed,
    /// Enter or a double press: open this row.
    Open(usize),
}

/// How long the letters typed in a row keep adding up.
const TYPE_AHEAD: Duration = Duration::from_millis(900);

impl ListSelection {
    /// Only row `i` selected, the cursor on it.
    pub fn single(i: usize) -> Self {
        Self { selected: BTreeSet::from([i]), cursor: i, anchor: i, ..Default::default() }
    }

    fn select_range(&mut self, to: usize) {
        let (a, b) = (self.anchor.min(to), self.anchor.max(to));
        self.selected = (a..=b).collect();
    }

    /// A press on row `i`: alone, it selects only that row; with Ctrl (Cmd on macOS) it adds or takes away the row;
    /// with Shift it selects the rows from the last one pressed.
    pub fn press(&mut self, i: usize, ctrl: bool, shift: bool) {
        self.cursor = i;
        if shift {
            self.select_range(i);
        } else if ctrl {
            if !self.selected.remove(&i) {
                self.selected.insert(i);
            }
            self.anchor = i;
        } else {
            *self = Self::single(i);
        }
    }

    /// A key while the list has the focus: the arrows, Page Up and Down, Home and End move the cursor and select its
    /// row (with Shift, the rows from the anchor; with Ctrl, the cursor moves alone and Space adds its row); Ctrl+A
    /// selects all; Enter opens; letters go to the next row whose text starts with them. `labels` are the rows' texts.
    pub fn key(&mut self, key: &str, typed: Option<&str>, ctrl: bool, shift: bool, labels: &[SharedString], now: Instant) -> ListOutcome {
        let count = labels.len();
        if count == 0 {
            return ListOutcome::Nothing;
        }
        let before = self.clone();
        if let Some(to) = step_key(self.cursor, count, key, false) {
            self.cursor = to;
            if shift {
                self.select_range(to);
            } else if !ctrl {
                *self = Self::single(to);
            }
        } else if key == "enter" {
            return ListOutcome::Open(self.cursor.min(count - 1));
        } else if key == "space" && ctrl {
            self.press(self.cursor, true, false);
        } else if key == "space" {
            *self = Self::single(self.cursor);
        } else if key == "a" && ctrl {
            self.selected = (0..count).collect();
        } else if let Some(text) = typed.filter(|t| !ctrl && t.chars().all(|c| !c.is_control()) && !t.trim().is_empty()) {
            let fresh = self.typed_at.is_none_or(|at| now.duration_since(at) > TYPE_AHEAD);
            if fresh {
                self.typed.clear();
            }
            self.typed.push_str(&text.to_lowercase());
            self.typed_at = Some(now);
            // a first letter looks from the row after the cursor (pressing it again goes on to the next such row);
            // more letters keep the row they already matched when it still does
            let start = if self.typed.chars().count() == 1 { self.cursor + 1 } else { self.cursor };
            let found = (0..count).map(|k| (start + k) % count).find(|&i| labels[i].to_lowercase().starts_with(&self.typed));
            if let Some(i) = found {
                let typed = std::mem::take(&mut self.typed);
                *self = Self { typed, typed_at: self.typed_at, ..Self::single(i) };
            }
        } else {
            return ListOutcome::Nothing;
        }
        // (the letters typed are kept even when no row starts with them: only a move of the cursor or the selection counts)
        if (&self.selected, self.cursor) == (&before.selected, before.cursor) { ListOutcome::Nothing } else { ListOutcome::Changed }
    }
}

/// A list of rows, one or several selected (in the accent, as the navigation pane marks its page). It is one stop for
/// Tab: the keys of [`ListSelection::key`] move in it, a press selects (Ctrl and Shift add), Enter or a double press
/// opens a row. `change` gets the new selection, `open` the row to open.
#[allow(clippy::too_many_arguments)]
pub fn list(
    id: &'static str,
    p: &Palette,
    name: impl Into<SharedString>,
    labels: Vec<SharedString>,
    sel: &ListSelection,
    change: impl Fn(ListSelection, &mut Window, &mut App) + 'static,
    open: impl Fn(usize, &mut Window, &mut App) + 'static,
    window: &Window,
    cx: &mut App,
) -> AnyElement {
    let focus = focus_of(id, cx);
    let scroll = scroll_of(id, cx);
    let focused = focus.is_focused(window);
    let (change, open) = (Rc::new(change), Rc::new(open));
    let labels: Rc<[SharedString]> = labels.into();
    let (hover, selection, ring, cursor_ring) = (p.hover, p.selection, focus_ring(p), p.selection_border);
    let rows = labels.iter().enumerate().map(|(i, label)| {
        let on = sel.selected.contains(&i);
        let at_cursor = i == sel.cursor;
        let (change, open, focus, base) = (change.clone(), open.clone(), focus.clone(), sel.clone());
        div()
            .id((id, i))
            .role(Role::ListBoxOption)
            .aria_label(label.clone())
            .aria_selected(on)
            .when(at_cursor, |d| d.aria_active_descendant())
            .relative()
            .flex_shrink_0()
            .h(theme::ROW_H)
            .px_3()
            .flex()
            .items_center()
            .rounded(theme::RADIUS_SM)
            .border_1()
            .border_color(if at_cursor && focused { cursor_ring } else { transparent_black() })
            .text_sm()
            .cursor_pointer()
            .when(on, |d| d.bg(selection))
            .hover(move |s| s.bg(hover))
            .child(theme::selection_pill(p, on))
            .child(label.clone())
            .on_click(move |e, window, cx| {
                window.focus(&focus, cx);
                if e.click_count() >= 2 {
                    open(i, window, cx);
                    return;
                }
                let mut next = base.clone();
                let m = e.modifiers();
                next.press(i, m.secondary(cx), m.shift);
                change(next, window, cx);
            })
    });
    let rows: Vec<_> = rows.collect();
    let (key_sel, key_labels, key_scroll) = (sel.clone(), labels.clone(), scroll.clone());
    v_flex()
        .id(id)
        .role(Role::ListBox)
        .aria_label(name)
        .track_focus(&focus)
        .track_scroll(&scroll)
        .overflow_y_scroll()
        .w_full()
        .max_h(px(220.))
        .p_1()
        .gap_0p5()
        .rounded(theme::RADIUS)
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.border)
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            let k = &ev.keystroke;
            let mut next = key_sel.clone();
            match next.key(k.key.as_str(), k.key_char.as_deref(), k.modifiers.secondary(cx), k.modifiers.shift, &key_labels, Instant::now()) {
                ListOutcome::Nothing => return,
                ListOutcome::Open(i) => open(i, window, cx),
                ListOutcome::Changed => {
                    key_scroll.scroll_to_item(next.cursor);
                    change(next, window, cx);
                }
            }
            cx.stop_propagation();
        })
        .children(rows)
        .into_any_element()
}

// ---------------------------------------------------------------- table

/// Rows and columns under a header that stays in sight while they scroll: a press on a sortable column's header sorts
/// by it, a press or the arrows select a row, a double press opens it. gpui-component's `DataTable`, its rows and cells
/// given by the delegate `D` (the gallery's `FilesTable` is one), its colours by the palette.
pub fn table<D: TableDelegate>(state: &Entity<TableState<D>>, name: impl Into<SharedString>) -> AnyElement {
    DataTable::new(state).accessibility_label(name).stripe(false).bordered(true).into_any_element()
}

// ---------------------------------------------------------------- toast

/// A notification that goes away by itself, at the bottom right of the window ([`toast`]).
#[derive(Clone)]
pub struct Toast {
    id: u64,
    kind: Severity,
    title: Option<SharedString>,
    text: SharedString,
    action: Option<(SharedString, Rc<dyn Fn(&mut Window, &mut App)>)>,
    /// When it goes, unless the pointer is on it.
    until: Instant,
    hovered: bool,
}

impl Toast {
    pub fn new(kind: Severity, text: impl Into<SharedString>) -> Self {
        Self { id: 0, kind, title: None, text: text.into(), action: None, until: Instant::now(), hovered: false }
    }

    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = Some(title.into());
        self
    }

    /// A button in the toast; pressing it runs `run` and closes the toast.
    pub fn action(mut self, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.action = Some((label.into(), Rc::new(run)));
        self
    }
}

/// How long a toast stays, and how long after the pointer leaves it.
const TOAST_FOR: Duration = Duration::from_secs(5);
const TOAST_AFTER_HOVER: Duration = Duration::from_secs(2);
/// The most toasts on screen at once: a new one pushes the oldest out.
const TOASTS_MAX: usize = 4;

/// Shows a toast. It never takes the focus, assistive technology reads it, and it goes after a few seconds: later while
/// the pointer is on it.
pub fn toast(toast: Toast, cx: &mut App) {
    let u = ui(cx);
    u.next_toast += 1;
    let id = u.next_toast;
    u.toasts.push(Toast { id, until: Instant::now() + TOAST_FOR, ..toast });
    if u.toasts.len() > TOASTS_MAX {
        u.toasts.remove(0);
    }
    cx.refresh_windows();
    // its clock: it looks four times a second whether the toast is due
    cx.spawn(async move |cx| {
        loop {
            cx.background_executor().timer(Duration::from_millis(250)).await;
            let (gone, removed) = cx.update(|cx| {
                let toasts = &mut ui(cx).toasts;
                match toasts.iter().position(|t| t.id == id) {
                    None => (true, false),
                    Some(i) if !toasts[i].hovered && Instant::now() >= toasts[i].until => {
                        toasts.remove(i);
                        (true, true)
                    }
                    Some(_) => (false, false),
                }
            });
            if removed {
                cx.update(|cx| cx.refresh_windows());
            }
            if gone {
                break;
            }
        }
    })
    .detach();
}

fn close_toast(id: u64, window: &mut Window, cx: &mut App) {
    ui(cx).toasts.retain(|t| t.id != id);
    window.refresh();
}

/// The toasts on screen, stacked at the bottom right over everything else; none when there are none. Draw it last in
/// the window's root.
pub fn toast_layer(p: &Palette, cx: &mut App) -> Option<AnyElement> {
    let toasts = ui(cx).toasts.clone();
    if toasts.is_empty() {
        return None;
    }
    let cards = toasts.into_iter().map(|t| {
        let tint = t.kind.color(p);
        let id = t.id;
        // (what assistive technology reads: the title and the text, in a polite live region)
        let said: SharedString = match &t.title {
            Some(title) => format!("{title}. {}", t.text).into(),
            None => t.text.clone(),
        };
        let action = t.action.clone().map(|(label, run)| {
            let hover = p.hover;
            div()
                .id(("toast-action", id))
                .role(Role::Button)
                .aria_label(label.clone())
                .h(px(28.))
                .px_3()
                .flex()
                .items_center()
                .rounded(theme::RADIUS_SM)
                .border_1()
                .border_color(p.border)
                .text_sm()
                .cursor_pointer()
                .hover(move |s| s.bg(hover))
                .child(label)
                .on_click(move |_, window, cx| {
                    run(window, cx);
                    close_toast(id, window, cx);
                })
        });
        let pressed = p.pressed;
        let close = div()
            .id(("toast-close", id))
            .role(Role::Button)
            .aria_label(tr("Close"))
            .size(px(24.))
            .flex()
            .flex_shrink_0()
            .items_center()
            .justify_center()
            .rounded(theme::RADIUS_SM)
            .cursor_pointer()
            .hover(move |s| s.bg(pressed))
            .child(Icon::new(L::Close).size(px(12.)).text_color(p.text_secondary))
            .on_click(move |_, window, cx| close_toast(id, window, cx));
        h_flex()
            .id(("toast", id))
            .occlude()
            .w_full()
            .p_3()
            .gap_3()
            .items_start()
            .rounded(theme::RADIUS)
            .bg(p.popup_fill())
            .border_1()
            .border_color(p.border)
            .shadow_lg()
            .text_color(p.text)
            .on_hover(move |hovered: &bool, window, cx| {
                if let Some(t) = ui(cx).toasts.iter_mut().find(|t| t.id == id) {
                    t.hovered = *hovered;
                    if !*hovered {
                        t.until = Instant::now() + TOAST_AFTER_HOVER;
                    }
                }
                window.refresh();
            })
            .child(Icon::new(t.kind.icon()).size(px(16.)).flex_shrink_0().mt(px(2.)).text_color(tint))
            .child(
                v_flex()
                    .flex_1()
                    .min_w_0()
                    .gap_1()
                    .children(t.title.clone().map(|title| div().text_sm().font_weight(FontWeight::SEMIBOLD).child(title)))
                    .child(div().text_sm().text_color(p.text_secondary).child(t.text.clone()))
                    .children(action.map(|a| h_flex().pt_1().child(a)))
                    .child(LiveRegion::new(("toast-said", id), said).absolute().size_0().overflow_hidden()),
            )
            .child(close)
    });
    Some(deferred(div().absolute().right(px(16.)).bottom(px(16.)).w(px(360.)).max_w_full().flex().flex_col().gap_2().children(cards)).with_priority(3).into_any_element())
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
    v_flex().w_full().rounded(theme::RADIUS).bg(p.hover).border_1().border_color(p.border)
}

/// A card with free content: a padded surface to put a few controls on.
pub fn panel(p: &Palette) -> Div {
    shell(p).p_4().gap_3()
}

/// One setting row: an icon, a title, a line under it, and the control at the right.
pub fn card(p: &Palette, icon: L, title: &str, desc: Option<&str>, control: AnyElement) -> AnyElement {
    shell(p).child(card_body(p, icon, title.to_string().into(), desc.map(|d| d.to_string().into()), Some(control))).into_any_element()
}

/// A card that opens to show `children` (state kept per `key`). The whole header opens and closes it, as in Windows
/// 11's own Settings; a control in the header keeps its press to itself.
pub fn expander(key: &'static str, p: &Palette, icon: L, title: &str, desc: Option<&str>, control: Option<AnyElement>, children: impl FnOnce(&mut App) -> Vec<AnyElement>, cx: &mut App) -> AnyElement {
    let open = ui(cx).open.contains(key);
    let pressed = p.pressed;
    let chevron = div()
        .size(px(28.))
        .flex()
        .items_center()
        .justify_center()
        .rounded(theme::RADIUS_SM)
        .child(Icon::new(if open { L::ChevronUp } else { L::ChevronDown }).size(px(14.)));
    let control = control.map(|c| div().on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation()).child(c));
    let header_control = h_flex().gap_2().items_center().children(control).child(chevron).into_any_element();
    let ring = focus_ring(p);
    // (Tab reaches the header, Enter or Space opens and closes it, and assistive technology hears whether it is open)
    let body = div()
        .id(SharedString::from(format!("exp-head-{key}")))
        .role(Role::Button)
        .aria_label(title.to_string())
        .aria_expanded(open)
        .tab_index(0)
        .rounded(theme::RADIUS)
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
    div().pt_5().pb_1().text_sm().font_weight(FontWeight::SEMIBOLD).text_color(p.text).child(title.to_string()).into_any_element()
}

/// A page's title and the line under it.
pub fn page_header(p: &Palette, title: &str, subtitle: &str) -> AnyElement {
    v_flex()
        .gap_1()
        .pb_2()
        .child(div().text_2xl().font_weight(FontWeight::SEMIBOLD).child(title.to_string()))
        .child(div().text_sm().text_color(p.text_secondary).child(subtitle.to_string()))
        .into_any_element()
}

// ---------------------------------------------------------------- dialog

/// The dialog on screen: the focus trap around its card, and what had the focus before it opened.
struct DialogFocus {
    trap: FocusHandle,
    back: Option<WeakFocusHandle>,
    /// Whether the focus has gone into it yet (`end_frame`).
    entered: bool,
}

/// A modal dialog over the whole window: a scrim that takes every press, and a card with a title, a text and its
/// buttons (`actions`, the main one last). Draw it last in the window's root, one at a time, between `begin_frame` and
/// `end_frame`: it takes the focus on its first button, Tab and Shift+Tab go round its buttons without leaving it,
/// and once it closes the focus goes back to what had it (gpui-base's focus trap, run by the window's `Root`).
pub fn dialog(p: &Palette, title: &str, text: &str, actions: Vec<AnyElement>, dismiss: impl Fn(&mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    ui(cx).dialog_drawn = true;
    let trap = match ui(cx).dialog.as_ref() {
        Some(dialog) => dialog.trap.clone(),
        None => {
            let trap = cx.focus_handle();
            ui(cx).dialog = Some(DialogFocus { trap: trap.clone(), back: None, entered: false });
            trap
        }
    };
    let card = v_flex()
        .id("dialog-card")
        .role(Role::Dialog)
        .aria_label(title.to_string())
        .occlude()
        .w(px(420.))
        .max_w_full()
        .rounded(theme::RADIUS)
        .bg(p.popup_fill())
        .border_1()
        .border_color(p.border)
        .shadow_lg()
        .text_color(p.text)
        .child(
            v_flex()
                .p_6()
                .gap_3()
                .child(div().text_xl().font_weight(FontWeight::SEMIBOLD).child(title.to_string()))
                .child(div().text_sm().text_color(p.text_secondary).child(text.to_string())),
        )
        .child(div().h(px(1.)).bg(p.divider))
        .child(h_flex().p_4().gap_2().justify_end().children(actions))
        .on_mouse_down_out(move |_, window, cx| dismiss(window, cx))
        .focus_trap("dialog-trap", &trap);
    deferred(div().id("dialog-scrim").occlude().absolute().top_0().left_0().size_full().flex().items_center().justify_center().p_6().bg(theme::hexa(0x000000, 0.45)).child(card))
        .with_priority(2)
        .into_any_element()
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{Check, Choice, ListOutcome, ListSelection, popup_key, slider_key, slider_position_at, step_key};
    use gpui_kit::SharedString;
    use std::collections::BTreeSet;
    use std::time::{Duration, Instant};

    #[test]
    fn the_arrows_move_a_choice_and_wrap_only_when_asked() {
        assert_eq!(step_key(0, 3, "right", true), Some(1));
        assert_eq!(step_key(2, 3, "right", true), Some(0), "tabs and radios go round");
        assert_eq!(step_key(0, 3, "left", true), Some(2));
        assert_eq!(step_key(2, 3, "down", false), Some(2), "a list stops at its end");
        assert_eq!(step_key(1, 30, "pagedown", false), Some(11));
        assert_eq!(step_key(5, 30, "end", false), Some(29));
        assert_eq!(step_key(5, 30, "home", false), Some(0));
        assert_eq!(step_key(0, 0, "down", false), None);
        assert_eq!(step_key(0, 3, "x", false), None);
    }

    #[test]
    fn the_keys_of_an_open_menu_pass_over_separators_and_disabled_items() {
        let items = [Choice::new("Copy"), Choice::separator(), Choice::new("Cut").disabled(true), Choice::new("Paste"), Choice::new("Print")];
        assert_eq!(popup_key(&items, 0, "down", None), Some(3));
        assert_eq!(popup_key(&items, 3, "up", None), Some(0));
        assert_eq!(popup_key(&items, 0, "up", None), Some(0), "the first item stays the first");
        assert_eq!(popup_key(&items, 0, "end", None), Some(4));
        assert_eq!(popup_key(&items, 0, "p", Some("p")), Some(3), "a letter goes to the next item that starts with it");
        assert_eq!(popup_key(&items, 3, "p", Some("P")), Some(4));
        assert_eq!(popup_key(&items, 0, "c", Some("c")), Some(0), "Cut cannot be chosen: back round to Copy");
        assert_eq!(popup_key(&items, 0, "escape", None), None);
    }

    #[test]
    fn a_group_box_is_mixed_while_some_of_its_boxes_are_ticked() {
        assert_eq!(Check::of(0, 3), Check::Off);
        assert_eq!(Check::of(2, 3), Check::Mixed);
        assert_eq!(Check::of(3, 3), Check::On);
    }

    fn labels() -> Vec<SharedString> {
        ["Apple", "Banana", "Blueberry", "Cherry", "Date"].into_iter().map(SharedString::from).collect()
    }

    #[test]
    fn a_list_moves_selects_and_opens_with_the_keys() {
        let (l, now) = (labels(), Instant::now());
        let mut s = ListSelection::single(0);
        assert_eq!(s.key("down", None, false, false, &l, now), ListOutcome::Changed);
        assert_eq!((s.cursor, s.selected.clone()), (1, BTreeSet::from([1])));
        assert_eq!(s.key("down", None, false, true, &l, now), ListOutcome::Changed, "Shift widens the selection");
        assert_eq!(s.selected, BTreeSet::from([1, 2]));
        s.key("end", None, true, false, &l, now);
        assert_eq!((s.cursor, s.selected.clone()), (4, BTreeSet::from([1, 2])), "Ctrl moves the cursor alone");
        s.key("space", None, true, false, &l, now);
        assert_eq!(s.selected, BTreeSet::from([1, 2, 4]), "Ctrl+Space adds the cursor's row");
        assert_eq!(s.key("enter", None, false, false, &l, now), ListOutcome::Open(4));
        s.key("a", Some("a"), true, false, &l, now);
        assert_eq!(s.selected.len(), 5, "Ctrl+A selects all");
        assert_eq!(s.key("up", None, false, false, &[], now), ListOutcome::Nothing, "an empty list has nothing to move");
    }

    #[test]
    fn typing_goes_to_the_row_that_starts_with_the_letters() {
        let (l, now) = (labels(), Instant::now());
        let mut s = ListSelection::single(0);
        s.key("b", Some("b"), false, false, &l, now);
        assert_eq!(s.cursor, 1);
        s.key("b", Some("b"), false, false, &l, now + Duration::from_secs(2));
        assert_eq!(s.cursor, 2, "the same letter again, later, goes on to the next row with it");
        s.key("c", Some("c"), false, false, &l, now + Duration::from_secs(4));
        s.key("h", Some("h"), false, false, &l, now + Duration::from_millis(4100));
        assert_eq!(s.cursor, 3, "\"ch\" typed in a row stays on Cherry");
        assert_eq!(s.key("z", Some("z"), false, false, &l, now + Duration::from_secs(9)), ListOutcome::Nothing);
    }

    #[test]
    fn a_press_selects_one_row_ctrl_adds_and_shift_takes_a_range() {
        let mut s = ListSelection::single(1);
        s.press(3, false, true);
        assert_eq!(s.selected, BTreeSet::from([1, 2, 3]));
        s.press(0, true, false);
        assert_eq!(s.selected, BTreeSet::from([0, 1, 2, 3]));
        s.press(2, true, false);
        assert_eq!(s.selected, BTreeSet::from([0, 1, 3]));
        s.press(4, false, false);
        assert_eq!(s.selected, BTreeSet::from([4]));
    }

    #[test]
    fn a_click_and_the_ends_of_a_slider_agree() {
        // the thumb's centre runs from 9 px to width - 9 px
        assert_eq!(slider_position_at(0., 0., 220., 100), 0);
        assert_eq!(slider_position_at(9., 0., 220., 100), 0);
        assert_eq!(slider_position_at(110., 0., 220., 100), 50);
        assert_eq!(slider_position_at(211., 0., 220., 100), 100);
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
        assert_eq!(slider_key(4, "pagedown", false, 10, 3), Some(1));
        assert_eq!(slider_key(4, "a", false, 10, 3), None);
    }
}

/// The dialog and the tooltip driven with the keys in GPUI's headless window (gpui-kit's `test-support`).
#[cfg(test)]
mod driven {
    // (named, not globbed: with `test-support`, GPUI's glob brings a `test` macro of its own)
    use gpui_kit::assets::IconName;
    use gpui_kit::test::TestWindowExt as _;
    use gpui_kit::{
        AnyWindowHandle, App, AppContext as _, Context, ElementId, Entity, FocusHandle, InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _, Render, Styled as _,
        TestAppContext, Window, WindowOptions, div,
    };

    use super::{begin_frame, button, dialog, end_frame, icon_button, ui};
    use crate::theme::Palette;

    /// A row of buttons, the middle one opening a dialog of two; each part wears a focus of its own, not a stop of the
    /// Tab key, to tell where the focus is.
    struct Probe {
        open: bool,
        /// The presses of Escape that reached the window's root.
        escapes: usize,
        opener: FocusHandle,
        cancel: FocusHandle,
        ok: FocusHandle,
    }

    fn set_open(open: bool, cx: &Context<Probe>) -> impl Fn(&mut Window, &mut App) + 'static {
        let probe = cx.entity().downgrade();
        move |_, cx| {
            let _ = probe.update(cx, |probe, cx| {
                probe.open = open;
                cx.notify();
            });
        }
    }

    impl Render for Probe {
        fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
            begin_frame(window, cx);
            let p = Palette::light();
            let row = div()
                .flex()
                .gap_2()
                .child(button("before", &p, "Before", |_, _| {}))
                .child(div().track_focus(&self.opener).child(button("opener", &p, "Open", set_open(true, cx))))
                .child(icon_button("tip", &p, IconName::Info, "A short text", |_, _| {}, cx))
                .child(button("after", &p, "After", |_, _| {}));
            let actions = vec![
                div().track_focus(&self.cancel).child(button("cancel", &p, "Cancel", set_open(false, cx))).into_any_element(),
                div().track_focus(&self.ok).child(button("ok", &p, "OK", set_open(false, cx))).into_any_element(),
            ];
            let shown = self.open.then(|| dialog(&p, "Title", "Text", actions, set_open(false, cx), cx));
            end_frame(window, cx);
            div()
                .size_full()
                .on_key_down(cx.listener(|this, event: &KeyDownEvent, _, cx| {
                    if event.keystroke.key == "escape" {
                        this.escapes += 1;
                        this.open = false;
                        cx.notify();
                    }
                }))
                .child(row)
                .children(shown)
        }
    }

    fn open(cx: &mut TestAppContext) -> (AnyWindowHandle, Entity<Probe>) {
        cx.update(|cx| {
            gpui_kit::init(cx);
            gpui_kit::open_window(WindowOptions::default(), cx, |_, cx| {
                cx.new(|cx| Probe { open: false, escapes: 0, opener: cx.focus_handle(), cancel: cx.focus_handle(), ok: cx.focus_handle() })
            })
            .expect("the window opens")
        })
    }

    fn press(cx: &mut TestAppContext, window: AnyWindowHandle, key: &str) {
        cx.update_window(window, |_, window, cx| window.press(key, cx)).unwrap();
        // (what the press deferred, then the draw that shows it)
        cx.update_window(window, |_, window, cx| window.render_frame(cx)).unwrap();
    }

    /// Whether the focus is inside the part `of` names.
    fn focus_in(cx: &mut TestAppContext, window: AnyWindowHandle, probe: &Entity<Probe>, of: fn(&Probe) -> &FocusHandle) -> bool {
        cx.update_window(window, |_, window, cx| of(probe.read(cx)).contains_focused(window, cx)).unwrap()
    }

    fn tab_to(cx: &mut TestAppContext, window: AnyWindowHandle, reached: impl Fn(&mut TestAppContext) -> bool) {
        for _ in 0..6 {
            if reached(cx) {
                return;
            }
            press(cx, window, "tab");
        }
        assert!(reached(cx), "Tab reaches the control");
    }

    fn in_dialog(cx: &mut TestAppContext, window: AnyWindowHandle) -> bool {
        cx.update_window(window, |_, window, cx| {
            let trap = ui(cx).dialog.as_ref().map(|d| d.trap.clone());
            trap.is_some_and(|trap| trap.contains_focused(window, cx))
        })
        .unwrap()
    }

    #[gpui_kit::test]
    fn a_dialog_keeps_the_focus_and_gives_it_back(cx: &mut TestAppContext) {
        let (window, probe) = open(cx);
        tab_to(cx, window, |cx| focus_in(cx, window, &probe, |p| &p.opener));

        press(cx, window, "enter");
        assert!(probe.read_with(cx, |p, _| p.open), "Enter opens the dialog");
        assert!(focus_in(cx, window, &probe, |p| &p.cancel), "the focus goes to the dialog's first button");
        press(cx, window, "tab");
        assert!(focus_in(cx, window, &probe, |p| &p.ok));
        for key in ["tab", "tab", "tab", "shift-tab", "shift-tab", "shift-tab"] {
            press(cx, window, key);
            assert!(in_dialog(cx, window), "{key} stays in the dialog");
        }
        assert!(focus_in(cx, window, &probe, |p| &p.ok));
        press(cx, window, "tab");
        assert!(focus_in(cx, window, &probe, |p| &p.cancel), "Tab goes round, from the last button to the first");

        press(cx, window, "escape");
        assert!(!probe.read_with(cx, |p, _| p.open), "Escape closes the dialog");
        assert!(focus_in(cx, window, &probe, |p| &p.opener), "the focus goes back to what opened the dialog");

        press(cx, window, "enter");
        press(cx, window, "tab");
        press(cx, window, "enter");
        assert!(!probe.read_with(cx, |p, _| p.open), "a button closes the dialog");
        assert!(focus_in(cx, window, &probe, |p| &p.opener), "and the focus goes back again");
    }

    #[gpui_kit::test]
    fn a_tooltip_shows_on_keyboard_focus_and_escape_hides_it(cx: &mut TestAppContext) {
        let (window, probe) = open(cx);
        let tip_live = |cx: &mut TestAppContext| cx.update(|cx| ui(cx).focus_tip_live);
        let on_tip = |cx: &mut TestAppContext| {
            cx.update_window(window, |_, window, cx| ui(cx).tip_focus.get(&ElementId::from("tip")).is_some_and(|f| f.is_focused(window))).unwrap()
        };
        assert!(!tip_live(cx), "no tooltip before the focus comes");
        tab_to(cx, window, on_tip);
        assert!(tip_live(cx), "the keys bring the focus: the tooltip shows");

        press(cx, window, "escape");
        assert!(!tip_live(cx), "Escape hides it");
        assert_eq!(probe.read_with(cx, |p, _| p.escapes), 0, "and does nothing else");
        press(cx, window, "escape");
        assert_eq!(probe.read_with(cx, |p, _| p.escapes), 1, "a second Escape goes on as usual");

        press(cx, window, "tab");
        assert!(!tip_live(cx), "the next control has no tooltip");
        press(cx, window, "shift-tab");
        assert!(on_tip(cx) && tip_live(cx), "back on the control, the tooltip shows again");
    }
}
