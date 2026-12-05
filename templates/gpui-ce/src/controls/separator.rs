//! The separator: a hairline between two groups, across a column or down a row, in the palette's `divider`.

use gpui_kit::*;

use crate::theme::Palette;

/// A line across, as wide as its column.
pub fn separator(p: &Palette) -> AnyElement {
    div().w_full().h(px(1.)).flex_shrink_0().bg(p.divider).into_any_element()
}

/// A line down, as tall as its row (the row's items are stretched to its height, or the line takes `min_h`).
pub fn separator_vertical(p: &Palette) -> AnyElement {
    div().w(px(1.)).self_stretch().min_h(px(16.)).flex_shrink_0().bg(p.divider).into_any_element()
}
