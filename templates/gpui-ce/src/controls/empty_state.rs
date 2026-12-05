//! The empty state: what a page or a panel shows while it has nothing yet. An icon on a soft disc, a title, a line
//! that says what to do, and an optional action under them.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, v_flex};
use gpui_kit::*;

use crate::theme::Palette;

pub fn empty_state(p: &Palette, icon: L, title: impl Into<SharedString>, text: impl Into<SharedString>, action: Option<AnyElement>) -> AnyElement {
    v_flex()
        .w_full()
        .py_8()
        .px_4()
        .gap_2()
        .items_center()
        .child(
            div()
                .size(px(48.))
                .mb_1()
                .flex()
                .items_center()
                .justify_center()
                .rounded_full()
                .bg(p.secondary_bg)
                .child(Icon::new(icon).size(px(22.)).text_color(p.text_secondary)),
        )
        .child(div().text_base().font_weight(FontWeight::SEMIBOLD).child(title.into()))
        .child(div().max_w(px(360.)).text_sm().text_center().text_color(p.text_secondary).child(text.into()))
        .children(action.map(|a| div().pt_2().child(a)))
        .into_any_element()
}
