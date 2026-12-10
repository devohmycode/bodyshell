//! The alert: a message inside the page, on a strip tinted with its kind's colour.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::*;

use super::common::WORDS_MIN;
use super::tone::Severity;
use crate::theme::{self, Palette};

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
