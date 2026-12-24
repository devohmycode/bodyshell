//! The radio group: one choice among a few, all in sight. The group is one stop of the Tab key; the arrows move the
//! choice.

use std::rc::Rc;

use gpui_kit::component::h_flex;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::{focus_ring, toggled};
use super::focus::tab_stop;
use super::keys::step;
use crate::theme::{self, Palette};

/// The look of one radio choice: its round box and its label.
fn radio_face(p: &Palette, selected: bool, label: SharedString) -> Div {
    let (accent, secondary) = (p.accent, p.text_secondary);
    // (the box of a choice not taken: cut into the glass, its rim that of the fields)
    let (field, edge) = (p.field_bg, p.field_edge);
    h_flex()
        .gap_2()
        .px_1()
        .items_center()
        .cursor_pointer()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .child(
            div()
                .size(px(16.))
                .flex_shrink_0()
                .flex()
                .items_center()
                .justify_center()
                .rounded_full()
                .border_1()
                .when(selected, |d| d.bg(accent).border_color(accent))
                .when(!selected, |d| d.bg(field).border_color(edge).hover(move |s| s.border_color(secondary)))
                .when(selected, |d| d.child(div().size(px(6.)).rounded_full().bg(p.accent_text))),
        )
        .child(div().text_sm().child(label))
}

/// One choice among a few, all in sight: the group is one stop of the Tab key, and the arrows move the choice (coming
/// round at the ends), Home and End go to the first and the last.
pub fn radio_group(id: &'static str, p: &Palette, labels: &[impl Into<SharedString> + Clone], chosen: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static) -> AnyElement {
    let pick = Rc::new(pick);
    let (len, ring) = (labels.len(), focus_ring(p));
    let key_pick = pick.clone();
    let group = h_flex()
        .id(id)
        .role(Role::RadioGroup)
        .flex_wrap()
        .gap_4()
        .p_1()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            if ev.keystroke.modifiers.modified() {
                return;
            }
            if let Some(i) = step(chosen, len, ev.keystroke.key.as_str(), true, 1) {
                if i != chosen {
                    key_pick(i, window, cx);
                }
                cx.stop_propagation();
            }
        })
        .children(labels.iter().enumerate().map(|(i, label)| {
            let (pick, label): (_, SharedString) = (pick.clone(), label.clone().into());
            let on = i == chosen;
            radio_face(p, on, label.clone())
                .id((id, i))
                .role(Role::RadioButton)
                .aria_toggled(toggled(on))
                .aria_label(label)
                .aria_position_in_set(i + 1)
                .aria_size_of_set(len)
                .when(on, |d| d.aria_active_descendant())
                .on_click(move |_, window, cx| pick(i, window, cx))
        }));
    tab_stop(group).into_any_element()
}
