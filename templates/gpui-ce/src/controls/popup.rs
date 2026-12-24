//! The popup the drop-down list and the drop-down menu share: a glass panel under the button that opens it, with
//! its rows, and the keys that move in it.

use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use super::focus::Reached;
use super::keys::{move_in, step, typed_row};
use super::{focus_of, scroll_of, ui};
use crate::theme::{self, Glass, Palette};

/// A row of a popup, as drawn: a value of a list, an action of a menu, or a line between two groups of actions.
pub(super) struct PopRow {
    pub(super) label: SharedString,
    pub(super) icon: Option<L>,
    pub(super) keys: Option<SharedString>,
    pub(super) checked: bool,
    pub(super) danger: bool,
    pub(super) disabled: bool,
    pub(super) line: bool,
}

impl PopRow {
    pub(super) fn of(label: SharedString, icon: Option<L>, checked: bool) -> Self {
        Self { label, icon, keys: None, checked, danger: false, disabled: false, line: false }
    }
}

/// What a popup holds: the values of a drop-down list (one of them chosen), or the actions of a menu.
#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum PopKind {
    List,
    Menu,
}

pub(super) type Pick = Rc<dyn Fn(usize, &mut Window, &mut App)>;

/// `face`, which opens the `rows` under it when pressed. The popup is a glass panel drawn over everything else in the
/// window (deferred), blurring what is under it, and it never leaves the window (anchored); a press outside, Escape or
/// a choice closes it. The face keeps the focus and the keys (see [`dropdown`] and [`dropdown_menu`]).
#[allow(clippy::too_many_arguments)]
pub(super) fn with_popup(id: &'static str, p: &Palette, face: Div, name: SharedString, kind: PopKind, rows: Vec<PopRow>, current: Option<usize>, pick: Pick, cx: &mut App) -> AnyElement {
    let key: SharedString = id.into();
    let (open, at) = (ui(cx).popup.as_ref() == Some(&key), ui(cx).popup_at);
    let (focus, scroll) = (focus_of(id, cx), scroll_of(id, cx));
    let (hover, ring) = (p.secondary_hover, focus_ring(p));
    let enabled: Rc<Vec<bool>> = Rc::new(rows.iter().map(|r| !r.line && !r.disabled).collect());
    let labels: Rc<Vec<SharedString>> = Rc::new(rows.iter().map(|r| r.label.clone()).collect());
    let start = current.filter(|c| enabled.get(*c) == Some(&true)).or_else(|| enabled.iter().position(|e| *e)).unwrap_or(0);
    let show = {
        let scroll = scroll.clone();
        move |key: &SharedString, cx: &mut App| {
            let u = ui(cx);
            u.context = false;
            u.popup = Some(key.clone());
            u.popup_at = start;
            scroll.scroll_to_item(start);
        }
    };
    let (click_key, press_key, click_focus, click_show) = (key.clone(), key.clone(), focus.clone(), show.clone());
    let keys = {
        let (pick, enabled, labels, scroll) = (pick.clone(), enabled.clone(), labels.clone(), scroll.clone());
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
                                scroll.scroll_to_item(i);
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
        .stop(id, &focus)
        .role(if kind == PopKind::List { Role::ComboBox } else { Role::Button })
        .aria_expanded(open)
        .aria_label(name)
        .cursor_pointer()
        .hover(move |s| s.bg(hover))
        .focus_visible(move |s| s.border_color(ring))
        .capture_key_down(keys)
        // (a press on the face of an open popup closes it, and ends there: closed by the press outside the panel, it would
        // open again with the click)
        .capture_any_mouse_down(move |ev, window, cx| {
            if ev.button == MouseButton::Left && ui(cx).popup.as_ref() == Some(&press_key) {
                ui(cx).popup = None;
                cx.stop_propagation();
                window.refresh();
            }
        })
        // (the title bar under it drags the window: the press stays here, or the system takes it and no click comes)
        .on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation())
        .on_click(move |_, window, cx| {
            if ui(cx).popup.as_ref() == Some(&click_key) {
                ui(cx).popup = None;
            } else {
                // (the press, stopped above, gives no focus: without it the keys would go elsewhere)
                window.focus(&click_focus, cx);
                click_show(&click_key, cx);
            }
            window.refresh();
        });
    let mut root = div().relative().child(face);
    if open {
        root = root.child(div().absolute().top(px(36.)).left_0().child(deferred(anchored().snap_to_window_with_margin(px(8.)).child(menu_panel(id, p, kind, rows, at, &scroll, pick))).priority(1)));
    }
    root.into_any_element()
}

/// The glass panel of a menu or a list, with its rows: a wash under the pointer and under the keyboard's row, a tick
/// at the end of the chosen value, at the start of a ticked action; a disabled action greyed, a destructive one red.
#[allow(clippy::too_many_arguments)]
fn menu_panel(id: &'static str, p: &Palette, kind: PopKind, rows: Vec<PopRow>, at: usize, scroll: &ScrollHandle, pick: Pick) -> Div {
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
    // (in a box of their own: the glass has a sheen, which the scroll would count as the first of the rows)
    let rows = v_flex()
        .id((id, usize::MAX))
        .role(if kind == PopKind::List { Role::ListBox } else { Role::Menu })
        // (a long list, such as the installed fonts, scrolls, and keeps the keyboard's row in sight)
        .max_h(px(318.))
        .overflow_y_scroll()
        .track_scroll(scroll)
        .p_1()
        .gap(px(2.))
        .children(items);
    theme::glass(v_flex(), p, Glass::Menu)
        .occlude()
        .min_w(px(180.))
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .text_color(p.text)
        .child(rows)
        .on_mouse_down_out(|_, window, cx| {
            ui(cx).popup = None;
            window.refresh();
        })
}
