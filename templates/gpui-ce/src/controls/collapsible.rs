//! The collapsible: a card whose header shows or hides what is under it (an expander, as in Windows 11's own
//! Settings), and the rows it holds.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::card::{WORDS_MIN, beside, card_body, shell};
use super::common::focus_ring;
use super::focus::tab_stop;
use super::ui;
use crate::theme::{self, Palette};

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
    shell(p).child(tab_stop(body)).when_some(kids, |d, kids| d.child(div().h(px(1.)).bg(p.divider)).child(v_flex().py_1().children(kids))).into_any_element()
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
