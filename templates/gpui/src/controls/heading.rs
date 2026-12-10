//! A page's title and the titles over its groups.

use gpui_kit::component::v_flex;
use gpui_kit::*;

use crate::theme::Palette;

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
