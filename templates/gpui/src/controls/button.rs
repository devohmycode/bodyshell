//! The buttons: accent, standard, subtle and danger looks, a disabled one, an icon with its text or alone (named by
//! its tooltip, which `tooltip.rs` gives it).

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::*;

use super::common::focus_ring;
use super::tooltip::with_tooltip;
use crate::theme::{self, Palette};

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum ButtonKind {
    /// The neutral button of a settings row.
    Standard,
    /// The one action a surface is about: filled with the accent.
    Accent,
    /// No fill until the pointer is over it.
    Subtle,
    /// Something that cannot be undone.
    Danger,
}

pub fn button(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    button_of(id, p, ButtonKind::Standard, None, label, run)
}

/// A button of a kind, with an optional icon before its label. Tab reaches it, Enter / Space presses it.
pub fn button_of(id: impl Into<ElementId>, p: &Palette, kind: ButtonKind, icon: Option<L>, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let label: SharedString = label.into();
    let (hover, pressed, ring) = (p.hover, p.pressed, focus_ring(p));
    let base = div()
        .id(id)
        .role(Role::Button)
        .aria_label(label.clone())
        .h(px(32.))
        .px_4()
        .flex()
        .items_center()
        .gap_2()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .text_sm()
        .cursor_pointer()
        .tab_index(0)
        .active(|s| s.opacity(0.8));
    // (the ring is set last: a kind's own border must not hide it)
    let styled = match kind {
        ButtonKind::Standard => base.bg(p.hover).border_color(p.border).hover(move |s| s.bg(pressed)),
        ButtonKind::Accent => base.bg(p.accent).border_color(p.accent).text_color(p.accent_text).hover(|s| s.opacity(0.9)),
        ButtonKind::Subtle => base.border_color(transparent_black()).hover(move |s| s.bg(hover)),
        ButtonKind::Danger => base.bg(p.hover).border_color(p.border).text_color(p.danger).hover(move |s| s.bg(pressed)),
    };
    let icon_color = match kind {
        ButtonKind::Accent => p.accent_text,
        ButtonKind::Danger => p.danger,
        _ => p.text_secondary,
    };
    styled
        .focus_visible(move |s| s.border_color(ring))
        .children(icon.map(|i| Icon::new(i).size(px(14.)).text_color(icon_color)))
        .child(label)
        .on_click(move |_, window, cx| run(window, cx))
        .into_any_element()
}

/// A button that cannot be pressed.
pub fn disabled_button(p: &Palette, label: impl Into<SharedString>) -> AnyElement {
    div()
        .h(px(32.))
        .px_4()
        .flex()
        .items_center()
        .rounded(theme::RADIUS_SM)
        .bg(p.hover)
        .border_1()
        .border_color(p.border)
        .text_sm()
        .text_color(p.text_tertiary)
        .child(label.into())
        .into_any_element()
}

/// A square button with only an icon; its name is its tooltip.
pub fn icon_button(id: impl Into<ElementId>, p: &Palette, icon: L, tip: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let tip: SharedString = tip.into();
    let (pressed, ring) = (p.pressed, focus_ring(p));
    let button = div()
        .id(id)
        .role(Role::Button)
        .aria_label(tip.clone())
        .size(px(32.))
        .flex()
        .items_center()
        .justify_center()
        .cursor_pointer()
        .active(|s| s.opacity(0.8))
        .rounded(theme::RADIUS_SM)
        .bg(p.hover)
        .border_1()
        .border_color(p.border)
        .hover(move |s| s.bg(pressed))
        .focus_visible(move |s| s.border_color(ring))
        .child(Icon::new(icon).size(px(16.)).text_color(p.text_secondary))
        .on_click(move |_, window, cx| run(window, cx));
    with_tooltip(button, tip, cx).into_any_element()
}
