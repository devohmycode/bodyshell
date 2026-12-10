//! The radio group: one choice among a few, all in sight.

use std::rc::Rc;

use gpui_kit::component::h_flex;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use super::focus_of;
use super::keys::step_key;
use crate::theme::{self, Palette};

/// One choice among a few, all in sight. The group is one stop for Tab; the arrows move the choice, and a press picks
/// one.
pub fn radio_group(id: &'static str, p: &Palette, labels: Vec<SharedString>, selected: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let focus = focus_of(id, cx);
    let count = labels.len();
    let pick = Rc::new(pick);
    let by_key = pick.clone();
    let ring = focus_ring(p);
    h_flex()
        .id(id)
        .role(Role::RadioGroup)
        .track_focus(&focus)
        .flex_wrap()
        .gap_4()
        .px_1()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            if let Some(i) = step_key(selected, count, ev.keystroke.key.as_str(), true) {
                by_key(i, window, cx);
                cx.stop_propagation();
            }
        })
        .children(labels.into_iter().enumerate().map(|(i, label)| {
            let (pick, focus) = (pick.clone(), focus.clone());
            radio_face((id, i), p, i == selected, label).when(i == selected, |d| d.aria_active_descendant()).on_click(move |_, window, cx| {
                window.focus(&focus, cx);
                pick(i, window, cx);
            })
        }))
        .into_any_element()
}

/// The look of a radio choice: a round mark and its label.
fn radio_face(id: impl Into<ElementId>, p: &Palette, selected: bool, label: SharedString) -> Stateful<Div> {
    let (accent, hover, secondary) = (p.accent, p.hover, p.text_secondary);
    h_flex()
        .id(id)
        .role(Role::RadioButton)
        .aria_label(label.clone())
        .aria_toggled(if selected { Toggled::True } else { Toggled::False })
        .gap_2()
        .px_1()
        .items_center()
        .cursor_pointer()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(transparent_black())
        .child(
            div()
                .size(px(18.))
                .flex()
                .items_center()
                .justify_center()
                .rounded_full()
                .border_1()
                .when(selected, |d| d.bg(accent).border_color(accent))
                .when(!selected, |d| d.border_color(secondary).hover(move |s| s.bg(hover)))
                .when(selected, |d| d.child(div().size(px(8.)).rounded_full().bg(p.accent_text))),
        )
        .child(div().text_sm().child(label))
}
