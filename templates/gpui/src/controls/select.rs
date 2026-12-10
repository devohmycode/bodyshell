//! The drop-down list: one choice from a list that opens under its button.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex};
use gpui_kit::*;

use super::popup::{Choice, with_popup};
use crate::theme::{self, Palette};

/// A list to choose one value from: the current one on a button, the others in a popup under it. Enter, Space or
/// Alt+Down open it; the arrows and the first letters move in it; Enter chooses; Escape closes it and keeps the value.
pub fn dropdown(id: &'static str, p: &Palette, current: usize, options: Vec<SharedString>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let label = options.get(current).cloned().unwrap_or_default();
    let choices = options.into_iter().enumerate().map(|(i, label)| Choice { selected: i == current, ..Choice::new(label) }).collect();
    let face = h_flex()
        .min_w(px(180.))
        .h(px(32.))
        .pl_3()
        .pr_2()
        .gap_2()
        .items_center()
        .justify_between()
        .rounded(theme::RADIUS_SM)
        .bg(p.hover)
        .border_1()
        .border_color(p.border)
        .text_sm()
        .child(label)
        .child(Icon::new(L::ChevronDown).size(px(14.)).text_color(p.text_secondary));
    with_popup(id, p, face, false, current, choices, pick, cx)
}
