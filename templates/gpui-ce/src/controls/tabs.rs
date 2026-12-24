//! Tabs: a row that switches between the panels of one page. The chosen tab rests on a raised thumb in the row's track
//! (Zeron's segmented look, which the agent pages use too). The row is one stop of the Tab key; the arrows, Home and
//! End move the choice. With [`tabs_icons`], each tab is an icon named by its tooltip.

use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::component::h_flex;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use super::focus::tab_stop;
use super::keys::step;
use crate::theme::{self, Palette};

/// What a tab shows: a word, or an icon and the name its tooltip gives.
enum Face {
    Text(SharedString),
    Icon(L, SharedString),
}

/// A row of tabs with words. `pick` gets the tab chosen, by a click or a key.
pub fn tabs(id: &'static str, p: &Palette, labels: &[impl Into<SharedString> + Clone], chosen: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static) -> AnyElement {
    row(id, p, labels.iter().map(|l| Face::Text(l.clone().into())).collect(), chosen, pick)
}

/// A row of tabs with icons, each named by its tooltip (a grid or a list, a preview or the code).
pub fn tabs_icons(id: &'static str, p: &Palette, options: &[(L, impl Into<SharedString> + Clone)], chosen: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static) -> AnyElement {
    row(id, p, options.iter().map(|(icon, tip)| Face::Icon(*icon, tip.clone().into())).collect(), chosen, pick)
}

fn row(id: &'static str, p: &Palette, faces: Vec<Face>, chosen: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static) -> AnyElement {
    let pick = Rc::new(pick);
    let len = faces.len();
    let (thumb, lift, hover, ring) = (p.tile_hover, p.shadow, p.text, focus_ring(p));
    let key_pick = pick.clone();
    let row = h_flex()
        .id(id)
        .role(Role::TabList)
        .h(px(30.))
        .p(px(3.))
        .gap(px(2.))
        .flex_shrink_0()
        .rounded(theme::radius_sm())
        .rounded_smoothing(theme::smoothing())
        .bg(p.secondary_bg)
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            if ev.keystroke.modifiers.modified() {
                return;
            }
            if let Some(i) = step(chosen, len, ev.keystroke.key.as_str(), true, 1) {
                if i != chosen {
                    key_pick(i, window, cx);
                }
                cx.stop_propagation();
            }
        })
        .children(faces.into_iter().enumerate().map(|(i, face)| {
            let pick = pick.clone();
            let on = i == chosen;
            let ink = if on { p.text } else { p.text_secondary };
            let tab = div()
                .id((id, i))
                .role(Role::Tab)
                .aria_selected(on)
                .aria_position_in_set(i + 1)
                .aria_size_of_set(len)
                .h_full()
                .flex()
                .items_center()
                .justify_center()
                .rounded(px(6.))
                .cursor_pointer()
                .when(on, |d| {
                    d.bg(thumb)
                        .shadow(vec![BoxShadow { color: lift.into(), offset: point(px(0.), px(1.)), blur_radius: px(2.), spread_radius: px(0.), inset: false }])
                        .aria_active_descendant()
                })
                .on_click(move |_, window, cx| pick(i, window, cx));
            match face {
                Face::Text(label) => tab
                    .px_3()
                    .text_xs()
                    .font_weight(FontWeight::MEDIUM)
                    .text_color(ink)
                    .when(!on, |d| d.hover(move |s| s.text_color(hover)))
                    .aria_label(label.clone())
                    .child(label)
                    .into_any_element(),
                Face::Icon(icon, tip) => tab
                    .w(px(30.))
                    .aria_label(tip.clone())
                    .tooltip(move |w, cx| Tooltip::new(tip.clone()).build(w, cx))
                    .child(Icon::new(icon).size(px(14.)).text_color(ink))
                    .into_any_element(),
            }
        }));
    tab_stop(row).into_any_element()
}
