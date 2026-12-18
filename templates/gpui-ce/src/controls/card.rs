//! The card: a framed group on the cards' surface, with a title, content and actions, or a setting row (an icon, a
//! title, a line under it and its control at the right).

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::theme::{self, Palette};

/// The narrowest a setting's words (its title and the line under it) are drawn, logical px. Below it the control goes
/// to a line of its own under the words ([`beside`]), as a form does on a narrow page.
pub const WORDS_MIN: f32 = 120.0;

/// A setting's control, placed after its words: it keeps its own width, stays at the right end, and wraps to a line of
/// its own when the row is too narrow for both. It is never wider than the row.
pub fn beside(control: AnyElement) -> Div {
    h_flex().flex_shrink_0().max_w_full().ml_auto().child(control)
}

pub fn card_body(p: &Palette, icon: L, title: SharedString, desc: Option<SharedString>, control: Option<AnyElement>) -> Div {
    h_flex()
        .min_h(px(64.))
        .px_4()
        .py_3()
        .gap_x_4()
        .gap_y_2()
        .items_center()
        .flex_wrap()
        .child(
            // (the picture and the words stay together: it is the control that wraps)
            h_flex()
                .flex_1()
                .min_w(px(WORDS_MIN + 34.))
                .gap_4()
                .items_center()
                .child(Icon::new(icon).size(px(18.)).flex_shrink_0().text_color(p.text))
                .child(
                    v_flex()
                        .flex_1()
                        .min_w_0()
                        .gap_0p5()
                        .child(div().text_sm().child(title))
                        .children(desc.map(|d| div().text_xs().text_color(p.text_secondary).child(d))),
                ),
        )
        .children(control.map(beside))
}

/// The surface of a card: its tint, and with the "Glass cards" setting a blur of what is under it.
pub fn shell(p: &Palette) -> Div {
    let blur = theme::card_blur(p);
    v_flex()
        .relative()
        .w_full()
        .rounded(theme::radius())
        .rounded_smoothing(theme::smoothing())
        .bg(p.tile_bg)
        .when(blur > px(0.), |d| d.backdrop_blur(blur))
        .border_1()
        .border_color(p.divider)
        .children(theme::sheen(p))
}

/// A card with free content: a padded surface to put a few controls on.
pub fn panel(p: &Palette) -> Div {
    shell(p).p_4().gap_3()
}

/// One setting row: an icon, a title, a line under it, and the control at the right.
pub fn card(p: &Palette, icon: L, title: &str, desc: Option<&str>, control: AnyElement) -> AnyElement {
    shell(p).child(card_body(p, icon, title.to_string().into(), desc.map(|d| d.to_string().into()), Some(control))).into_any_element()
}

/// A card of the page's own: a title, its content, and actions at its foot, on the surface cards wear.
pub fn card_with(p: &Palette, title: impl Into<SharedString>, content: AnyElement, actions: Vec<AnyElement>) -> AnyElement {
    let foot = (!actions.is_empty()).then(|| h_flex().pt_1().gap_2().justify_end().children(actions));
    panel(p).child(div().text_base().font_weight(FontWeight::SEMIBOLD).child(title.into())).child(content).children(foot).into_any_element()
}
