//! The tabs: a row of tabs over the panels of one page.

use std::rc::Rc;

use gpui_kit::component::h_flex;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use super::focus_of;
use super::keys::step_key;
use crate::theme::{self, Palette};

/// A row of tabs over the panels of one page; the open one is marked with the accent. The row is one stop for Tab; the
/// arrows go to the tab before or after (round at the ends), Home and End to the first and the last.
pub fn tabs(id: &'static str, p: &Palette, labels: Vec<SharedString>, selected: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let focus = focus_of(id, cx);
    let count = labels.len();
    let pick = Rc::new(pick);
    let by_key = pick.clone();
    let (ring, hover, accent) = (focus_ring(p), p.hover, p.accent);
    let tabs = labels.into_iter().enumerate().map(|(i, label)| {
        let (pick, focus) = (pick.clone(), focus.clone());
        let open = i == selected;
        div()
            .id((id, i))
            .role(Role::Tab)
            .aria_label(label.clone())
            .aria_selected(open)
            .aria_position_in_set(i + 1)
            .aria_size_of_set(count)
            .when(open, |d| d.aria_active_descendant())
            .relative()
            .h(px(36.))
            .px_3()
            .flex()
            .items_center()
            .rounded(theme::RADIUS_SM)
            .text_sm()
            .cursor_pointer()
            .text_color(if open { p.text } else { p.text_secondary })
            .when(open, |d| d.font_weight(FontWeight::SEMIBOLD))
            .hover(move |s| s.bg(hover))
            .child(label)
            // the open tab's mark: a short accent bar under its label, as in Fluent's SelectorBar
            .child(div().absolute().bottom(px(2.)).left(px(12.)).right(px(12.)).h(px(3.)).rounded_full().when(open, |d| d.bg(accent)))
            .on_click(move |_, window, cx| {
                window.focus(&focus, cx);
                pick(i, window, cx);
            })
    });
    h_flex()
        .id(id)
        .role(Role::TabList)
        .track_focus(&focus)
        .gap_1()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            if let Some(i) = step_key(selected, count, ev.keystroke.key.as_str(), true).filter(|_| !ev.keystroke.key.starts_with("page")) {
                by_key(i, window, cx);
                cx.stop_propagation();
            }
        })
        .children(tabs)
        .into_any_element()
}
