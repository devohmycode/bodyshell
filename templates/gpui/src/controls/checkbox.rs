//! The check box: a yes or no applied later, on, off or mixed.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use crate::theme::{self, Palette};

/// The state of a check box: a group of boxes whose children are partly ticked is mixed.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Check {
    Off,
    On,
    Mixed,
}

impl Check {
    /// The state of a box that stands for `on` of `count` others.
    pub fn of(on: usize, count: usize) -> Self {
        match on {
            0 => Check::Off,
            n if n >= count => Check::On,
            _ => Check::Mixed,
        }
    }
}

/// A check box with its label.
pub fn checkbox(id: impl Into<ElementId>, p: &Palette, checked: bool, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    checkbox_of(id, p, if checked { Check::On } else { Check::Off }, label, toggle)
}

/// A check box that may also be mixed, with its label. The whole row toggles it; Tab reaches it, Space flips it.
pub fn checkbox_of(id: impl Into<ElementId>, p: &Palette, state: Check, label: impl Into<SharedString>, toggle: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let label: SharedString = label.into();
    let checked = state != Check::Off;
    let mark = match state {
        Check::Mixed => Some(L::Minus),
        Check::On => Some(L::Check),
        Check::Off => None,
    };
    let (accent, hover, secondary, ring) = (p.accent, p.hover, p.text_secondary, focus_ring(p));
    h_flex()
        .id(id)
        .role(Role::CheckBox)
        .aria_label(label.clone())
        .aria_toggled(match state {
            Check::On => Toggled::True,
            Check::Off => Toggled::False,
            Check::Mixed => Toggled::Mixed,
        })
        .gap_2()
        .px_1()
        .items_center()
        .cursor_pointer()
        .tab_index(0)
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .child(
            div()
                .size(px(18.))
                .flex()
                .items_center()
                .justify_center()
                .rounded(px(4.))
                .border_1()
                .when(checked, |d| d.bg(accent).border_color(accent))
                .when(!checked, |d| d.border_color(secondary).hover(move |s| s.bg(hover)))
                .children(mark.map(|m| Icon::new(m).size(px(12.)).text_color(p.accent_text))),
        )
        .child(div().text_sm().child(label))
        .on_click(move |_, window, cx| toggle(window, cx))
        .into_any_element()
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::Check;

    #[test]
    fn a_group_box_is_mixed_while_some_of_its_boxes_are_ticked() {
        assert_eq!(Check::of(0, 3), Check::Off);
        assert_eq!(Check::of(2, 3), Check::Mixed);
        assert_eq!(Check::of(3, 3), Check::On);
    }
}
