//! The separator: a line between groups, across or upright.

use gpui_kit::component::separator::Separator;
use gpui_kit::*;

use crate::theme::Palette;

/// A line between two groups, across (`vertical` false) or upright; an upright one takes its parent's height.
/// gpui-component's `Separator`, in the palette's divider colour.
pub fn separator(p: &Palette, vertical: bool) -> AnyElement {
    if vertical { Separator::vertical() } else { Separator::horizontal() }.color(p.divider).into_any_element()
}
