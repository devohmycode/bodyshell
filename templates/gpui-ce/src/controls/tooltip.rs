//! The tooltip: a short text about a control, on hover (GPUI Kit's) and while the keyboard's focus is on it.

use std::time::Duration;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::*;

use super::common::focus_ring;
use super::focus::Reached;
use super::{focus_of, ui};
use crate::theme::{self, Glass, Palette};

/// An icon button whose name shows in a tooltip: on hover (GPUI Kit's), and also while the keyboard's focus is on it,
/// after a short delay; Escape hides it until the focus leaves.
pub fn tooltip_button(id: &'static str, p: &Palette, icon: L, tip: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static, window: &Window, cx: &mut App) -> AnyElement {
    let tip: SharedString = tip.into();
    let focus = focus_of(id, cx);
    let focused = focus.is_focused(window);
    let u = ui(cx);
    if !focused && u.tip_hidden == Some(id) {
        u.tip_hidden = None;
    }
    let show = focused && window.last_input_was_keyboard() && u.tip_hidden != Some(id);
    let (hover, ring) = (p.secondary_hover, focus_ring(p));
    let hover_tip = tip.clone();
    let button = div()
        .id(id)
        .stop(id, &focus)
        .role(Role::Button)
        .aria_label(tip.clone())
        .size(px(32.))
        .flex()
        .flex_shrink_0()
        .items_center()
        .justify_center()
        .cursor_pointer()
        .active(|s| s.opacity(0.8))
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.secondary_bg)
        .border_1()
        .border_color(transparent_black())
        .hover(move |s| s.bg(hover))
        .focus_visible(move |s| s.border_color(ring))
        .tooltip(move |w, cx| Tooltip::new(hover_tip.clone()).build(w, cx))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            if ev.keystroke.key == "escape" && ui(cx).tip_hidden != Some(id) {
                ui(cx).tip_hidden = Some(id);
                window.refresh();
                cx.stop_propagation();
            }
        })
        .child(Icon::new(icon).size(px(16.)).text_color(p.text_secondary))
        .on_click(move |_, window, cx| run(window, cx));
    let mut root = div().relative().child(button);
    if show {
        let panel = theme::glass(div(), p, Glass::Menu)
            .id((id, 1usize))
            .role(Role::Tooltip)
            .aria_label(tip.clone())
            .px_2()
            .py_1()
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .text_xs()
            .text_color(p.text)
            .whitespace_nowrap()
            .child(tip)
            // (shown after half a second of focus)
            .with_animation("tip", Animation::new(Duration::from_millis(800)), |d, t| d.opacity(((t - 0.6) / 0.4).clamp(0., 1.)));
        root = root.child(div().absolute().top(px(36.)).left_0().child(deferred(anchored().snap_to_window_with_margin(px(8.)).child(panel)).priority(1)));
    }
    root.into_any_element()
}
