//! The badge: a small label or count in a tone, and the chip, a small rounded label.

use gpui_kit::*;

use super::tone::Tone;
use crate::theme::Palette;

/// A small rounded label.
pub fn chip(p: &Palette, label: impl Into<SharedString>) -> AnyElement {
    div().h(px(24.)).px_2p5().flex().items_center().rounded_full().bg(p.hover).border_1().border_color(p.border).text_xs().child(label.into()).into_any_element()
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
