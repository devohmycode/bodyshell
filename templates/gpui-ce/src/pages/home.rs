//! The page the app opens on, laid out as the home page of the zgx template: three tiles to the main pages, three to
//! the AI agents' pages, where to go from here, and a note.

// @bodyshell:if gallery
use gpui_kit::assets::IconName as L;
// @bodyshell:end
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::*;

use crate::app::{Page, Shell, act};
use crate::controls;
use crate::theme::{self, Palette};
use crate::i18n::{tr, tr_with};

/// A tile that leads to a page: its icon in the accent, its name and a line under it.
fn tile(p: &Palette, page: Page, text: &str, cx: &Context<Shell>) -> AnyElement {
    let (hover, ring) = (p.tile_hover, controls::focus_ring(p));
    let go = act(cx, move |this, cx| this.go(page, cx));
    let tile = v_flex()
        .id(("home-tile", Page::ALL.iter().position(|q| *q == page).unwrap_or(usize::MAX)))
        .relative()
        .flex_1()
        .min_w(px(180.))
        .min_h(px(132.))
        .p_4()
        .gap_1()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.divider)
        .cursor_pointer()
        .hover(move |s| s.bg(hover))
        .focus_visible(move |s| s.border_color(ring))
        .child(Icon::new(page.icon()).size(px(20.)).text_color(p.accent))
        .child(div().pt_2().text_size(rems(15. / 13. * 0.875)).font_weight(FontWeight::SEMIBOLD).child(page.title()))
        .child(div().text_sm().text_color(p.text_secondary).child(text.to_string()))
        .children(theme::sheen(p))
        .on_click(move |_, window, cx| go(window, cx));
    controls::tab_stop(tile).into_any_element()
}

/// One numbered step of "getting started".
fn step(p: &Palette, number: u32, text: &str) -> AnyElement {
    h_flex()
        .gap_3()
        .items_start()
        .child(div().size(px(16.)).mt(px(1.)).flex_shrink_0().flex().items_center().justify_center().rounded_full().bg(p.secondary_bg).text_xs().text_color(p.text_secondary).child(number.to_string()))
        .child(div().flex_1().min_w_0().text_sm().text_color(p.text_secondary).child(text.to_string()))
        .into_any_element()
}

pub fn render(_shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let tiles = h_flex()
        .w_full()
        .pt_3()
        .gap_3()
        .flex_wrap()
        .items_stretch()
        .child(tile(p, Page::Appearance, tr("Light or dark, accent, frosted glass, fonts and text size."), cx))
        // @bodyshell:if gallery
        .child(tile(p, Page::Components, tr("Buttons, fields, menus, dialog: the base controls."), cx))
        .child(tile(p, Page::Glass, tr("Panels that blur what is under them, inside the window."), cx))
        // @bodyshell:end
        ;

    // @bodyshell:if agents
    let agents = h_flex()
        .w_full()
        .gap_3()
        .flex_wrap()
        .items_stretch()
        .child(tile(p, Page::Chat, tr("A session with an agent: thinking, tools, approvals, and the composer with / and @."), cx))
        .child(tile(p, Page::Orchestration, tr("An agent that hands work to sub-agents, as a graph and a timeline."), cx))
        .child(tile(p, Page::Browser, tr("A browser an agent drives, which asks before it pays."), cx));
    // @bodyshell:end

    let steps = v_flex()
        .gap_3()
        .child(step(p, 1, tr("Add a page: a variant of Page in src/app.rs, then its content in src/pages/.")))
        .child(step(p, 2, tr("Change the look: colours, corners and fonts are in src/theme.rs, or in a theme folder (theme.toml), with no rebuild.")))
        .child(step(p, 3, tr("Rename the app: the README lists every place its name is written.")));

    vec![
        controls::page_header(
            p,
            &tr_with("Welcome to {app}", &[("app", &crate::APP_NAME)]),
            tr("A starting point for a Rust desktop app with GPUI Community Edition, in Graphite: a window of grey glass where the page rests, a library of themes, smoothed corners, appearance settings that are remembered, and frosted panels."),
        ),
        tiles.into_any_element(),
        // @bodyshell:if agents
        controls::section(p, tr("AI agents")),
        agents.into_any_element(),
        // @bodyshell:end
        controls::section(p, tr("Getting started")),
        steps.into_any_element(),
        // @bodyshell:if gallery
        div().h(px(12.)).into_any_element(),
        controls::banner(
            p,
            L::Info,
            tr("The blur is drawn inside the window"),
            tr("Open a menu or the dialog of the Components page: its panel blurs the page under it. GPUI alone does not, gpui-ce adds it."),
            false,
        ),
        // @bodyshell:end
    ]
}
