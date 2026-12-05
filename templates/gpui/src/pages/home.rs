//! The page the app opens on: what the template holds, and where to go from here.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::*;

use crate::app::{Page, Shell, act};
use crate::controls::{self, ButtonKind};
use crate::i18n::{tr, tr_with};
use crate::theme::{self, Palette};

/// One numbered step of the "getting started" card.
fn step(p: &Palette, number: u32, title: &str, text: &str) -> AnyElement {
    h_flex()
        .px_4()
        .py_3()
        .gap_4()
        .items_start()
        .child(
            div()
                .size(px(24.))
                .flex_shrink_0()
                .flex()
                .items_center()
                .justify_center()
                .rounded_full()
                .bg(p.accent)
                .text_xs()
                .font_weight(FontWeight::SEMIBOLD)
                .text_color(p.accent_text)
                .child(number.to_string()),
        )
        .child(
            v_flex()
                .flex_1()
                .min_w_0()
                .gap_0p5()
                .child(div().text_sm().child(title.to_string()))
                .child(div().text_xs().text_color(p.text_secondary).child(text.to_string())),
        )
        .into_any_element()
}

pub fn render(_shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let hero = h_flex()
        .w_full()
        .p_5()
        .gap_5()
        .items_center()
        .rounded(theme::RADIUS)
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.border)
        .child(div().size(px(56.)).flex_shrink_0().flex().items_center().justify_center().rounded(theme::RADIUS).bg(p.accent).child(Icon::new(L::Shapes).size(px(28.)).text_color(p.accent_text)))
        .child(
            v_flex()
                .flex_1()
                .min_w_0()
                .gap_1()
                .child(div().text_lg().font_weight(FontWeight::SEMIBOLD).child(tr("A base ready to use")))
                .child(div().text_sm().text_color(p.text_secondary).child(
                    tr("A window with its title bar and its navigation pane, a Fluent palette in light, dark and black, base controls and an appearance settings page that remembers your choices."),
                )),
        )
        .child(controls::button_of("home-appearance", p, ButtonKind::Accent, Some(L::Palette), tr("Customise"), act(cx, |this, cx| this.go(Page::Appearance, cx))));

    let steps = controls::shell(p)
        .child(step(p, 1, tr("Rename the application"), tr("The name, the settings folder and the icon are changed in a few places, listed in the README.")))
        .child(div().h(px(1.)).bg(p.divider))
        .child(step(p, 2, tr("Add a page"), tr("A variant of Page in src/app.rs, then its content in src/pages/.")))
        .child(div().h(px(1.)).bg(p.divider))
        .child(step(p, 3, tr("Build with the controls"), tr("In src/controls.rs, each control is a function that returns an element drawn on the palette.")));

    vec![
        controls::page_header(p, &tr_with("Welcome to {name}", &[("name", &crate::APP_NAME)]), tr("A starting point for a desktop application in Rust with GPUI.")),
        hero.into_any_element(),
        controls::section(p, tr("What the template holds")),
        // @bodyshell:if gallery
        controls::card(
            p,
            L::LayoutGrid,
            tr("Components"),
            Some(tr("Buttons, fields, lists, slider, cards, dialog, menu and tooltips")),
            controls::button("home-components", p, tr("View"), act(cx, |this, cx| this.go(Page::Components, cx))),
        ),
        // @bodyshell:end
        controls::card(
            p,
            L::Palette,
            tr("Appearance"),
            Some(tr("Theme, accent colour, window material, animations, font and text size")),
            controls::button("home-settings", p, tr("Adjust"), act(cx, |this, cx| this.go(Page::Appearance, cx))),
        ),
        controls::card(
            p,
            L::SwatchBook,
            tr("Theme folders"),
            Some(tr("Your own colours in a theme.toml file, without recompiling")),
            controls::button("home-themes", p, tr("Open the folder"), |_, cx| super::open_folder(crate::themes::dir(), cx)),
        ),
        controls::section(p, tr("Getting started")),
        steps.into_any_element(),
    ]
}
