//! AI agents > Browser: a browser inside the app, driven by an agent. The agent's pointer moves over the page and
//! clicks, its steps are listed on a glass panel floating over the site, it stops and asks before paying, and you
//! can pause it, move it on a step, take the controls back, or see the page as the agent reads it (its targets,
//! numbered).
//!
//! The site is drawn here (a mock shop, `maison-lumen.exemple`): put your web view in its place, and drive the
//! steps from your agent's actions (`BROWSER_STEPS` in `src/pages/agents.rs`).

use std::time::Duration;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::ai::chat::Leave;
use crate::ai::look::{self, Status};
use crate::ai::provider;
use crate::app::{Shell, act};
use crate::controls::{self, ButtonKind};
use crate::pages::agents::{BROWSER_LAST, BROWSER_STEPS};
use crate::theme::{self, Glass, Palette, hex};
use crate::i18n::{tr, tr_key};

/// The width of the agent's panel, floating at the right of the page.
const PANEL_W: f32 = 300.;

/// The shop's own colours: a site keeps its look whatever the app's theme.
const SHOP_BG: u32 = 0xFBF8F3;
const SHOP_INK: u32 = 0x2B2622;
const SHOP_MUTED: u32 = 0x7A6F66;
const SHOP_LINE: u32 = 0xE9E2D8;
const BRASS: u32 = 0xB8893B;

/// What can be pressed on each screen, as the agent reads it: where (shares of the page), how large, and its name.
const TARGETS: [&[(f32, f32, f32, f32, &str)]; 4] = [
    &[(0.50, 0.075, 280., 36., tr_key("Search")), (0.93, 0.075, 36., 36., tr_key("Cart")), (0.17, 0.44, 120., 36., tr_key("Discover"))],
    &[(0.50, 0.075, 280., 36., tr_key("Search")), (0.93, 0.075, 36., 36., tr_key("Cart")), (0.20, 0.40, 180., 200., tr_key("Halo lamp")), (0.50, 0.40, 180., 200., tr_key("Arc lamp")), (0.80, 0.40, 180., 200., tr_key("Fold lamp"))],
    &[(0.50, 0.075, 280., 36., tr_key("Search")), (0.93, 0.075, 36., 36., tr_key("Cart")), (0.56, 0.47, 30., 30., tr_key("Black")), (0.66, 0.47, 30., 30., tr_key("Brass")), (0.76, 0.47, 30., 30., tr_key("White")), (0.72, 0.66, 240., 44., tr_key("Add to cart"))],
    &[(0.50, 0.075, 280., 36., tr_key("Search")), (0.93, 0.075, 36., 36., tr_key("Cart")), (0.72, 0.70, 220., 42., tr_key("Pay"))],
];

/// A box centred on a point of the page (shares of its width and height).
fn at(x: f32, y: f32, w: f32, h: f32) -> Div {
    div().absolute().left(relative(x)).top(relative(y)).ml(px(-w / 2.)).mt(px(-h / 2.)).w(px(w)).h(px(h))
}

pub fn render(shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> AnyElement {
    let colored = provider::colored(cx);
    let ai = &shell.ai;
    let step = ai.step.min(BROWSER_LAST);
    let screen = BROWSER_STEPS[step].screen as usize;
    let driving = !ai.human;
    v_flex()
        .size_full()
        .child(chrome(shell, p, step, colored, cx))
        .child(
            div()
                .relative()
                .flex_1()
                .min_h_0()
                .overflow_hidden()
                .bg(hex(SHOP_BG))
                .child(site(screen, step, ai.pay))
                .when(ai.annotate, |d| d.child(annotations(screen, p)))
                .when(driving, |d| d.child(agent_pointer(p, step, colored)).child(driving_frame(p, colored)))
                .child(panel(shell, p, step, colored, cx))
                .child(island(shell, p, step, cx)),
        )
        .into_any_element()
}

// ---------------------------------------------------------------- the browser's frame

/// The tabs and the toolbar: back, forward, reload, the address, who drives, and the agent's view.
fn chrome(shell: &Shell, p: &Palette, step: usize, colored: bool, cx: &mut Context<Shell>) -> AnyElement {
    let ai = &shell.ai;
    let claude = provider::find("claude");
    let working = !ai.human && ai.playing;
    let tab = |i: usize, title: &'static str, letter: &'static str, color: u32, active: bool| {
        h_flex()
            .id(("browser-tab", i))
            .h(px(32.))
            .w(px(210.))
            .px_3()
            .gap_2()
            .items_center()
            .rounded_t(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .when(active, |d| d.bg(p.tile_bg).border_1().border_b_0().border_color(p.divider))
            .when(!active, |d| d.text_color(p.text_secondary))
            .child(div().size(px(16.)).flex_shrink_0().rounded(px(4.)).bg(hex(color)).flex().items_center().justify_center().text_size(px(10.)).font_weight(FontWeight::BOLD).text_color(white()).child(letter))
            .child(div().flex_1().min_w_0().text_sm().truncate().child(title))
            .when(active && working, |d| d.child(controls::slow_spinner("tab-agent", p, 13., Status::Working.label())))
            .when(active && !working && !ai.human, |d| d.child(provider::mark(p, claude, 13., colored)))
            .child(Icon::new(L::X).size(px(12.)).text_color(p.text_tertiary))
    };
    let address = tr(BROWSER_STEPS[step].address);
    let (host, path) = address.split_once('/').map(|(h, rest)| (h, format!("/{rest}"))).unwrap_or((address, String::new()));
    let driver: AnyElement = if ai.human {
        look::h_flex_row()
            .h(px(24.))
            .px_2()
            .gap_1()
            .rounded_full()
            .bg(p.secondary_bg)
            .text_xs()
            .font_weight(FontWeight::MEDIUM)
            .text_color(p.text_secondary)
            .child(Icon::new(L::Hand).size(px(12.)))
            .child(tr("You have the controls"))
            .into_any_element()
    } else {
        provider::chip(p, claude, Some(tr("Driven by Claude")), colored).into_any_element()
    };
    v_flex()
        .w_full()
        .flex_shrink_0()
        .border_b_1()
        .border_color(p.divider)
        .child(
            h_flex()
                .h(px(40.))
                .px_2()
                .pt_2()
                .gap_1()
                .items_end()
                .child(tab(0, tr("Maison Lumen · Lamps"), "L", BRASS, true))
                .child(tab(1, tr("API v2 docs"), "D", 0x5E6AD5, false))
                .child(div().pb_1().child(controls::bar_button("tab-new", p, L::Plus, tr("New tab"), |_, _| {}))),
        )
        .child(
            h_flex()
                .h(px(44.))
                .px_2()
                .gap_1()
                .items_center()
                .bg(p.tile_bg)
                .border_t_1()
                .border_color(p.divider)
                .child(controls::bar_button("nav-back", p, L::ArrowLeft, tr("Back"), |_, _| {}))
                .child(controls::bar_button("nav-fwd", p, L::ArrowRight, tr("Forward"), |_, _| {}))
                .child(controls::bar_button("nav-reload", p, L::RotateCw, tr("Reload"), |_, _| {}))
                .child(
                    h_flex()
                        .flex_1()
                        .min_w_0()
                        .h(px(30.))
                        .px_3()
                        .mx_1()
                        .gap_2()
                        .items_center()
                        .rounded_full()
                        .bg(p.secondary_bg)
                        .child(Icon::new(L::Lock).size(px(12.)).text_color(p.text_tertiary))
                        .child(div().text_sm().child(host.to_string()))
                        .child(div().flex_1().min_w_0().text_sm().text_color(p.text_tertiary).truncate().child(path)),
                )
                .child(driver)
                .child(
                    div()
                        .id("annotate")
                        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
                        .when(ai.annotate, |d| d.bg(look::alpha(p.accent, 0.16)))
                        .child(controls::bar_button("annotate-btn", p, L::ScanEye, tr("What the agent sees"), act(cx, |this, _| this.ai.annotate = !this.ai.annotate))),
                ),
        )
        .into_any_element()
}

// ---------------------------------------------------------------- the site

/// The shop's page for a screen: its header, then its home, its search, a product, or the cart.
fn site(screen: usize, step: usize, pay: Leave) -> AnyElement {
    let (ink, muted, line) = (hex(SHOP_INK), hex(SHOP_MUTED), hex(SHOP_LINE));
    // the query, typed letter by letter at the step that types it
    let query = tr("desk lamp");
    let search: AnyElement = {
        let field = at(0.50, 0.075, 280., 36.).flex().items_center().gap_2().px_3().rounded_full().bg(white()).border_1().border_color(line).child(Icon::new(L::Search).size(px(14.)).text_color(muted));
        match step {
            0 | 1 => field.child(div().text_sm().text_color(muted).child(tr("Search for a lamp…"))).when(step == 1, |d| d.border_color(hex(BRASS))).into_any_element(),
            2 => field
                .border_color(hex(BRASS))
                .with_animation(("typing", step), Animation::new(Duration::from_millis(1100)), move |d, t| {
                    let n = ((query.chars().count() as f32) * t).round() as usize;
                    d.child(div().text_sm().text_color(ink).child(query.chars().take(n).collect::<String>()))
                })
                .into_any_element(),
            _ => field.child(div().text_sm().text_color(ink).child(query)).into_any_element(),
        }
    };
    let in_cart = step >= 6;
    let header = div()
        .absolute()
        .top_0()
        .left_0()
        .size_full()
        .child(
            h_flex()
                .absolute()
                .left(px(28.))
                .top(relative(0.075))
                .mt(px(-12.))
                .gap_2()
                .items_center()
                .child(Icon::new(L::LampDesk).size(px(20.)).text_color(hex(BRASS)))
                .child(div().text_base().font_weight(FontWeight::BOLD).text_color(ink).child("Maison Lumen")),
        )
        .child(search)
        .child(
            at(0.93, 0.075, 36., 36.)
                .flex()
                .items_center()
                .justify_center()
                .rounded_full()
                .child(Icon::new(L::ShoppingCart).size(px(18.)).text_color(ink))
                .when(in_cart, |d| {
                    d.child(div().absolute().top(px(2.)).right(px(0.)).size(px(16.)).rounded_full().bg(hex(BRASS)).flex().items_center().justify_center().text_size(px(10.)).font_weight(FontWeight::BOLD).text_color(white()).child("1"))
                }),
        );
    // the band of colour across the whole page (under the agent's panel too, where the glass blurs it)
    let band = |top: f32, height: f32| {
        div()
            .absolute()
            .left_0()
            .right_0()
            .top(relative(top))
            .h(relative(height))
            .overflow_hidden()
            .bg(linear_gradient(100., linear_color_stop(hex(0xE9A64B), 0.), linear_color_stop(hex(0xD6629E), 1.)))
            .child(div().absolute().right(px(60.)).top(px(-50.)).size(px(220.)).rounded_full().bg(hex(0xF5C283)))
            .child(div().absolute().right(px(220.)).top(px(70.)).size(px(130.)).rounded_full().bg(hex(0xFAA9CF)))
            .child(div().absolute().right(px(10.)).top(px(120.)).size(px(90.)).rounded_full().bg(hex(0xC6BBFE)))
    };
    let product = |x: f32, y: f32, name: &'static str, price: &'static str, tone: u32, lit: bool| {
        v_flex()
            .child(div().h(px(130.)).w_full().rounded(px(10.)).bg(hex(tone)).flex().items_center().justify_center().child(Icon::new(L::LampDesk).size(px(56.)).text_color(hex(0xFFFFFF))))
            .child(div().pt_2().text_sm().font_weight(FontWeight::SEMIBOLD).text_color(ink).child(name))
            .child(div().text_sm().text_color(muted).child(price))
            .p_2()
            .rounded(px(12.))
            .bg(white())
            .border_1()
            .border_color(if lit { hex(BRASS) } else { line })
            .absolute()
            .left(relative(x))
            .top(relative(y))
            .ml(px(-90.))
            .mt(px(-100.))
            .w(px(180.))
            .h(px(200.))
    };
    // the shop's content, at the left of the agent's panel
    let content = div().absolute().top_0().left_0().bottom_0().right(px(PANEL_W + 24.));
    let content = match screen {
        0 => content
            .child(
                v_flex()
                    .absolute()
                    .left(px(32.))
                    .top(relative(0.22))
                    .gap_1()
                    .child(div().text_size(px(32.)).font_weight(FontWeight::BOLD).text_color(white()).child(tr("Winter light")))
                    .child(div().text_base().text_color(white()).child(tr("Brass, linen and blown glass, handmade"))),
            )
            .child(at(0.17, 0.44, 120., 36.).flex().items_center().justify_center().rounded_full().bg(white()).text_sm().font_weight(FontWeight::SEMIBOLD).text_color(ink).child(tr_key("Discover")))
            .child(product(0.2, 0.78, tr_key("Halo lamp"), tr("€89.00"), 0xD9C7B0, false))
            .child(product(0.5, 0.78, tr("Dune pendant"), tr("€149.00"), 0xC9B8D9, false))
            .child(product(0.8, 0.78, tr("Linen sconce"), tr("€64.00"), 0xB9CDBF, false)),
        1 => content
            .child(div().absolute().left(px(32.)).top(relative(0.15)).text_lg().font_weight(FontWeight::SEMIBOLD).text_color(ink).child(tr("12 results for “desk lamp”")))
            .child(product(0.2, 0.40 + 0.02, tr_key("Halo lamp"), tr("€89.00"), 0xD9C7B0, false))
            .child(product(0.5, 0.40 + 0.02, tr("Arc lamp, brass"), tr("€129.00"), 0xC9A66B, true))
            .child(product(0.8, 0.40 + 0.02, tr_key("Fold lamp"), tr("€72.00"), 0xA9B4C2, false)),
        2 => {
            let chosen = step >= 4;
            let swatch = |x: f32, color: u32, on: bool| {
                at(x, 0.47, 30., 30.).rounded_full().bg(hex(color)).border_2().border_color(if on { hex(SHOP_INK) } else { line })
            };
            content
                .child(
                    div()
                        .absolute()
                        .left(px(32.))
                        .top(relative(0.16))
                        .w(relative(0.38))
                        .h(relative(0.68))
                        .rounded(px(14.))
                        .bg(linear_gradient(160., linear_color_stop(hex(0xEBD9BC), 0.), linear_color_stop(hex(0xC9A66B), 1.)))
                        .flex()
                        .items_center()
                        .justify_center()
                        .child(Icon::new(L::LampDesk).size(px(150.)).text_color(hex(0x8A6420))),
                )
                .child(
                    v_flex()
                        .absolute()
                        .left(relative(0.52))
                        .top(relative(0.16))
                        .gap_1()
                        .child(div().text_size(px(24.)).font_weight(FontWeight::BOLD).text_color(ink).child(tr("Arc lamp, brass")))
                        .child(div().text_lg().text_color(ink).child(tr("€129.00")))
                        .child(h_flex().gap_1().items_center().children((0..5).map(|_| Icon::new(L::Star).size(px(13.)).text_color(hex(BRASS)))).child(div().pl_1().text_xs().text_color(muted).child(tr("48 reviews")))),
                )
                .child(div().absolute().left(relative(0.52)).top(relative(0.39)).text_sm().text_color(muted).child(if chosen { tr("Finish: Brass") } else { tr("Finish: choose one") }))
                .child(swatch(0.56, 0x2B2622, false))
                .child(swatch(0.66, 0xC9A66B, chosen))
                .child(swatch(0.76, 0xF4F1EC, false))
                .child(
                    at(0.72, 0.66, 240., 44.)
                        .flex()
                        .items_center()
                        .justify_center()
                        .gap_2()
                        .rounded(px(10.))
                        .bg(hex(SHOP_INK))
                        .text_sm()
                        .font_weight(FontWeight::SEMIBOLD)
                        .text_color(white())
                        .child(Icon::new(if step >= 5 { L::Check } else { L::ShoppingCart }).size(px(15.)).text_color(white()))
                        .child(if step >= 5 { tr("Added to cart") } else { tr("Add to cart") }),
                )
                .child(h_flex().absolute().left(relative(0.60)).top(relative(0.76)).gap_2().items_center().child(Icon::new(L::Truck).size(px(14.)).text_color(muted)).child(div().text_xs().text_color(muted).child(tr("Delivered within 3 days, free"))))
        }
        _ => {
            let paid = matches!(pay, Leave::Once | Leave::Always);
            content
                .child(div().absolute().left(px(32.)).top(relative(0.15)).text_lg().font_weight(FontWeight::SEMIBOLD).text_color(ink).child(tr("Your cart")))
                .child(
                    h_flex()
                        .absolute()
                        .left(px(32.))
                        .top(relative(0.24))
                        .w(relative(0.46))
                        .p_3()
                        .gap_3()
                        .items_center()
                        .rounded(px(12.))
                        .bg(white())
                        .border_1()
                        .border_color(line)
                        .child(div().size(px(64.)).rounded(px(8.)).bg(hex(0xC9A66B)).flex().items_center().justify_center().child(Icon::new(L::LampDesk).size(px(30.)).text_color(white())))
                        .child(v_flex().flex_1().child(div().text_sm().font_weight(FontWeight::SEMIBOLD).text_color(ink).child(tr("Arc lamp, brass"))).child(div().text_xs().text_color(muted).child(tr("Brass finish · quantity 1"))))
                        .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).text_color(ink).child(tr("€129.00"))),
                )
                .child(
                    v_flex()
                        .absolute()
                        .left(relative(0.57))
                        .top(relative(0.24))
                        .w(relative(0.30))
                        .h(relative(0.58))
                        .p_4()
                        .gap_2()
                        .rounded(px(12.))
                        .bg(white())
                        .border_1()
                        .border_color(line)
                        .child(h_flex().justify_between().child(div().text_sm().text_color(muted).child(tr("Subtotal"))).child(div().text_sm().text_color(ink).child(tr("€129.00"))))
                        .child(h_flex().justify_between().child(div().text_sm().text_color(muted).child(tr("Delivery"))).child(div().text_sm().text_color(ink).child(tr("No charge"))))
                        .child(div().h(px(1.)).bg(line))
                        .child(h_flex().justify_between().child(div().text_sm().font_weight(FontWeight::SEMIBOLD).text_color(ink).child(tr("Total"))).child(div().text_sm().font_weight(FontWeight::SEMIBOLD).text_color(ink).child(tr("€129.00"))))
                        .child(div().pt_2().text_xs().text_color(muted).child(tr("Estimated delivery: Thursday 4 December")))
                        .child(h_flex().h(px(32.)).px_3().mt_1().rounded(px(8.)).border_1().border_color(line).items_center().text_xs().text_color(muted).child(tr("Add a promo code")))
                        .child(div().flex_1())
                        .child(h_flex().justify_center().gap_1().items_center().child(Icon::new(L::Lock).size(px(11.)).text_color(muted)).child(div().text_xs().text_color(muted).child(tr("Secure payment")))),
                )
                .child(
                    at(0.72, 0.70, 220., 42.)
                        .flex()
                        .items_center()
                        .justify_center()
                        .gap_2()
                        .rounded(px(10.))
                        .bg(hex(if paid { 0x039062 } else { SHOP_INK }))
                        .text_sm()
                        .font_weight(FontWeight::SEMIBOLD)
                        .text_color(white())
                        .child(Icon::new(if paid { L::Check } else { L::CreditCard }).size(px(15.)).text_color(white()))
                        .child(if paid { tr("Order placed (demo)") } else { tr("Pay €129.00") }),
                )
        }
    };
    // the home's band runs under the panel; on the other screens a wash of colour lies under it
    let backdrop = (screen == 0).then(|| band(0.15, 0.38));
    div()
        .absolute()
        .top_0()
        .left_0()
        .size_full()
        .children(backdrop)
        .child(div().absolute().top(relative(0.15)).left_0().right_0().h(px(1.)).bg(line).when(screen == 0, |d| d.opacity(0.)))
        .when(screen != 0, |d| d.child(div().absolute().top_0().right_0().bottom_0().w(px(PANEL_W + 24.)).bg(linear_gradient(180., linear_color_stop(hex(0xF4E6D0), 0.), linear_color_stop(hex(0xF0D9E6), 1.)))))
        .child(div().absolute().top_0().left_0().bottom_0().right(px(PANEL_W + 24.)).child(header))
        .child(content)
        .into_any_element()
}

// ---------------------------------------------------------------- the agent over the page

/// The agent's pointer: it glides from the last place to the next, then its click spreads in a ring. Hidden while
/// you have the controls.
fn agent_pointer(p: &Palette, step: usize, colored: bool) -> AnyElement {
    let claude = provider::find("claude");
    let color = if colored { claude.identity(p).color } else { hex(SHOP_INK) };
    let to = BROWSER_STEPS[step].at;
    let from = if step == 0 { (0.62, 0.62) } else { BROWSER_STEPS[step - 1].at };
    // the first step loads the page and the third types: no click
    let clicks = step != 0 && step != 2;
    div()
        .absolute()
        .top_0()
        .left_0()
        .bottom_0()
        .right(px(PANEL_W + 24.))
        .with_animation(("agent-pointer", step), Animation::new(Duration::from_millis(1300)), move |d, t| {
            let glide = ease_out_quint()((t / 0.5).min(1.));
            let (x, y) = (from.0 + (to.0 - from.0) * glide, from.1 + (to.1 - from.1) * glide);
            let ring = ((t - 0.5) / 0.5).clamp(0., 1.);
            d.when(clicks && t > 0.5, |d| {
                let r = 6. + 26. * ring;
                d.child(at(to.0, to.1, r * 2., r * 2.).rounded_full().border_2().border_color(look::alpha(color, 0.7 * (1. - ring))).bg(look::alpha(color, 0.15 * (1. - ring))))
            })
            .child(
                div()
                    .absolute()
                    .left(relative(x))
                    .top(relative(y))
                    .ml(px(-3.))
                    .mt(px(-3.))
                    .flex()
                    .items_start()
                    .gap_1()
                    .child(Icon::new(L::MousePointer2).size(px(22.)).text_color(color))
                    .child(div().mt(px(16.)).px(px(7.)).py(px(2.)).rounded_full().bg(color).text_xs().font_weight(FontWeight::SEMIBOLD).text_color(white()).child("Claude")),
            )
        })
        .into_any_element()
}

/// While the agent drives: the page wears its colour at the edge, and a glass note says who has the controls.
fn driving_frame(p: &Palette, colored: bool) -> AnyElement {
    let claude = provider::find("claude");
    let color = if colored { claude.identity(p).color } else { p.text_secondary };
    div()
        .absolute()
        .top_0()
        .left_0()
        .size_full()
        .border_2()
        .border_color(look::alpha(color, 0.85))
        .shadow(vec![BoxShadow { color: look::alpha(color, 0.35).into(), offset: point(px(0.), px(0.)), blur_radius: px(26.), spread_radius: px(0.), inset: true }])
        .child(
            div().absolute().top(px(10.)).left_0().right(px(PANEL_W + 24.)).flex().justify_center().child(
                theme::glass(h_flex(), p, Glass::Island)
                    .h(px(28.))
                    .px_3()
                    .gap_2()
                    .items_center()
                    .rounded_full()
                    .text_xs()
                    .text_color(p.text)
                    .child(provider::mark(p, claude, 13., colored))
                    .child(tr("Claude is controlling this tab"))
                    .child(div().text_color(p.text_tertiary).child(tr("· Take the controls to get them back"))),
            ),
        )
        .into_any_element()
}

/// The page as the agent reads it: each target outlined and numbered.
fn annotations(screen: usize, p: &Palette) -> AnyElement {
    let color = look::hue(p, look::Hue::Sky);
    div()
        .absolute()
        .top_0()
        .left_0()
        .bottom_0()
        .right(px(PANEL_W + 24.))
        .children(TARGETS[screen].iter().enumerate().map(|(i, &(x, y, w, h, name))| {
            at(x, y, w + 8., h + 8.)
                .rounded(px(8.))
                .border_2()
                .border_color(color)
                .bg(look::alpha(color, 0.08))
                .child(
                    h_flex()
                        .absolute()
                        // (above the outline, which is drawn over what it holds)
                        .top(px(-21.))
                        .left(px(-2.))
                        .h(px(18.))
                        .px(px(5.))
                        .gap_1()
                        .rounded(px(5.))
                        .bg(color)
                        .text_xs()
                        .font_weight(FontWeight::SEMIBOLD)
                        .text_color(white())
                        .whitespace_nowrap()
                        .child(format!("{}", i + 1))
                        .child(div().font_weight(FontWeight::NORMAL).child(tr(name))),
                )
        }))
        .into_any_element()
}

// ---------------------------------------------------------------- the agent's panel and controls

/// The agent's panel, glass over the site: the task, each step and its state, and the payment it asks leave for.
fn panel(shell: &Shell, p: &Palette, step: usize, colored: bool, cx: &mut Context<Shell>) -> AnyElement {
    let ai = &shell.ai;
    let claude = provider::find("claude");
    let at_payment = step == BROWSER_LAST;
    let state = if ai.human {
        Status::Waiting
    } else if at_payment {
        match ai.pay {
            Leave::Asked => Status::Approval,
            Leave::Denied => Status::Failed,
            _ => Status::Done,
        }
    } else if ai.playing {
        Status::Working
    } else {
        Status::Waiting
    };
    let state_line = match state {
        Status::Working => tr("Going on alone, step by step"),
        Status::Approval => tr("Waiting for your go to pay"),
        Status::Done => tr("Done: the order is placed"),
        Status::Failed => tr("Stopped: you refused the payment"),
        _ if ai.human => tr("Paused: you have the controls"),
        _ => tr("Paused"),
    };
    let rows = BROWSER_STEPS.iter().enumerate().map(|(i, s)| {
        let (icon, ink): (AnyElement, Hsla) = if i < step || (i == step && matches!(state, Status::Done)) {
            (Icon::new(L::CircleCheck).size(px(14.)).text_color(look::hue(p, look::Hue::Emerald)).into_any_element(), p.text_secondary)
        } else if i == step {
            (look::status_icon(("browser-step", i), p, state, 14.), p.text)
        } else {
            (Icon::new(L::Circle).size(px(14.)).text_color(p.text_tertiary).into_any_element(), p.text_tertiary)
        };
        h_flex()
            .gap_2()
            .py(px(5.))
            .items_center()
            .child(icon)
            .child(div().flex_1().min_w_0().text_sm().text_color(ink).when(i == step, |d| d.font_weight(FontWeight::MEDIUM)).child(tr(s.what)))
    });
    let approval = (at_payment && !ai.human).then(|| {
        let tone = look::tone(p, if ai.pay == Leave::Denied { look::Hue::Red } else if ai.pay == Leave::Asked { look::Hue::Amber } else { look::Hue::Emerald });
        let body: AnyElement = match ai.pay {
            Leave::Asked => v_flex()
                .gap_2()
                .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(tr("Pay €129.00?")))
                .child(div().text_xs().text_color(p.text_secondary).child(tr("Claude wants to confirm the order on maison-lumen.example. A payment never happens without you.")))
                .child(
                    h_flex()
                        .gap_2()
                        .pt_1()
                        .child(controls::button_of("pay-deny", p, ButtonKind::Standard, None, tr("Refuse"), act(cx, |this, _| this.ai.pay = Leave::Denied)))
                        .child(controls::button_of("pay-ok", p, ButtonKind::Primary, Some(L::ShieldCheck), tr("Allow"), act(cx, |this, _| this.ai.pay = Leave::Once))),
                )
                .into_any_element(),
            Leave::Denied => div().text_sm().child(tr("Payment refused. The cart stays ready.")).into_any_element(),
            _ => div().text_sm().child(tr("Payment allowed once. (Demonstration: nothing is paid.)")).into_any_element(),
        };
        v_flex().p_3().gap_1().rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing()).bg(tone.wash).border_1().border_color(tone.edge).child(body)
    });
    theme::glass(v_flex(), p, Glass::Menu)
        .absolute()
        .top(px(12.))
        .right(px(12.))
        .bottom(px(12.))
        .w(px(PANEL_W))
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .text_color(p.text)
        .child(
            v_flex()
                .p_4()
                .gap_3()
                .child(
                    h_flex()
                        .gap_3()
                        .items_center()
                        .child(provider::tile(p, claude, 32., colored))
                        .child(v_flex().flex_1().min_w_0().child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(tr("Claude in the browser"))).child(look::meta(p, state_line))),
                )
                .child(
                    div()
                        .p_3()
                        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
                        .bg(p.secondary_bg)
                        .text_sm()
                        .child(tr("Find a brass desk lamp under €150 and put it in the cart.")),
                ),
        )
        .child(look::rule(p))
        .child(v_flex().id("browser-steps").flex_1().min_h_0().overflow_y_scroll().px_4().py_2().children(rows))
        .children(approval.map(|a| div().px_4().pb_4().child(a)))
        .into_any_element()
}

/// The controls, on an island over the foot of the page: pause or go on, one step, take the controls, start again.
fn island(shell: &Shell, p: &Palette, step: usize, cx: &mut Context<Shell>) -> AnyElement {
    let ai = &shell.ai;
    let can_run = step < BROWSER_LAST && !ai.human;
    let mut buttons: Vec<AnyElement> = Vec::new();
    if can_run {
        buttons.push(controls::button_of(
            "br-play",
            p,
            ButtonKind::Subtle,
            Some(if ai.playing { L::Pause } else { L::Play }),
            if ai.playing { tr("Pause") } else { tr("Resume") },
            act(cx, |this, _| {
                this.ai.playing = !this.ai.playing;
                this.ai.step_at = std::time::Instant::now();
            }),
        ));
        buttons.push(controls::button_of(
            "br-next",
            p,
            ButtonKind::Subtle,
            Some(L::SkipForward),
            tr("Next step"),
            act(cx, |this, _| {
                if this.ai.step < BROWSER_LAST {
                    this.ai.step += 1;
                    this.ai.step_at = std::time::Instant::now();
                    if this.ai.step == BROWSER_LAST {
                        this.ai.playing = false;
                    }
                }
            }),
        ));
    }
    buttons.push(controls::button_of(
        "br-human",
        p,
        if ai.human { ButtonKind::Primary } else { ButtonKind::Subtle },
        Some(L::Hand),
        if ai.human { tr("Hand back the controls") } else { tr("Take the controls") },
        act(cx, |this, _| {
            this.ai.human = !this.ai.human;
            this.ai.playing = !this.ai.human && this.ai.step < BROWSER_LAST;
            this.ai.step_at = std::time::Instant::now();
        }),
    ));
    buttons.push(controls::button_of("br-restart", p, ButtonKind::Subtle, Some(L::RotateCcw), tr("Start again"), act(cx, |this, _| this.ai.restart_browser())));
    div()
        .absolute()
        .bottom(px(16.))
        .left_0()
        .right(px(PANEL_W + 24.))
        .flex()
        .justify_center()
        .child(controls::island(p, buttons).child(controls::toasts_above()))
        .into_any_element()
}
