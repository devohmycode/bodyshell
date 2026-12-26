//! The buttons: standard, primary, accent, subtle and danger, with an optional icon; one that starts something, then
//! stops it; a disabled one; a square one with only an icon, named by its tooltip; a small one for an island or a title
//! bar. Tab reaches them, Enter or Space presses them.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::*;

use super::common::focus_ring;
use super::focus::tab_stop;
use crate::i18n::tr;
use crate::theme::{self, AccentButton, Palette};

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum ButtonKind {
    /// The neutral button of a settings row.
    Standard,
    /// The one action a surface is about: the accent in Graphite (`primary_bg`, which a theme may change).
    Primary,
    /// An action in the accent colour, quieter than the main one: the accent's ink on its wash.
    Accent,
    /// No fill until the pointer is over it.
    Subtle,
    /// Something that cannot be undone.
    Danger,
}

pub fn button(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    button_of(id, p, ButtonKind::Standard, None, label, run)
}

/// The keyboard's ring on a filled button, 2 px inside its edge and in the ink of its words: the accent of the other rings
/// would not show on a fill that is the accent too.
fn inner_ring(fill: Hsla, ink: Hsla) -> Vec<BoxShadow> {
    let band = |color: Hsla, width: f32| BoxShadow { color: color.into(), offset: point(px(0.), px(0.)), blur_radius: px(0.), spread_radius: px(width), inset: true };
    // (each goes from the edge inwards, the second over the first)
    vec![band(ink, 4.), band(fill, 2.)]
}

/// `face`, whose border of 1 px has no colour, with the keyboard's ring: on its edge, or inside a face that is `filled`
/// with a colour, of which the ink is given too.
pub fn ringed(face: Stateful<Div>, p: &Palette, filled: Option<(Hsla, Hsla)>) -> Stateful<Div> {
    let edge = focus_ring(p);
    match filled.map(|(fill, ink)| inner_ring(fill, ink)) {
        Some(ring) => face.focus_visible(move |s| s.shadow(ring)),
        None => face.focus_visible(move |s| s.border_color(edge)),
    }
}

/// A button's face, named by its label, without what it does.
pub(super) fn button_face(id: impl Into<ElementId>, p: &Palette, kind: ButtonKind, icon: Option<L>, label: SharedString) -> Stateful<Div> {
    let (face, icon_color) = bare_face(id, p, kind, label.clone());
    face.children(icon.map(|i| Icon::new(i).size(px(14.)).text_color(icon_color))).child(label)
}

/// The face of a button before its icon and its words are put on it, and the colour of the icon.
fn bare_face(id: impl Into<ElementId>, p: &Palette, kind: ButtonKind, name: SharedString) -> (Stateful<Div>, Hsla) {
    let (secondary, secondary_hover, text) = (p.secondary_bg, p.secondary_hover, p.text);
    let base = div()
        .id(id)
        .role(Role::Button)
        .aria_label(name)
        .h(px(32.))
        .px_3()
        .flex()
        .flex_shrink_0()
        .items_center()
        .gap_2()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        // (no edge of its own: the border is the room the focus ring takes)
        .border_1()
        .border_color(transparent_black())
        .text_sm()
        .font_weight(FontWeight::MEDIUM)
        .whitespace_nowrap()
        .cursor_pointer()
        .active(|s| s.opacity(0.8));
    let styled = match kind {
        ButtonKind::Standard => base.bg(secondary).hover(move |s| s.bg(secondary_hover)),
        ButtonKind::Primary => base.bg(p.primary_bg).text_color(p.primary_text).hover(|s| s.opacity(0.9)),
        ButtonKind::Accent => match theme::style().accent_button {
            AccentButton::Wash => {
                let (wash, wash_hover) = (Hsla { alpha: 0.16, ..p.accent }, Hsla { alpha: 0.24, ..p.accent });
                base.bg(wash).text_color(p.accent).hover(move |s| s.bg(wash_hover))
            }
            AccentButton::Solid => base.bg(p.accent).text_color(p.accent_text).hover(|s| s.opacity(0.9)),
        },
        ButtonKind::Subtle => base.text_color(p.text_secondary).hover(move |s| s.bg(secondary).text_color(text)),
        ButtonKind::Danger => base.bg(p.destructive_bg).text_color(white()).hover(|s| s.opacity(0.9)),
    };
    let icon_color = match kind {
        ButtonKind::Primary => p.primary_text,
        ButtonKind::Accent => match theme::style().accent_button {
            AccentButton::Wash => p.accent,
            AccentButton::Solid => p.accent_text,
        },
        ButtonKind::Danger => white(),
        _ => p.text_secondary,
    };
    // (what a kind is filled with, if it is, and the ink on it)
    let filled = match kind {
        ButtonKind::Primary => Some((p.primary_bg, p.primary_text)),
        ButtonKind::Accent if theme::style().accent_button == AccentButton::Solid => Some((p.accent, p.accent_text)),
        ButtonKind::Danger => Some((p.destructive_bg, white())),
        _ => None,
    };
    (ringed(styled, p, filled), icon_color)
}

/// A button of a kind, with an optional icon before its label. Tab reaches it, Enter / Space presses it.
pub fn button_of(id: impl Into<ElementId>, p: &Palette, kind: ButtonKind, icon: Option<L>, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    tab_stop(button_face(id, p, kind, icon, label.into()).on_click(move |_, window, cx| run(window, cx))).into_any_element()
}

/// The button that starts something and, while it is `busy`, stops it: one button at one place, as wide in both states.
#[allow(clippy::too_many_arguments)]
pub fn run_button(
    id: impl Into<ElementId>,
    p: &Palette,
    kind: ButtonKind,
    icon: L,
    label: impl Into<SharedString>,
    busy: bool,
    run: impl Fn(&mut Window, &mut App) + 'static,
    stop: impl Fn(&mut Window, &mut App) + 'static,
) -> AnyElement {
    let (label, stop_label) = (label.into(), SharedString::from(tr("Stop")));
    let kind = if busy { ButtonKind::Standard } else { kind };
    let (face, icon_color) = bare_face(id, p, kind, if busy { stop_label.clone() } else { label.clone() });
    let words = |icon: L, label: SharedString| div().flex().items_center().gap_2().child(Icon::new(icon).size(px(14.)).text_color(icon_color)).child(label);
    let (mut start, mut end) = (words(icon, label), words(L::Square, stop_label));
    // (the words of the other state are laid out too, without height: the wider ones give the width)
    let other = if busy { &mut start } else { &mut end };
    *other = std::mem::replace(other, div()).h(px(0.)).overflow_hidden().invisible();
    let face = face.child(div().flex().flex_col().items_center().child(start).child(end));
    tab_stop(face.on_click(move |click, window, cx| {
        if !busy {
            run(window, cx);
        } else if click.click_count() < 2 {
            // (the second press of a double click does not stop what the first one started)
            stop(window, cx);
        }
    }))
    .into_any_element()
}

/// A button that cannot be pressed.
pub fn disabled_button(p: &Palette, label: impl Into<SharedString>) -> AnyElement {
    div()
        .h(px(32.))
        .px_3()
        .flex()
        .flex_shrink_0()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.secondary_bg)
        .text_sm()
        .font_weight(FontWeight::MEDIUM)
        .whitespace_nowrap()
        .opacity(0.4)
        .child(label.into())
        .into_any_element()
}

/// A square button with only an icon; its name is its tooltip (and what assistive technology reads).
pub fn icon_button(id: impl Into<ElementId>, p: &Palette, icon: L, tip: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let tip: SharedString = tip.into();
    let (hover, ring) = (p.secondary_hover, focus_ring(p));
    let face = div()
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
        .tooltip(move |w, cx| Tooltip::new(tip.clone()).build(w, cx))
        .child(Icon::new(icon).size(px(16.)).text_color(p.text_secondary))
        .on_click(move |_, window, cx| run(window, cx));
    tab_stop(face).into_any_element()
}

/// A small button with only an icon and no fill of its own, for an island or a title bar.
pub fn bar_button(id: impl Into<ElementId>, p: &Palette, icon: L, tip: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let tip: SharedString = tip.into();
    let face = bar_face(id, p, icon, tip.clone()).tooltip(move |w, cx| Tooltip::new(tip.clone()).build(w, cx)).on_click(move |_, window, cx| run(window, cx));
    tab_stop(face).into_any_element()
}

/// The face of a small button named `name`, without its tooltip nor what it does.
pub(super) fn bar_face(id: impl Into<ElementId>, p: &Palette, icon: L, name: SharedString) -> Stateful<Div> {
    let (hover, ring) = (p.secondary_hover, focus_ring(p));
    div()
        .id(id)
        .role(Role::Button)
        .aria_label(name)
        .size(px(26.))
        .flex()
        .flex_shrink_0()
        .items_center()
        .justify_center()
        .cursor_pointer()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .hover(move |s| s.bg(hover))
        .focus_visible(move |s| s.border_color(ring))
        .child(Icon::new(icon).size(px(15.)).text_color(p.text_secondary))
        // (a bar under it may drag the window: the press stays here)
        .on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation())
}
