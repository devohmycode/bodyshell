//! AI agents > Providers: each provider's identity (its mark, its colour, its washes), how much of each plan is
//! used (windows that reset, a pace to keep, the banner when a limit is near), and what the models cost for a
//! workload you set.
//!
//! Marks: Lobe Icons (MIT), see THIRD_PARTY_NOTICES. Plans, use and prices are demonstrations: read your own from
//! each provider.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::ai::look;
use crate::ai::provider::{self, MODELS, PROVIDERS};
use crate::ai::usage::{self, UsageWindow};
use crate::app::{Page, Shell, act};
use crate::controls::{self, ButtonKind};
use crate::settings;
use crate::theme::Palette;
use crate::i18n::{tr, tr_key, tr_with};

/// Each plan's windows of use.
const PLANS: [(&str, &str, &[UsageWindow]); 3] = [
    (
        "claudecode",
        tr_key("Max plan"),
        &[
            UsageWindow { label: tr_key("Session (5 h)"), used: 0.86, pace: Some(0.62), resets: tr_key("in 1 h 12 min") },
            UsageWindow { label: tr_key("Week, all models"), used: 0.42, pace: Some(0.55), resets: tr_key("Monday 9 am") },
            UsageWindow { label: tr_key("Week, Opus"), used: 0.71, pace: Some(0.55), resets: tr_key("Monday 9 am") },
        ],
    ),
    (
        "codex",
        tr_key("Plus plan"),
        &[
            UsageWindow { label: tr_key("Session (5 h)"), used: 0.33, pace: Some(0.48), resets: tr_key("in 3 h 05 min") },
            UsageWindow { label: tr_key("Week"), used: 0.58, pace: Some(0.55), resets: tr_key("Thursday 2 pm") },
        ],
    ),
    ("gemini", tr_key("API, pay as you go"), &[UsageWindow { label: tr_key("December budget ($50)"), used: 0.24, pace: Some(0.03), resets: tr_key("January 1") }]),
];

pub fn render(shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let colored = provider::colored(cx);
    let claude = provider::find("claudecode");
    let banner = usage::quota_banner(
        p,
        claude,
        tr("Session limit almost reached"),
        tr("86% of the 5-hour session is used; it starts again in 1 h 12 min. Sonnet uses less: the agent can carry on with it."),
        0.86,
        colored,
        vec![
            controls::button_of("quota-switch", p, ButtonKind::Standard, None, tr("Switch to Sonnet"), act(cx, |this, cx| {
                this.ai.model = 1;
                this.go(Page::Chat, cx);
            })),
            controls::button_of("quota-plan", p, ButtonKind::Subtle, None, tr("See the plan"), |_, _| {}),
        ],
    );
    let switch = controls::switch("provider-colors", p, colored, |_, cx| settings::update(cx, |s| s.provider_colors = Some(!s.effective_provider_colors())));

    let mut out = vec![
        controls::page_header(p, tr("Providers"), tr("Each provider has its mark and its colours. Its quotas read at a glance, and its prices for your volume.")),
        banner,
        controls::section(p, tr("Identities")),
        controls::card(
            p,
            L::Palette,
            tr("Provider colours"),
            Some(tr("Each mark in its colour, or all in the text's ink, for a quieter page. Every “AI agents” screen follows this setting.")),
            switch,
        ),
        identities(p, colored),
        controls::section(p, tr("Usage")),
    ];
    for (id, plan, windows) in PLANS {
        let pr = provider::find(id);
        let calm = if colored { pr.identity(p).color } else { p.text };
        out.push(usage::provider_heading(p, pr, tr(plan), colored));
        // @bodyshell-example usage
        out.push(h_flex().w_full().gap_3().flex_wrap().children(windows.iter().map(|w| usage::meter_card(p, w, calm))).into_any_element());
        // @bodyshell-example-end
    }
    out.push(
        h_flex()
            .pt_2()
            .gap_4()
            .child(h_flex().gap_2().items_center().child(div().w(px(2.)).h(px(12.)).rounded(px(1.)).bg(p.text)).child(look::meta(p, tr("Pace: where the usage would be if it were spread over the window"))))
            .child(h_flex().gap_2().items_center().child(div().size(px(8.)).rounded(px(2.)).bg(look::hue(p, look::Hue::Amber))).child(look::meta(p, tr("75% and over"))))
            .child(h_flex().gap_2().items_center().child(div().size(px(8.)).rounded(px(2.)).bg(look::hue(p, look::Hue::Red))).child(look::meta(p, tr("90% and over"))))
            .into_any_element(),
    );
    out.push(controls::section(p, tr("Prices")));
    out.push(pricing(shell, p, colored, cx));
    out.push(
        div()
            .pt_2()
            .child(controls::info_bar(p, L::Info, tr("Demo plans, usage and prices: the real ones change often, read them on each provider's site."), false))
            .into_any_element(),
    );
    out
}

/// The sixteen identities: the tile, the name and its maker, the colour and the chip it gives.
fn identities(p: &Palette, colored: bool) -> AnyElement {
    div()
        .grid()
        .grid_cols(4)
        .gap_3()
        .w_full()
        .children(PROVIDERS.iter().map(|pr| {
            let id = pr.identity(p);
            let swatch = match pr.brand {
                Some(c) if colored => format!("#{c:06X}"),
                _ if colored => tr("Swatch tint").to_string(),
                _ => tr("Text ink").to_string(),
            };
            controls::shell(p)
                .p_3()
                .gap_3()
                .child(
                    h_flex()
                        .gap_3()
                        .items_center()
                        // @bodyshell-example provider-identity
                        .child(provider::tile(p, pr, 36., colored))
                        // @bodyshell-example-end
                        .child(v_flex().min_w_0().child(div().text_sm().font_weight(FontWeight::SEMIBOLD).truncate().child(pr.name)).child(look::meta(p, pr.maker))),
                )
                .child(
                    h_flex()
                        .gap_2()
                        .items_center()
                        .child(div().size(px(12.)).rounded(px(3.)).bg(if colored { id.color } else { p.text }))
                        .child(div().flex_1().font_family(look::mono()).text_xs().text_color(p.text_secondary).child(swatch))
                        .child(provider::chip(p, pr, Some(tr("Agent")), colored)),
                )
        }))
        .into_any_element()
}

/// The models' prices per million tokens, and what a month of your workload would cost on each.
fn pricing(shell: &Shell, p: &Palette, colored: bool, cx: &mut Context<Shell>) -> AnyElement {
    let (workload, cache) = (shell.ai.workload, shell.ai.cache_share);
    // input in millions of tokens a month; output a quarter of it
    let input = workload as f32;
    let output = input / 4.;
    let costs: Vec<f32> = MODELS.iter().map(|m| m.cost(input, output, cache as f32 / 100.)).collect();
    let max = costs.iter().cloned().fold(0.0_f32, f32::max).max(1.);
    let shell_w = cx.entity().downgrade();
    let shell_c = cx.entity().downgrade();
    let workload_slider = controls::slider(
        "workload",
        p,
        workload,
        100,
        move |v, cx| {
            let _ = shell_w.update(cx, |this, cx| {
                this.ai.workload = v.max(1);
                cx.notify();
            });
        },
        cx,
    );
    let cache_slider = controls::slider(
        "cache-share",
        p,
        cache,
        90,
        move |v, cx| {
            let _ = shell_c.update(cx, |this, cx| {
                this.ai.cache_share = v;
                cx.notify();
            });
        },
        cx,
    );
    let col = |w: f32| div().w(px(w)).flex_shrink_0();
    let head = h_flex()
        .px_4()
        .py_2()
        .gap_3()
        .text_xs()
        .text_color(p.text_tertiary)
        .child(div().flex_1().child(tr("Model")))
        .child(col(80.).child(tr("Context")))
        .child(col(80.).flex().justify_end().child(tr("Input")))
        .child(col(80.).flex().justify_end().child(tr("Output")))
        .child(col(80.).flex().justify_end().child(tr("Cache")))
        .child(col(260.).child(tr("Per month, for your volume")));
    let rows = MODELS.iter().zip(costs.iter()).enumerate().map(|(i, (m, &cost))| {
        let pr = m.provider();
        let ink = provider::series_color(p, pr, colored, i % 3);
        let cheapest = !m.local && costs.iter().zip(MODELS.iter()).filter(|(_, m)| !m.local).all(|(c, _)| cost <= *c);
        h_flex()
            .px_4()
            .py_2()
            .gap_3()
            .items_center()
            .border_t_1()
            .border_color(p.divider)
            .child(
                h_flex()
                    .flex_1()
                    .min_w_0()
                    .gap_2()
                    .items_center()
                    .child(provider::tile(p, pr, 24., colored))
                    .child(div().text_sm().font_weight(FontWeight::MEDIUM).truncate().child(m.name))
                    .when(m.local, |d| d.child(controls::badge(p, tr("Local"))))
                    .when(cheapest, |d| d.child(controls::badge(p, tr("Cheapest")))),
            )
            .child(col(80.).text_sm().text_color(p.text_secondary).child(if m.context_k >= 1000 { format!("{} M", m.context_k / 1000) } else { format!("{} k", m.context_k) }))
            .child(col(80.).flex().justify_end().text_sm().child(provider::price(m.price_in)))
            .child(col(80.).flex().justify_end().text_sm().child(provider::price(m.price_out)))
            .child(col(80.).flex().justify_end().text_sm().text_color(p.text_secondary).child(provider::price(m.price_cached)))
            .child(
                col(260.)
                    .flex()
                    .items_center()
                    .gap_2()
                    .child(div().flex_1().h(px(8.)).rounded_full().bg(p.switch_track).child(div().h_full().w(relative((cost / max).max(0.01))).rounded_full().bg(ink)))
                    .child(div().w(px(86.)).flex().justify_end().text_sm().font_weight(FontWeight::MEDIUM).child(if m.local { tr("Free").to_string() } else { provider::price(cost) })),
            )
    });
    v_flex()
        .w_full()
        .gap_3()
        .child(
            controls::panel(p)
                .child(
                    h_flex()
                        .gap_4()
                        .items_center()
                        .child(v_flex().w(px(220.)).child(div().text_sm().child(tr("Volume"))).child(look::meta(p, tr_with("{read} M tokens read a month, {written} M written", &[("read", &workload), ("written", &quarter(workload))]))))
                        .child(div().flex_1().child(workload_slider)),
                )
                .child(
                    h_flex()
                        .gap_4()
                        .items_center()
                        .child(v_flex().w(px(220.)).child(div().text_sm().child(tr("Share read from the cache"))).child(look::meta(p, tr_with("{cache}% of the input, at the cache price", &[("cache", &cache)]))))
                        .child(div().flex_1().child(cache_slider)),
                ),
        )
        .child(
            controls::shell(p)
                .child(head)
                .children(rows)
                .child(div().px_4().py_2().border_t_1().border_color(p.divider).child(look::meta(p, tr("Prices in dollars per million tokens.")))),
        )
        .into_any_element()
}

/// A quarter of a whole number, with the decimal separator of the interface's language (`2.5`, `2,5`).
fn quarter(n: u8) -> String {
    let q = n as f32 / 4.;
    if q.fract() == 0. { format!("{}", q as u32) } else { crate::i18n::decimal(format!("{q}")) }
}
