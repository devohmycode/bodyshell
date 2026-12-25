//! The alert: a message inside the page, in a tone with its icon; and the info bar and the banner, a line or a note on
//! a strip washed with the info or the danger colour.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::*;

use super::tone::Tone;
use crate::theme::{self, Palette};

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
        .bg(tint.opacity(theme::ALERT))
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
        .bg(tint.opacity(theme::ALERT))
        .border_1()
        .border_color(tint.opacity(0.30))
        .child(Icon::new(icon).size(px(16.)).flex_shrink_0().text_color(tint))
        .child(div().flex_1().min_w_0().text_sm().child(text.into()))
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
        .bg(tint.opacity(theme::ALERT))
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
