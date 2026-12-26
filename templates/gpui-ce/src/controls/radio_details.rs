//! The radio group with details: one choice among a few, each on a line of its own with what it does under it. The keys
//! are those of the radio group.

use gpui_kit::component::v_flex;
use gpui_kit::*;

use super::focus::tab_stop;
use super::radio_group::{group_of, radio_face};
use crate::theme::Palette;

/// One choice among a few whose effects are worth a line: each of the `choices` is a label and what it does. The group,
/// named `name` for assistive technology, is one stop of the Tab key, and the arrows move the choice, as in
/// [`radio_group`](super::radio_group).
pub fn radio_details(
    id: &'static str,
    p: &Palette,
    name: impl Into<SharedString>,
    choices: &[(impl Into<SharedString> + Clone, impl Into<SharedString> + Clone)],
    chosen: usize,
    pick: impl Fn(usize, &mut Window, &mut App) + 'static,
) -> AnyElement {
    let faces = choices.iter().enumerate().map(|(i, (label, detail))| {
        let (label, detail): (SharedString, SharedString) = (label.clone().into(), detail.clone().into());
        let words = v_flex()
            .flex_1()
            .min_w_0()
            .child(div().text_sm().child(label.clone()))
            .child(div().text_xs().text_color(p.text_secondary).child(detail.clone()));
        // (the round box is beside the label, not between the two lines)
        radio_face(p, i == chosen, words).w_full().items_start().py_1().id((id, i)).aria_label(label).aria_description(detail)
    });
    tab_stop(group_of(id, p, faces.collect(), chosen, pick).aria_label(name).w_full().flex_col().items_start()).into_any_element()
}
