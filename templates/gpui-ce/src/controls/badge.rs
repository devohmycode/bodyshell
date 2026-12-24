//! The badge: a small label or count, in a tone; and the chip, a small grey label.

use gpui_kit::*;

use super::tone::Tone;
use crate::theme::{Palette, WASH};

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
        other => (other.color(p).opacity(WASH), other.color(p)),
    };
    div().h(px(20.)).min_w(px(20.)).px(px(6.)).flex().flex_shrink_0().items_center().justify_center().rounded(px(6.)).bg(bg).text_xs().font_weight(FontWeight::MEDIUM).text_color(ink).whitespace_nowrap().child(label.into()).into_any_element()
}
