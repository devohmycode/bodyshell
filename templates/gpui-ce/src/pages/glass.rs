//! Frosted glass inside the window: what gpui-ce draws and upstream GPUI does not. A scene of colours with the two
//! kinds of glass over it (and the same tint with no blur, to compare), the controls that wear the glass, blurred
//! content, and an island resting over the foot of the page.
//!
//! The two kinds of glass are those of the look (`theme::Glass`): the theme's tint, a sheen along the top.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::app::{Shell, act};
use crate::controls::{self, ButtonKind, Choice};
use crate::settings;
use crate::theme::{self, Glass, Palette};
use crate::i18n::{tr, tr_key, tr_with};

const MENU_LABELS: [&str; 3] = [tr_key("Duplicate"), tr_key("Rename"), tr_key("Export")];
const VIEW_LABELS: [&str; 3] = [tr_key("List"), tr_key("Grid"), tr_key("Columns")];

/// A disc of colour in the scene.
fn disc(color: u32, size: f32, left: f32, top: f32) -> Div {
    div().absolute().left(px(left)).top(px(top)).size(px(size)).rounded_full().bg(theme::hex(color))
}

/// A panel over the scene, with what it is written on it: its `label`, and under it how it is made.
fn sample(panel: Div, p: &Palette, left: f32, label: &str, recipe: &str) -> Div {
    panel
        .absolute()
        .left(px(left))
        .top(px(52.))
        .w(px(200.))
        .p_3()
        .gap_1()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .text_color(p.text)
        .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(label.to_string()))
        .child(div().text_xs().text_color(p.text_secondary).child(recipe.to_string()))
        .child(h_flex().pt_2().gap_2().items_center().child(Icon::new(L::Copy).size(px(15.)).text_color(p.text_secondary)).child(div().text_sm().child(tr("Duplicate"))))
        .child(h_flex().gap_2().items_center().child(Icon::new(L::Pencil).size(px(15.)).text_color(p.text_secondary)).child(div().text_sm().child(tr("Rename"))))
}

/// The scene: colours, shapes and a line of large text, with three panels over it.
fn scene(p: &Palette) -> AnyElement {
    let sharp = v_flex().bg(p.menu_tint).border_1().border_color(p.border);
    div()
        .relative()
        .w_full()
        .h(px(232.))
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .overflow_hidden()
        .border_1()
        .border_color(p.divider)
        .bg(linear_gradient(135., linear_color_stop(theme::hex(0x4D3B84), 0.), linear_color_stop(theme::hex(0x058A98), 1.)))
        .child(disc(0xF4925E, 150., 28., -64.))
        .child(disc(0xEC83B7, 110., 170., 140.))
        .child(disc(0xE9A64B, 84., 330., 20.))
        .child(disc(0x73C580, 130., 430., 130.))
        .child(disc(0x74ACFE, 96., 620., 16.))
        // (the large line runs behind the three panels: blurred under the first two, sharp under the third)
        .child(div().absolute().left(px(20.)).top(px(84.)).text_size(px(54.)).line_height(px(60.)).font_weight(FontWeight::BOLD).text_color(white()).whitespace_nowrap().child(tr("Bodyshell · frosted glass · gpui-ce")))
        .child(sample(theme::glass(v_flex(), p, Glass::Menu), p, 24., tr("Menu"), &tr_with("Menu tint, {blur} px blur", &[("blur", &f32::from(Glass::Menu.blur()))])))
        .child(sample(theme::glass(v_flex(), p, Glass::Island), p, 248., tr("Island"), &tr_with("Island tint, {blur} px blur", &[("blur", &f32::from(Glass::Island.blur()))])))
        .child(sample(sharp, p, 472., tr("No blur"), tr("The menu tint, alone")))
        .into_any_element()
}

/// A scene with a card of the page over it: blurred with the "Glass cards" setting, the tint alone without it.
fn card_scene(p: &Palette) -> AnyElement {
    let blur = theme::card_blur(p);
    let recipe = if blur > px(0.) {
        tr_with("Glass cards, {blur} px blur", &[("blur", &f32::from(blur))])
    } else {
        tr("Glass cards off: the tint alone").to_string()
    };
    div()
        .relative()
        .w_full()
        .h(px(150.))
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .overflow_hidden()
        .border_1()
        .border_color(p.divider)
        .bg(linear_gradient(135., linear_color_stop(theme::hex(0x7C5FD0), 0.), linear_color_stop(theme::hex(0xC25A14), 1.)))
        .child(disc(0x73C580, 120., 40., -30.))
        .child(disc(0x74ACFE, 90., 260., 70.))
        .child(disc(0xEC83B7, 110., 480., -20.))
        .child(div().absolute().left(px(24.)).top(px(46.)).text_size(px(54.)).line_height(px(60.)).font_weight(FontWeight::BOLD).text_color(white()).whitespace_nowrap().child(crate::APP_NAME))
        .child(
            controls::shell(p)
                .absolute()
                .left(px(120.))
                .top(px(28.))
                .w(px(280.))
                .p_4()
                .gap_1()
                .text_color(p.text)
                .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(tr("A card over the scene")))
                .child(div().text_xs().text_color(p.text_secondary).child(recipe)),
        )
        .into_any_element()
}

/// A few lines for the island to rest over: they pass under it as the page scrolls.
fn filler(p: &Palette) -> AnyElement {
    let swatch = |color: u32, name: &str| {
        h_flex()
            .flex_1()
            .min_w(px(150.))
            .h(px(56.))
            .px_4()
            .items_center()
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .bg(theme::hex(color))
            .text_sm()
            .font_weight(FontWeight::SEMIBOLD)
            .text_color(theme::hex(0x0B0B0C))
            .child(name.to_string())
    };
    v_flex()
        .w_full()
        .gap_3()
        .child(h_flex().w_full().gap_3().flex_wrap().child(swatch(0xAD98FE, tr("Violet"))).child(swatch(0xF4925E, tr("Orange"))).child(swatch(0x73C580, tr("Green"))).child(swatch(0x74ACFE, tr("Blue"))))
        .child(h_flex().w_full().gap_3().flex_wrap().child(swatch(0xEC83B7, tr("Pink"))).child(swatch(0xE9A64B, tr("Amber"))).child(swatch(0x51BFCE, tr("Cyan"))).child(swatch(0xF9837B, tr("Red"))))
        .child(div().text_sm().text_color(p.text_secondary).child(
            tr("Scroll the page: these colours and this text pass under the island, which blurs them as they go. The blur follows what is under it frame by frame, with nothing frozen."),
        ))
        .into_any_element()
}

/// The island kept over the foot of the page (`Shell::content` places it).
pub fn island(_shell: &Shell, p: &Palette, cx: &mut Context<Shell>) -> AnyElement {
    let said = |name: &'static str| act(cx, move |this, _| this.demo.last_action = tr_with("Island: {action}", &[("action", &tr(name))]).into());
    controls::island(
        p,
        vec![
            controls::bar_button("island-search", p, L::Search, tr("Search"), said(tr_key("Search"))),
            controls::bar_button("island-add", p, L::Plus, tr("Add"), said(tr_key("Add"))),
            controls::bar_button("island-star", p, L::Star, tr("Add to favourites"), said(tr_key("Add to favourites"))),
            div().w(px(1.)).h(px(16.)).mx_1().bg(p.border).into_any_element(),
            controls::bar_button("island-share", p, L::Share2, tr("Share"), said(tr_key("Share"))),
            controls::bar_button("island-delete", p, L::Trash, tr("Delete"), said(tr_key("Delete"))),
        ],
    )
    .child(controls::toasts_above())
    .into_any_element()
}

pub fn render(shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let (private, choice) = (shell.demo.private, shell.demo.choice.min(VIEW_LABELS.len() - 1));
    let last_action = shell.demo.last_action.clone();
    let glass_on = settings::get(cx).effective_glass();
    let card_glass_on = settings::get(cx).effective_card_glass();

    let menu_pick = {
        let shell = cx.entity().downgrade();
        move |i: usize, _: &mut Window, cx: &mut App| {
            let _ = shell.update(cx, |this, cx| {
                this.demo.last_action = tr_with("Menu: {item}", &[("item", &tr(MENU_LABELS[i]))]).into();
                cx.notify();
            });
        }
    };
    let menu = controls::menu_button(
        "glass-menu",
        p,
        tr("Open the menu"),
        vec![Choice::new(tr(MENU_LABELS[0])).icon(L::Copy), Choice::new(tr(MENU_LABELS[1])).icon(L::Pencil), Choice::new(tr(MENU_LABELS[2])).icon(L::Download)],
        menu_pick,
        cx,
    );
    let view_pick = {
        let shell = cx.entity().downgrade();
        move |i: usize, _: &mut Window, cx: &mut App| {
            let _ = shell.update(cx, |this, cx| {
                this.demo.choice = i;
                cx.notify();
            });
        }
    };
    let list = controls::dropdown("glass-list", p, choice, VIEW_LABELS.iter().map(|l| SharedString::from(tr(l))).collect(), view_pick, cx);

    // The controls sit over a strip of colour, so their open panel has something to blur.
    let stage = h_flex()
        .w_full()
        .p_4()
        .gap_3()
        .flex_wrap()
        .items_center()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(p.divider)
        .bg(linear_gradient(90., linear_color_stop(theme::hex(0xC25A14), 0.), linear_color_stop(theme::hex(0x7C5FD0), 1.)))
        .child(menu)
        .child(list)
        .child(controls::button_of("glass-dialog", p, ButtonKind::Primary, Some(L::AppWindow), tr("Open the dialog"), act(cx, |this, _| this.dialog_open = true)));

    let secret = div()
        .text_sm()
        .font_family(crate::ai::look::mono())
        .when(private, |d| d.blur(px(5.)))
        .child("4970 1234 5678 9012");

    vec![
        controls::page_header(
            p,
            tr("Frosted glass"),
            tr("A glass panel blurs what is under it, inside the window: a tint over a blur, a fine edge, a shadow. GPUI alone does not draw this blur, gpui-ce adds it. The theme's tint, a one-pixel sheen along the top and smoothed corners: that is the look of the glass."),
        ),
        controls::section(p, tr("The two glasses, over a scene of colours")),
        scene(p),
        controls::section(p, tr("In the controls")),
        stage.into_any_element(),
        div().text_xs().text_color(p.text_secondary).child(tr_with("Last action: {action}", &[("action", &last_action)])).into_any_element(),
        controls::section(p, tr("Content can be blurred too")),
        controls::card(
            p,
            if private { L::EyeOff } else { L::Eye },
            tr("Hidden text"),
            Some(tr("A blur laid on the text itself, which the switch lifts")),
            h_flex().gap_4().items_center().child(secret).child(controls::switch("glass-private", p, private, act(cx, |this, _| this.demo.private = !this.demo.private))).into_any_element(),
        ),
        controls::section(p, tr("Setting")),
        controls::card(
            p,
            L::Blend,
            tr("Frosted glass"),
            Some(tr("The same setting as in Appearance. Without it, menus, the dialog and islands are opaque.")),
            controls::switch("glass-setting", p, glass_on, |_, cx| settings::update(cx, |s| s.glass = Some(!s.effective_glass()))),
        ),
        controls::section(p, tr("Glass cards")),
        card_scene(p),
        controls::card(
            p,
            L::LayoutGrid,
            tr("Glass cards"),
            Some(tr("The same setting as in Appearance. Without it, the cards are a tint with no blur.")),
            controls::switch("glass-card-setting", p, card_glass_on, |_, cx| settings::update(cx, |s| s.card_glass = Some(!s.effective_card_glass()))),
        ),
        super::appearance::tint_card("glass-window-tint", p, cx),
        controls::section(p, tr("Under the island")),
        filler(p),
        div().h(px(40.)).into_any_element(),
    ]
}
