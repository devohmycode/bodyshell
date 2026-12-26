//! The tooltip: a short text about a control, on hover (GPUI Kit's) and while the keyboard's focus is on it.

use std::time::Duration;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::*;

use super::common::{breakable, focus_ring};
use super::focus::Reached;
use super::{focus_of, ui};
use crate::theme::{self, Glass, Palette};

/// An icon button whose name shows in a tooltip: on hover (GPUI Kit's), and also while the keyboard's focus is on it,
/// after a short delay; Escape hides it until the focus leaves.
pub fn tooltip_button(id: &'static str, p: &Palette, icon: L, tip: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static, window: &Window, cx: &mut App) -> AnyElement {
    let tip: SharedString = tip.into();
    let focus = focus_of(id, cx);
    let (hover, ring) = (p.secondary_hover, focus_ring(p));
    let hover_tip = tip.clone();
    let button = div()
        .id(id)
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
        .child(Icon::new(icon).size(px(16.)).text_color(p.text_secondary))
        .on_click(move |_, window, cx| run(window, cx));
    told(button, id.into(), &focus, p, tip, window, cx).into_any_element()
}

/// The widest a tooltip gets: a longer text goes on the next line.
const WIDEST: f32 = 460.;

/// The tooltip of a text that may be long, for the `tooltip` of an element: it shows on hover.
pub fn tip(text: impl Into<SharedString>) -> impl Fn(&mut Window, &mut App) -> AnyView + 'static {
    let text = breakable(&text.into());
    move |window, cx| {
        let text = text.clone();
        Tooltip::element(move |_, _| div().max_w(px(WIDEST)).whitespace_normal().child(text.clone())).build(window, cx)
    }
}

/// `control`, an element with an id, as a stop of the Tab key with a tooltip that tells `text`: on hover, and also while
/// the keyboard's focus is on it, after a short delay; Escape hides it until the focus leaves. The last step of its
/// making, in place of [`tab_stop`](super::tab_stop).
pub fn explained(control: Stateful<Div>, p: &Palette, text: impl Into<SharedString>) -> Explained {
    Explained { control, text: text.into(), p: *p }
}

/// See [`explained`].
#[derive(IntoElement)]
pub struct Explained {
    control: Stateful<Div>,
    text: SharedString,
    p: Palette,
}

impl RenderOnce for Explained {
    fn render(mut self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let id = self.control.interactivity().element_id.clone().unwrap_or(ElementId::Name("explained".into()));
        let focus = window.use_keyed_state(id.clone(), cx, |_, cx| cx.focus_handle().tab_index(0).tab_stop(true)).read(cx).clone();
        told(self.control.tooltip(tip(self.text.clone())), id, &focus, &self.p, self.text, window, cx)
    }
}

/// The `control` that `focus` reaches, a stop of the Tab key, with `text` under it while the keyboard's focus is on it.
fn told(control: Stateful<Div>, id: ElementId, focus: &FocusHandle, p: &Palette, text: SharedString, window: &Window, cx: &mut App) -> Div {
    let focused = focus.is_focused(window);
    let u = ui(cx);
    if !focused && u.tip_hidden.as_ref() == Some(&id) {
        u.tip_hidden = None;
    }
    let show = focused && window.last_input_was_keyboard() && u.tip_hidden.as_ref() != Some(&id);
    let hidden = id.clone();
    let control = control.stop(id.clone(), focus).on_key_down(move |ev: &KeyDownEvent, window, cx| {
        if ev.keystroke.key == "escape" && ui(cx).tip_hidden.as_ref() != Some(&hidden) {
            ui(cx).tip_hidden = Some(hidden.clone());
            window.refresh();
            cx.stop_propagation();
        }
    });
    let root = div().relative().child(control);
    if !show {
        return root;
    }
    let panel = theme::glass(div(), p, Glass::Menu)
        .id((id, "tip"))
        .role(Role::Tooltip)
        .aria_label(text.clone())
        .max_w(px(WIDEST))
        .px_2()
        .py_1()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .text_xs()
        .text_color(p.text)
        .whitespace_normal()
        .child(breakable(&text))
        // (shown after half a second of focus)
        .with_animation("tip", Animation::new(Duration::from_millis(800)), |d, t| d.opacity(((t - 0.6) / 0.4).clamp(0., 1.)));
    root.child(div().absolute().top_full().mt_1().left_0().child(deferred(anchored().snap_to_window_with_margin(px(8.)).child(panel)).priority(1)))
}
