//! The spinner: something going on for a time nobody knows.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::spinner::Spinner;
use gpui_kit::component::{Icon, h_flex};
use gpui_kit::*;

use crate::theme::Palette;

/// Something going on for a time nobody knows: a turning ring, its label beside it for everyone and for assistive
/// technology. It stands still where the animations are off (`moving`). gpui-component's `Spinner`.
pub fn spinner(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, moving: bool) -> AnyElement {
    let label: SharedString = label.into();
    let ring = if moving { Spinner::new().color(p.accent).into_any_element() } else { Icon::new(L::LoaderCircle).size(px(16.)).text_color(p.accent).into_any_element() };
    h_flex()
        .id(id)
        .role(Role::ProgressIndicator)
        .aria_label(label.clone())
        .gap_2()
        .items_center()
        .child(ring)
        .child(div().text_sm().text_color(p.text_secondary).child(label))
        .into_any_element()
}
