//! AI agents > Comparison: the same task given to three agents, side by side (what each did, what it cost, which
//! answer you prefer), then the benchmarks of each agent working alone and with sub-agents: scores per suite, what
//! working together gains and costs, and cost against score.
//!
//! Every figure here is a demonstration, not a measurement: feed these views from your own runs.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::ai::look::{self, Hue, Status};
use crate::ai::markdown;
use crate::ai::provider::{self, Provider};
use crate::app::{Shell, act};
use crate::controls::{self, ButtonKind};
use crate::theme::{self, Palette};
use crate::i18n::{tr, tr_key, tr_with};

/// One agent's answer to the shared task.
struct Run {
    provider: &'static str,
    model: &'static str,
    seconds: u32,
    tokens: u64,
    cost: f32,
    tests: (u32, u32),
    files: u32,
    lines: (u32, u32),
    summary: &'static str,
}

const RUNS: [Run; 3] = [
    Run {
        provider: "claudecode",
        model: tr_key("Claude Opus · High"),
        seconds: 372,
        tokens: 184_000,
        cost: 1.42,
        tests: (14, 14),
        files: 4,
        lines: (212, 48),
        summary: tr_key("Keeps the public signatures, adds `PaymentError::Declined` and **14 tests**."),
    },
    Run {
        provider: "codex",
        model: tr_key("GPT · Medium"),
        seconds: 298,
        tokens: 121_000,
        cost: 0.71,
        tests: (13, 14),
        files: 5,
        lines: (236, 71),
        summary: tr_key("Faster; a refund test fails (amount in cents)."),
    },
    Run {
        provider: "antigravity",
        model: tr_key("Gemini Pro · High"),
        seconds: 441,
        tokens: 152_000,
        cost: 0.58,
        tests: (12, 14),
        files: 3,
        lines: (174, 39),
        summary: tr_key("The cheapest; did not adapt the webhooks, **2 tests** fail."),
    },
];

/// The benchmark suites.
const SUITES: [&str; 5] = [tr_key("Bug fixes"), tr_key("Refactoring"), tr_key("Tests"), tr_key("Migrations"), tr_key("Interface")];

/// Each agent's score per suite (out of 100) working alone, and orchestrating sub-agents.
const SOLO: [[f32; 5]; 3] = [[74., 68., 81., 70., 62.], [71., 64., 76., 73., 58.], [66., 61., 72., 63., 69.]];
const MULTI: [[f32; 5]; 3] = [[82., 77., 88., 81., 70.], [78., 70., 83., 80., 66.], [73., 69., 79., 72., 76.]];
/// The mean cost of a task, alone and with sub-agents (dollars), and its mean duration (minutes).
const COST: [(f32, f32); 3] = [(0.84, 1.96), (0.52, 1.31), (0.31, 0.78)];
const MINUTES: [(f32, f32); 3] = [(11.2, 6.9), (9.4, 5.8), (12.6, 7.7)];

fn pr(i: usize) -> &'static Provider {
    provider::find(RUNS[i].provider)
}

fn mean(xs: &[f32]) -> f32 {
    xs.iter().sum::<f32>() / xs.len() as f32
}

/// A number with the decimal separator of the interface's language.
fn fr(x: f32, decimals: usize) -> String {
    crate::i18n::decimal(format!("{x:.decimals$}"))
}

pub fn render(shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let colored = provider::colored(cx);
    let view = shell.ai.bench_view;
    let preferred = shell.ai.preferred;

    let task = controls::panel(p)
        .child(
            h_flex()
                .gap_3()
                .items_center()
                .child(div().size(px(32.)).flex_shrink_0().flex().items_center().justify_center().rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing()).bg(p.secondary_bg).child(Icon::new(L::Target).size(px(16.)).text_color(p.text_secondary)))
                .child(
                    v_flex()
                        .flex_1()
                        .min_w_0()
                        .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(tr("Move the payment module to API v2")))
                        .child(look::meta(p, tr("Same repository, same brief, same starting branch · three worktrees"))),
                )
                .child(controls::badge(p, tr("Demo"))),
        )
        .into_any_element();

    let columns = h_flex().w_full().gap_3().items_stretch().children((0..RUNS.len()).map(|i| run_card(p, i, preferred == Some(i), colored, cx)));

    let picker = {
        let shell_ref = cx.entity().downgrade();
        controls::tabs("bench-view", p, &[tr("Solo"), tr("Multi-agent"), tr("Both")], view, move |i, _, cx| {
            let _ = shell_ref.update(cx, |this, cx| {
                this.ai.bench_view = i;
                cx.notify();
            });
        })
    };
    let gain = mean(&(0..3).flat_map(|a| (0..5).map(move |s| MULTI[a][s] - SOLO[a][s])).collect::<Vec<_>>());
    let cost_ratio = mean(&COST.iter().map(|(s, m)| m / s).collect::<Vec<_>>());
    let faster = mean(&MINUTES.iter().map(|(s, m)| 1. - m / s).collect::<Vec<_>>());
    let stats = h_flex()
        .gap_8()
        .flex_wrap()
        .child(look::stat(p, tr_with("+{gain} pts", &[("gain", &fr(gain, 1))]), tr("Mean multi-agent score"), Some((tr("vs solo").into(), look::hue(p, Hue::Emerald)))))
        .child(look::stat(p, format!("×{}", fr(cost_ratio, 1)), tr("Cost per task"), Some((tr("vs solo").into(), look::hue(p, Hue::Amber)))))
        .child(look::stat(p, format!("−{}", crate::i18n::percent((faster * 100.).round())), tr("Time per task"), Some((tr("vs solo").into(), look::hue(p, Hue::Emerald)))))
        .child(look::stat(p, "250", tr("Tasks over 5 suites"), None));

    let mut sections = vec![
        controls::page_header(p, tr("Comparison"), tr("The same task given to three agents, side by side. Then the benchmarks: each agent alone, or orchestrating sub-agents.")),
        task,
        columns.into_any_element(),
        controls::section(p, tr("Benchmarks")),
        controls::panel(p)
            .child(h_flex().gap_3().items_center().flex_wrap().child(picker).child(div().flex_1()).child(series_legend(p, view, colored)))
            .child(stats)
            .child(look::rule(p))
            .child(bars(p, view, colored))
            .into_any_element(),
        controls::section(p, tr("Cost and score")),
        scatter(p, colored),
        div()
            .pt_2()
            .child(controls::info_bar(p, L::Info, tr("Demo figures, made up to show the views: plug in your own runs and benchmarks."), false))
            .into_any_element(),
    ];
    if let Some(recording) = super::chat::recording_summary(shell, p, cx, crate::app::Page::Compare) {
        sections.insert(1, recording);
    }
    sections
}

// ---------------------------------------------------------------- side by side

/// The best of three values: the highest, or the lowest when less is better.
fn best(values: [f32; 3], less_is_better: bool) -> usize {
    let mut at = 0;
    for i in 1..3 {
        if (less_is_better && values[i] < values[at]) || (!less_is_better && values[i] > values[at]) {
            at = i;
        }
    }
    at
}

fn run_card(p: &Palette, i: usize, preferred: bool, colored: bool, cx: &mut Context<Shell>) -> AnyElement {
    let r = &RUNS[i];
    let provider = pr(i);
    let id = provider.identity(p);
    let best_of = |values: [f32; 3], less: bool| best(values, less) == i;
    let metric = |label: &'static str, value: String, best: bool| {
        h_flex()
            .h(px(26.))
            .gap_2()
            .items_center()
            .child(div().flex_1().text_sm().text_color(p.text_secondary).child(label))
            .when(best, |d| d.child(Icon::new(L::Trophy).size(px(12.)).text_color(look::hue(p, Hue::Emerald))))
            .child(div().text_sm().font_weight(FontWeight::MEDIUM).text_color(if best { look::ink(p, Hue::Emerald) } else { p.text }).child(value))
    };
    let tests_ok = r.tests.0 == r.tests.1;
    controls::shell(p)
        .flex_1()
        .min_w(px(220.))
        .p_4()
        .gap_3()
        .when(preferred, |d| {
            let edge = if colored { id.color } else { p.text };
            d.border_color(edge).shadow(vec![BoxShadow { color: look::alpha(edge, 0.22).into(), offset: point(px(0.), px(8.)), blur_radius: px(24.), spread_radius: px(0.), inset: false }])
        })
        .child(
            h_flex()
                .gap_3()
                .items_center()
                .child(provider::tile(p, provider, 36., colored))
                .child(v_flex().flex_1().min_w_0().child(div().text_base().font_weight(FontWeight::SEMIBOLD).child(provider.name)).child(look::meta(p, tr(r.model))))
                .when(preferred, |d| d.child(controls::badge(p, tr("Preferred")))),
        )
        .child(
            h_flex()
                .gap_2()
                .items_center()
                .child(look::status_pill(("cmp-state", i), p, if tests_ok { Status::Done } else { Status::Failed }))
                .child(look::meta(p, tr_with("{passed} / {total} tests", &[("passed", &r.tests.0), ("total", &r.tests.1)]))),
        )
        .child(div().min_h(px(40.)).child(markdown::render(p, tr(r.summary))))
        .child(look::rule(p))
        .child(
            v_flex()
                .child(metric(tr("Time"), format!("{} min {:02} s", r.seconds / 60, r.seconds % 60), best_of(RUNS.each_ref().map(|r| r.seconds as f32), true)))
                .child(metric(tr("Tokens"), provider::tokens(r.tokens), best_of(RUNS.each_ref().map(|r| r.tokens as f32), true)))
                .child(metric(tr("Cost"), provider::price(r.cost), best_of(RUNS.each_ref().map(|r| r.cost), true)))
                .child(metric(tr("Tests passed"), crate::i18n::percent((r.tests.0 as f32 / r.tests.1 as f32 * 100.).round()), best_of(RUNS.each_ref().map(|r| r.tests.0 as f32), false)))
                .child(metric(tr("Files changed"), format!("{}", r.files), false))
                .child(
                    h_flex()
                        .h(px(26.))
                        .gap_2()
                        .items_center()
                        .child(div().flex_1().text_sm().text_color(p.text_secondary).child(tr("Lines")))
                        .child(div().text_sm().font_family(look::mono()).text_color(look::ink(p, Hue::Green)).child(format!("+{}", r.lines.0)))
                        .child(div().text_sm().font_family(look::mono()).text_color(look::ink(p, Hue::Red)).child(format!("−{}", r.lines.1))),
                ),
        )
        .child(div().flex_1())
        .child(
            h_flex()
                .gap_2()
                .child(controls::button_of(("cmp-diff", i), p, ButtonKind::Subtle, Some(L::FileDiff), tr("See the diff"), |_, _| {}))
                .child(div().flex_1())
                .child(controls::button_of(
                    ("cmp-pick", i),
                    p,
                    if preferred { ButtonKind::Standard } else { ButtonKind::Primary },
                    Some(if preferred { L::Check } else { L::ThumbsUp }),
                    if preferred { tr("Kept") } else { tr("Prefer") },
                    act(cx, move |this, _| this.ai.preferred = if this.ai.preferred == Some(i) { None } else { Some(i) }),
                )),
        )
        .into_any_element()
}

// ---------------------------------------------------------------- benchmarks

/// Which bars a view shows: alone, with sub-agents, or both.
fn shows(view: usize) -> (bool, bool) {
    (view != 1, view != 0)
}

/// The legend: each agent's colour, and how a solo bar differs from a multi-agent one.
fn series_legend(p: &Palette, view: usize, colored: bool) -> AnyElement {
    let (solo, multi) = shows(view);
    h_flex()
        .gap_4()
        .items_center()
        .children((0..3).map(|i| {
            h_flex()
                .gap_2()
                .items_center()
                .child(div().size(px(9.)).rounded(px(2.)).bg(provider::series_color(p, pr(i), colored, i)))
                .child(look::meta(p, pr(i).name))
        }))
        .when(solo && multi, |d| {
            d.child(div().w(px(1.)).h(px(14.)).bg(p.divider))
                .child(h_flex().gap_2().items_center().child(div().size(px(9.)).rounded(px(2.)).bg(p.text_secondary)).child(look::meta(p, tr("Solo"))))
                .child(h_flex().gap_2().items_center().child(div().size(px(9.)).rounded(px(2.)).border_1().border_color(p.text_secondary).bg(look::alpha(p.text_secondary, 0.25))).child(look::meta(p, tr("Multi"))))
        })
        .into_any_element()
}

/// Scores per suite as grouped bars on a 0 to 100 scale; a tooltip gives each figure.
fn bars(p: &Palette, view: usize, colored: bool) -> AnyElement {
    const H: f32 = 200.;
    let (solo, multi) = shows(view);
    let grid = div().absolute().top_0().left_0().right_0().h(px(H)).children([100., 75., 50., 25., 0.].into_iter().map(|v| {
        div()
            .absolute()
            .top(px(H * (1. - v / 100.)))
            .left_0()
            .right_0()
            .h(px(1.))
            .bg(if v == 0. { p.border } else { p.divider })
            .child(div().absolute().left(px(-30.)).top(px(-8.)).w(px(24.)).flex().justify_end().text_xs().text_color(p.text_tertiary).child(format!("{v}")))
    }));
    let groups = SUITES.iter().enumerate().map(|(s, suite)| {
        let bar = move |agent: usize, value: f32, is_multi: bool| {
            let ink = provider::series_color(p, pr(agent), colored, agent);
            let tip = tr_with("{agent} · {suite} · {mode}: {value}", &[("agent", &pr(agent).name), ("suite", &tr(suite)), ("mode", &if is_multi { tr("multi-agent") } else { tr("solo") }), ("value", &value)]);
            div()
                .id(SharedString::from(format!("bar-{s}-{agent}-{is_multi}")))
                .w(px(if solo && multi { 11. } else { 18. }))
                .h(px(H * value / 100.))
                .rounded_t(px(3.))
                .when(!is_multi || !solo, |d| d.bg(ink))
                .when(is_multi && solo, |d| d.bg(look::alpha(ink, 0.28)).border_1().border_b_0().border_color(ink))
                .hover(|s| s.opacity(0.8))
                .tooltip(move |w, cx| Tooltip::new(tip.clone()).build(w, cx))
        };
        v_flex()
            .flex_1()
            .min_w_0()
            .items_center()
            .gap_2()
            .child(
                h_flex().h(px(H)).items_end().gap(px(6.)).children((0..3).map(|a| {
                    h_flex()
                        .items_end()
                        .gap(px(2.))
                        .when(solo, |d| d.child(bar(a, SOLO[a][s], false)))
                        .when(multi, |d| d.child(bar(a, MULTI[a][s], true)))
                })),
            )
            .child(div().text_xs().text_color(p.text_secondary).text_center().child(*suite))
    });
    div()
        .relative()
        .pl(px(34.))
        .pt_2()
        .child(div().relative().child(grid).child(h_flex().w_full().children(groups)))
        .into_any_element()
}

/// Cost per task against the mean score: each agent alone (a disc) and with sub-agents (a ring), joined by what
/// working together moves.
fn scatter(p: &Palette, colored: bool) -> AnyElement {
    const H: f32 = 260.;
    const X_MAX: f32 = 2.2;
    const Y_MIN: f32 = 60.;
    const Y_MAX: f32 = 85.;
    let points: Vec<((f32, f32), (f32, f32), Hsla)> = (0..3)
        .map(|a| {
            let ink = provider::series_color(p, pr(a), colored, a);
            ((COST[a].0, mean(&SOLO[a])), (COST[a].1, mean(&MULTI[a])), ink)
        })
        .collect();
    let (grid_color, axis_color) = (p.divider, p.border);
    let plot_points = points.clone();
    let plot = canvas(
        |_, _, _| {},
        move |b, _, window, _| {
            let at = |(x, y): (f32, f32)| point(b.origin.x + b.size.width * (x / X_MAX), b.origin.y + b.size.height * (1. - (y - Y_MIN) / (Y_MAX - Y_MIN)));
            for k in 0..=5 {
                let y = b.origin.y + b.size.height * (k as f32 / 5.);
                window.paint_quad(PaintQuad::new(Bounds::new(point(b.origin.x, y), size(b.size.width, px(1.)))).background(if k == 5 { axis_color } else { grid_color }));
            }
            for (solo, multi, ink) in &plot_points {
                let (a, z) = (at(*solo), at(*multi));
                let mut path = PathBuilder::stroke(px(1.5));
                path.move_to(a);
                path.line_to(z);
                if let Ok(path) = path.build() {
                    window.paint_path(path, look::alpha(*ink, 0.5));
                }
                let r = px(6.);
                window.paint_quad(PaintQuad::new(Bounds::new(point(a.x - r, a.y - r), size(r * 2., r * 2.))).corner_radii(r).background(*ink));
                window.paint_quad(PaintQuad::new(Bounds::new(point(z.x - r, z.y - r), size(r * 2., r * 2.))).corner_radii(r).background(look::alpha(*ink, 0.2)).border_widths(px(2.)).border_color(*ink));
            }
        },
    )
    .size_full();
    let labels = points.iter().enumerate().map(|(a, (_, multi, ink))| {
        div()
            .absolute()
            .left(relative(multi.0 / X_MAX))
            .top(relative(1. - (multi.1 - Y_MIN) / (Y_MAX - Y_MIN)))
            .ml(px(10.))
            .mt(px(-9.))
            .text_xs()
            .font_weight(FontWeight::MEDIUM)
            .text_color(*ink)
            .whitespace_nowrap()
            .child(format!("{} · {}", pr(a).name, fr(mean(&MULTI[a]), 1)))
    });
    let y_ticks = (0..=5).map(|k| {
        let v = Y_MAX - (Y_MAX - Y_MIN) * k as f32 / 5.;
        div().absolute().top(relative(k as f32 / 5.)).mt(px(-8.)).left(px(-30.)).w(px(24.)).flex().justify_end().text_xs().text_color(p.text_tertiary).child(format!("{v}"))
    });
    let x_ticks = [0., 0.5, 1., 1.5, 2.].into_iter().map(|v: f32| {
        div().absolute().left(relative(v / X_MAX)).ml(px(if v == 0. { 0. } else { -14. })).text_xs().text_color(p.text_tertiary).child(crate::i18n::money(format!("{v:.1}")))
    });
    controls::panel(p)
        .child(
            h_flex()
                .gap_4()
                .items_center()
                .child(div().flex_1().text_sm().text_color(p.text_secondary).child(tr("Mean cost per task (across) and mean score (up). Higher and to the left is better.")))
                .child(h_flex().gap_2().items_center().child(div().size(px(9.)).rounded_full().bg(p.text_secondary)).child(look::meta(p, tr("Solo"))))
                .child(h_flex().gap_2().items_center().child(div().size(px(9.)).rounded_full().border_2().border_color(p.text_secondary)).child(look::meta(p, tr("Multi-agent")))),
        )
        .child(
            div()
                .pl(px(34.))
                .pr(px(120.))
                .pt_2()
                .child(div().relative().h(px(H)).child(plot).children(labels).children(y_ticks))
                .child(div().relative().h(px(20.)).mt_1().children(x_ticks)),
        )
        .into_any_element()
}
