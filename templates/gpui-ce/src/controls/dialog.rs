//! The dialog: a glass card over the dimmed window, with a title, a text and its buttons. While it is open the Tab
//! key stays among its buttons, Escape closes it, and the focus goes back where it was when it closes.

use gpui_kit::component::{h_flex, v_flex};
use gpui_kit::*;

use super::button::{ButtonKind, button_face};
use super::{DIALOG_DRAWN, focus_of, ui};
use crate::theme::{self, Glass, Palette};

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

/// A button of a dialog: while the dialog is open the Tab key stays among its buttons, and the first one gets the focus
/// when it opens (give the safe answer first).
pub fn dialog_button(id: &'static str, p: &Palette, kind: ButtonKind, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let focus = focus_of(id, cx);
    ui(cx).dialog_stops.push(focus.clone());
    button_face(id, p, kind, None, label.into()).track_focus(&focus).on_click(move |_, window, cx| run(window, cx)).into_any_element()
}

pub(super) fn dialog_of(p: &Palette, role: Role, title: &str, body: AnyElement, width: f32, actions: Vec<AnyElement>, dismiss: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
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
