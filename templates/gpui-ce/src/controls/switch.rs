//! The switch: an on / off applied at once, a flat track (the accent's when on) and a white knob. Tab reaches it,
//! Enter or Space flips it; its label flips it too.

use gpui_kit::component::h_flex;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::{focus_ring, knob_lift, toggled};
use super::focus::tab_stop;
use crate::theme::{self, Palette};

/// A switch's flat track (the accent's when on) and its white knob.
fn switch_track(p: &Palette, on: bool) -> Div {
    let track = if on { p.accent.opacity(if p.dark { 0.78 } else { 0.82 }) } else { p.switch_track };
    h_flex()
        // (40 by 24, the 18 px knob 3 px in)
        .w(px(40.))
        .h(px(24.))
        .px(px(3.))
        .flex_shrink_0()
        .items_center()
        .rounded_full()
        .bg(track)
        .when(on, |d| d.justify_end())
        .child(div().size(px(18.)).rounded_full().bg(white()).shadow(knob_lift()))
}

/// An on / off switch, applied at once. Tab reaches it, Enter / Space flips it; assistive technology reads it as a
/// switch, on or off.
pub fn switch(id: impl Into<ElementId>, p: &Palette, on: bool, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let ring = focus_ring(p);
    let face = div()
        .id(id)
        .role(Role::Switch)
        .aria_toggled(toggled(on))
        // (the ring goes round the track, 2 px away: on the track of a switch that is on, it would be the accent on the
        // accent. The margin takes back its room, so the switch keeps its place in the page.)
        .w(px(48.))
        .h(px(32.))
        .m(px(-4.))
        .p(px(2.))
        .flex_shrink_0()
        .rounded_full()
        .border_2()
        .border_color(transparent_black())
        .cursor_pointer()
        .focus_visible(move |s| s.border_color(ring))
        .child(switch_track(p, on))
        .on_click(move |_, window, cx| toggle(window, cx));
    tab_stop(face).into_any_element()
}

/// A switch with its label before it: the label names it, and a press on the label flips it too.
pub fn switch_labeled(id: impl Into<ElementId>, p: &Palette, on: bool, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let (label, ring): (SharedString, Hsla) = (label.into(), focus_ring(p));
    let face = h_flex()
        .id(id)
        .role(Role::Switch)
        .aria_toggled(toggled(on))
        .aria_label(label.clone())
        .gap_3()
        .px_1()
        .items_center()
        .cursor_pointer()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .child(div().text_sm().child(label))
        .child(switch_track(p, on))
        .on_click(move |_, window, cx| toggle(window, cx));
    tab_stop(face).into_any_element()
}
