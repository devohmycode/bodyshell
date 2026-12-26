//! The check box: on, off or mixed, with its label, which toggles it too. Tab reaches it, Space ticks it.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use super::focus::tab_stop;
use crate::theme::{self, Palette};

/// A check box's state: on, off, or mixed (some of what it stands for is on).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Check {
    Off,
    On,
    Mixed,
}

/// A check box with its label, on or off.
pub fn checkbox(id: impl Into<ElementId>, p: &Palette, checked: bool, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    checkbox_of(id, p, if checked { Check::On } else { Check::Off }, label, toggle)
}

/// A check box with its label, in any of its three states. The label toggles it too; Tab reaches it, Space ticks it.
pub fn checkbox_of(id: impl Into<ElementId>, p: &Palette, state: Check, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    tab_stop(checkbox_face(id, p, state, label, toggle)).into_any_element()
}

/// A check box before the keyboard reaches it.
pub(super) fn checkbox_face(id: impl Into<ElementId>, p: &Palette, state: Check, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> Stateful<Div> {
    let (accent, secondary, ring) = (p.accent, p.text_secondary, focus_ring(p));
    let label: SharedString = label.into();
    // (the box of a choice not taken: cut into the glass, its rim that of the fields)
    let (field, edge) = (p.field_bg, p.field_edge);
    let filled = state != Check::Off;
    let mark = match state {
        Check::On => Some(L::Check),
        Check::Mixed => Some(L::Minus),
        Check::Off => None,
    };
    h_flex()
        .id(id)
        .role(Role::CheckBox)
        .aria_toggled(match state {
            Check::On => Toggled::True,
            Check::Off => Toggled::False,
            Check::Mixed => Toggled::Mixed,
        })
        .aria_label(label.clone())
        .gap_2()
        .px_1()
        .items_center()
        .cursor_pointer()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .child(
            div()
                .size(px(16.))
                .flex_shrink_0()
                .flex()
                .items_center()
                .justify_center()
                .rounded(px(4.))
                .border_1()
                .when(filled, |d| d.bg(accent).border_color(accent))
                .when(!filled, |d| d.bg(field).border_color(edge).hover(move |s| s.border_color(secondary)))
                .children(mark.map(|m| Icon::new(m).size(px(12.)).text_color(p.accent_text))),
        )
        .child(div().text_sm().child(label))
        .on_click(move |_, window, cx| toggle(window, cx))
}
