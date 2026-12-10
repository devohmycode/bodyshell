//! The switch: an on or off applied at once, its state in words beside it.

use std::rc::Rc;

use gpui_kit::component::h_flex;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use crate::i18n::tr;
use crate::theme::Palette;

/// An on / off switch with its state word before it. Tab reaches it, Enter / Space flips it.
pub fn switch(id: impl Into<ElementId>, p: &Palette, on: bool, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    switch_named(id, p, None, on, toggle)
}

/// A switch after its label; a press on the label flips it too.
pub fn labelled_switch(id: &'static str, p: &Palette, label: impl Into<SharedString>, on: bool, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let label: SharedString = label.into();
    let toggle = Rc::new(toggle);
    let by_label = toggle.clone();
    h_flex()
        .gap_4()
        .items_center()
        .child(div().id((id, 1usize)).text_sm().cursor_pointer().child(label.clone()).on_click(move |_, window, cx| by_label(window, cx)))
        .child(switch_named((id, 0usize), p, Some(label), on, move |window, cx| toggle(window, cx)))
        .into_any_element()
}

/// The switch itself; assistive technology reads its `name` and whether it is on.
fn switch_named(id: impl Into<ElementId>, p: &Palette, name: Option<SharedString>, on: bool, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let knob = if on { p.accent_text } else { p.text_secondary };
    let (accent, hover, secondary, ring) = (p.accent, p.hover, p.text_secondary, focus_ring(p));
    let track = h_flex()
        .id(id)
        .w(px(40.))
        .h(px(20.))
        .px(px(3.))
        .items_center()
        .rounded_full()
        .border_1()
        .cursor_pointer()
        .tab_index(0)
        .role(Role::Switch)
        .aria_toggled(if on { Toggled::True } else { Toggled::False })
        .when_some(name, |d, name| d.aria_label(name))
        .when(on, |d| d.bg(accent).border_color(accent).justify_end())
        .when(!on, |d| d.border_color(secondary).hover(move |s| s.bg(hover)))
        .focus_visible(move |s| s.border_color(ring))
        .child(div().size(px(12.)).rounded_full().bg(knob))
        .on_click(move |_, window, cx| toggle(window, cx));
    h_flex()
        .gap_3()
        .items_center()
        .child(div().text_sm().text_color(p.text_secondary).child(if on { tr("On") } else { tr("Off") }))
        .child(track)
        .into_any_element()
}
