//! A page's title and the line under it, and the title over a group of cards.

use gpui_kit::component::v_flex;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::theme::{self, Palette};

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
                .when(!style.title_font.is_empty(), |d| d.font_family(style.title_font.clone()))
                .text_size(rems(style.title_size / 13. * 0.875))
                .line_height(rems((style.title_size + 6.) / 13. * 0.875))
                .font_weight(FontWeight(style.title_weight))
                .letter_spacing(px(style.title_tracking))
                .child(title.to_string()),
        )
        .child(div().max_w(px(620.)).text_sm().text_color(p.text_secondary).child(subtitle.to_string()))
        .into_any_element()
}
