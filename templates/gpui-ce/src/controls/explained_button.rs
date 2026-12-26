//! A button that cannot be pressed, and says why: a disabled button alone leaves the person to guess what is missing.

use gpui_kit::*;

use super::common::focus_ring;
use super::explained;
use crate::theme::{self, Palette};

/// A button that cannot be pressed, with the reason `why` in its tooltip. The Tab key reaches it, for the keyboard to read
/// the reason too; Enter and Space do nothing. It is as large as the standard button, and keeps the focus when that one
/// takes its place under the same `id`.
///
/// Say what to do rather than what is wrong: "Type a name first". A reason that everyone must read has its place in the
/// page, not in a tooltip.
pub fn explained_button(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, why: impl Into<SharedString>) -> AnyElement {
    let (label, why): (SharedString, SharedString) = (label.into(), why.into());
    let ring = focus_ring(p);
    let face = div()
        .id(id)
        .role(Role::Button)
        .aria_label(label.clone())
        .aria_description(why.clone())
        .aria_disabled(true)
        .h(px(32.))
        .px_3()
        .flex()
        .flex_shrink_0()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        // (greyed by its colours: an opacity would grey the ring too)
        .bg(p.secondary_bg.opacity(0.4))
        .text_color(p.text.opacity(0.4))
        .text_sm()
        .font_weight(FontWeight::MEDIUM)
        .whitespace_nowrap()
        .child(label);
    explained(face, p, why).into_any_element()
}
