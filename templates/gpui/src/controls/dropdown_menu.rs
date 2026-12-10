//! The drop-down menu: a button that opens a menu of actions.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex};
use gpui_kit::*;

use super::popup::{Choice, with_popup};
use crate::theme::{self, Palette};

/// A button that opens a menu of actions: items with an icon, a tick or their keys, separators, items that cannot be
/// chosen. The arrows move in it, Enter chooses, Escape closes it; the focus stays on the button.
pub fn menu_button(id: &'static str, p: &Palette, label: impl Into<SharedString>, items: Vec<Choice>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let face = h_flex()
        .h(px(32.))
        .px_4()
        .gap_2()
        .items_center()
        .rounded(theme::RADIUS_SM)
        .bg(p.hover)
        .border_1()
        .border_color(p.border)
        .text_sm()
        .child(label.into())
        .child(Icon::new(L::ChevronDown).size(px(14.)).text_color(p.text_secondary));
    let first = items.iter().position(Choice::can_choose).unwrap_or(0);
    with_popup(id, p, face, true, first, items, pick, cx)
}
