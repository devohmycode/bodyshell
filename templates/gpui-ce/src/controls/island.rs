//! The island: a few controls gathered on glass, resting over the content.

use gpui_kit::component::h_flex;
use gpui_kit::*;

use crate::theme::{self, Glass, Palette};

/// An island: a few controls gathered on glass, resting over the content. It blurs what passes
/// under it; place it yourself (absolute, over a page that scrolls).
pub fn island(p: &Palette, controls: Vec<AnyElement>) -> Div {
    theme::glass(h_flex(), p, Glass::Island).occlude().p_1().gap(px(2.)).items_center().rounded(theme::radius()).rounded_smoothing(theme::smoothing()).text_color(p.text).children(controls)
}
