//! The drop-down list: one value to choose, the current one on a button, the others in a glass popup under it.

use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex};
use gpui_kit::*;

use super::popup::{PopKind, PopRow, with_popup};
use crate::theme::{self, Palette};

/// A list to choose one value from: the current one on a button, the others in a popup under it. Enter, Space, Alt+Down
/// or a click opens it; the arrows, Home, End, Page Up, Page Down and the first letters of a value move in it; Enter
/// chooses; Escape closes it and keeps the value, and so does Tab, which goes on. Closed, the arrows and the letters
/// change the value in place.
pub fn dropdown(id: &'static str, p: &Palette, current: usize, options: Vec<SharedString>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let label = options.get(current).cloned().unwrap_or_default();
    let name = label.clone();
    let rows = options.into_iter().enumerate().map(|(i, label)| PopRow::of(label, None, i == current)).collect();
    // (a field's own look: cut into the glass, with a field's edge)
    let face = h_flex()
        .min_w(px(180.))
        .h(px(32.))
        .pl_3()
        .pr_2()
        .gap_2()
        .items_center()
        .justify_between()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .border_1()
        .border_color(p.field_edge)
        .text_sm()
        .child(label)
        .child(Icon::new(L::ChevronDown).size(px(14.)).text_color(p.text_secondary));
    with_popup(id, p, face, name, PopKind::List, rows, Some(current), Rc::new(pick), cx)
}
