//! AI agents > Orchestration: one agent splits a task and hands its parts to sub-agents, each in its own worktree; a
//! reviewer reads their work before it is merged. The run plays by itself over 48 seconds (pause it, start it again):
//! the graph of agents on glass over a dotted field, their timeline with the moment now, and what they tell each other.
//!
//! The agents' marks and colours are their providers' identities (`src/ai/provider.rs`). The run is a demonstration:
//! drive these views from your orchestrator's events instead of `SCHEDULE`.

use std::time::Duration;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::ai::look::{self, Status};
use crate::ai::provider::{self, Provider};
use crate::ai::usage;
use crate::app::{Shell, act};
use crate::controls::{self, ButtonKind};
use crate::pages::agents::RUN_SECONDS;
use crate::theme::{self, Glass, Palette};
use crate::i18n::{tr, tr_key};

/// One agent of the run: who it is, what it was given, when it works (seconds), and what it spends by the end.
struct Agent {
    provider: &'static str,
    role: &'static str,
    task: &'static str,
    /// The spans it works in.
    spans: &'static [(f32, f32)],
    tokens: u64,
    cost: f32,
    /// Where its node sits in the graph: a share of the width, and its row.
    at: (f32, usize),
}

const SCHEDULE: [Agent; 5] = [
    Agent { provider: "claudecode", role: tr_key("Orchestrator"), task: tr_key("Splits the migration, merges"), spans: &[(0., 8.), (40., 48.)], tokens: 41_200, cost: 0.92, at: (0.5, 0) },
    Agent { provider: "codex", role: tr_key("API v2 client"), task: tr_key("Replaces the HTTP client"), spans: &[(8., 30.)], tokens: 88_400, cost: 0.61, at: (0.17, 1) },
    Agent { provider: "antigravity", role: tr_key("Documentation"), task: tr_key("Updates docs/api.md"), spans: &[(8., 20.)], tokens: 52_900, cost: 0.18, at: (0.5, 1) },
    Agent { provider: "cursor", role: tr_key("Tests"), task: tr_key("Writes the integration tests"), spans: &[(8., 34.)], tokens: 73_100, cost: 0.44, at: (0.83, 1) },
    Agent { provider: "claude", role: tr_key("Reviewer"), task: tr_key("Reviews the three branches"), spans: &[(34., 40.)], tokens: 36_800, cost: 0.55, at: (0.5, 2) },
];

/// The documentation agent meets its rate limit for a moment, and waits before going on.
const LIMITED: (f32, f32) = (14., 16.5);

/// What the agents tell each other, and when.
const MESSAGES: [(f32, usize, usize, &str); 9] = [
    (1.0, 0, 0, tr_key("A plan in 3 parts: client, documentation, tests. Each in its own worktree.")),
    (8.0, 0, 1, tr_key("Replace reqwest with PaymentsClient in src/payments/, keep the public signatures.")),
    (8.2, 0, 2, tr_key("Update docs/api.md for v2: authentication, webhooks, errors.")),
    (8.4, 0, 3, tr_key("Write the integration tests against the v2 sandbox.")),
    (14.0, 2, 0, tr_key("Rate limit reached, I'll carry on in a few seconds.")),
    (20.0, 2, 0, tr_key("Documentation ready: 4 sections, 2 examples.")),
    (30.0, 1, 3, tr_key("Client ready. 402 errors become PaymentError::Declined.")),
    (34.0, 3, 4, tr_key("14 tests, all green. Ready for review.")),
    (40.0, 4, 0, tr_key("Reviewed: 2 remarks fixed, nothing blocking. Ready to merge.")),
];

const NODE_W: f32 = 212.;
const NODE_H: f32 = 106.;
/// The top of each row of nodes, in the graph.
const ROW_TOP: [f32; 3] = [20., 170., 320.];
const GRAPH_H: f32 = 446.;

impl Agent {
    fn pr(&self) -> &'static Provider {
        provider::find(self.provider)
    }

    /// Its state at `t`.
    fn status(&self, t: f32, me: usize) -> Status {
        if me == 2 && t >= LIMITED.0 && t < LIMITED.1 {
            return Status::Limited;
        }
        let first = self.spans[0].0;
        let last = self.spans[self.spans.len() - 1].1;
        if self.spans.iter().any(|&(a, b)| t >= a && t < b) {
            Status::Working
        } else if t >= last {
            Status::Done
        } else if t < first {
            Status::Waiting
        } else {
            // between two spans: the orchestrator waits on its sub-agents
            Status::Waiting
        }
    }

    /// How much of its work is done at `t`, from 0 to 1.
    fn progress(&self, t: f32) -> f32 {
        let total: f32 = self.spans.iter().map(|(a, b)| b - a).sum();
        let done: f32 = self.spans.iter().map(|&(a, b)| (t.min(b) - a).max(0.)).sum();
        (done / total).clamp(0., 1.)
    }
}

/// `m:ss` for a number of seconds.
fn clock(s: f32) -> String {
    let s = s.max(0.) as u32;
    format!("{}:{:02}", s / 60, s % 60)
}

pub fn render(shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let colored = provider::colored(cx);
    let t = shell.ai.run_seconds();
    let paused = shell.ai.paused_at.is_some();
    let finished = t >= RUN_SECONDS;
    let statuses: Vec<Status> = SCHEDULE.iter().enumerate().map(|(i, a)| a.status(t, i)).collect();

    let run_status = if finished {
        Status::Done
    } else if paused {
        Status::Waiting
    } else {
        Status::Working
    };
    let controls = h_flex()
        .gap_2()
        .items_center()
        .child(look::status_pill("run-status", p, run_status))
        .child(div().font_family(look::mono()).text_sm().text_color(p.text_secondary).child(format!("{} / {}", clock(t), clock(RUN_SECONDS))))
        .child(div().flex_1())
        .when(!finished, |d| {
            d.child(controls::button_of(
                "run-pause",
                p,
                ButtonKind::Standard,
                Some(if paused { L::Play } else { L::Pause }),
                if paused { tr("Resume") } else { tr("Pause") },
                act(cx, |this, _| this.ai.toggle_pause()),
            ))
        })
        .child(controls::button_of("run-restart", p, ButtonKind::Standard, Some(L::RotateCcw), tr("Restart"), act(cx, |this, _| this.ai.restart_run())));

    let tokens: u64 = SCHEDULE.iter().map(|a| (a.tokens as f32 * a.progress(t)) as u64).sum();
    let cost: f32 = SCHEDULE.iter().map(|a| a.cost * a.progress(t)).sum();
    let active = statuses.iter().filter(|s| **s == Status::Working).count();
    let stats = h_flex()
        .gap_8()
        .flex_wrap()
        .child(look::stat(p, format!("{active}"), tr("Agents at work"), None))
        .child(look::stat(p, provider::tokens(tokens), tr("Tokens"), None))
        .child(look::stat(p, provider::price(cost), tr("Cost"), None))
        .child(look::stat(p, if finished { "3".to_string() } else { format!("{}", statuses[1..4].iter().filter(|s| **s == Status::Done).count()) }, tr("Branches ready, of 3"), None));

    let mut sections = vec![
        controls::page_header(
            p,
            tr("Orchestration"),
            tr("An agent splits the task and hands each part to a sub-agent, in its own worktree. A reviewer checks their work before the merge."),
        ),
        controls::panel(p).child(controls).child(stats).into_any_element(),
        controls::section(p, tr("Agent graph")),
        graph(p, t, &statuses, colored),
        controls::section(p, tr("Timeline")),
        timeline(p, t, &statuses, colored),
        controls::section(p, tr("Messages between agents")),
        messages(p, t, colored),
    ];
    if let Some(recording) = super::chat::recording_summary(shell, p, cx, crate::app::Page::Orchestration) {
        sections.insert(1, recording);
    }
    sections
}

// ---------------------------------------------------------------- graph

/// The agents as glass nodes over a field of dots, joined by the hand-offs; a pulse runs down the links that work.
fn graph(p: &Palette, t: f32, statuses: &[Status], colored: bool) -> AnyElement {
    let (dots, idle_link) = (look::alpha(p.text, if p.dark { 0.10 } else { 0.13 }), look::alpha(p.text, if p.dark { 0.18 } else { 0.22 }));
    // the links: from the orchestrator to each worker, from each worker to the reviewer
    let links: Vec<(usize, usize)> = vec![(0, 1), (0, 2), (0, 3), (1, 4), (2, 4), (3, 4)];
    let link_colors: Vec<(Hsla, bool)> = links
        .iter()
        .map(|&(from, to)| {
            // a link is lit once its work flows: the worker's while it works, the reviewer's when it starts
            let target = if to == 4 { from } else { to };
            let lit_status = if to == 4 { statuses[4] } else { statuses[to] };
            let lit = lit_status != Status::Waiting || (to == 4 && statuses[from] == Status::Done);
            let flowing = if to == 4 { statuses[4] == Status::Working } else { statuses[to] == Status::Working };
            let pr = SCHEDULE[target].pr();
            let color = if lit { provider::series_color(p, pr, colored, target) } else { idle_link };
            (color, flowing)
        })
        .collect();
    let field = div().absolute().top_0().left_0().size_full().child(
        canvas(
            |_, _, _| {},
            move |b, _, window, _| {
                // a field of dots every 18 px
                let step = px(18.);
                let mut y = b.origin.y + px(9.);
                while y < b.origin.y + b.size.height {
                    let mut x = b.origin.x + px(9.);
                    while x < b.origin.x + b.size.width {
                        window.paint_quad(PaintQuad::new(Bounds::new(point(x, y), size(px(1.5), px(1.5)))).background(dots));
                        x += step;
                    }
                    y += step;
                }
            },
        )
        .size_full(),
    );
    // the links and their pulses, drawn again as the pulse moves
    let link_layer = div().absolute().top_0().left_0().size_full().with_animation("orch-pulse", Animation::new(Duration::from_millis(1600)).repeat().with_max_fps(controls::WAITING_FPS), {
        let links = links.clone();
        let link_colors = link_colors.clone();
        move |d, pulse| {
            let links = links.clone();
            let link_colors = link_colors.clone();
            d.child(
                canvas(
                    |_, _, _| {},
                    move |b, _, window, _| {
                        for (&(from, to), &(color, flowing)) in links.iter().zip(link_colors.iter()) {
                            let (a, z) = anchors(b, from, to);
                            let (c1, c2) = (point(a.x, a.y + (z.y - a.y) * 0.5), point(z.x, a.y + (z.y - a.y) * 0.5));
                            let mut path = PathBuilder::stroke(px(if flowing { 2. } else { 1.5 }));
                            path.move_to(a);
                            path.cubic_bezier_to(z, c1, c2);
                            if let Ok(path) = path.build() {
                                window.paint_path(path, color);
                            }
                            if flowing {
                                let at = bezier(a, c1, c2, z, pulse);
                                let r = px(4.);
                                window.paint_quad(PaintQuad::new(Bounds::new(point(at.x - r, at.y - r), size(r * 2., r * 2.))).corner_radii(r).background(color));
                            }
                        }
                    },
                )
                .size_full(),
            )
        }
    });
    let nodes = SCHEDULE.iter().enumerate().map(|(i, a)| node(p, i, a, statuses[i], a.progress(t), colored));
    div()
        .relative()
        .w_full()
        .h(px(GRAPH_H))
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .overflow_hidden()
        .border_1()
        .border_color(p.divider)
        .bg(if p.dark {
            linear_gradient(160., linear_color_stop(theme::hexa(0x7C5FD0, 0.16), 0.), linear_color_stop(theme::hexa(0x058A98, 0.10), 1.))
        } else {
            linear_gradient(160., linear_color_stop(theme::hexa(0x7C5FD0, 0.10), 0.), linear_color_stop(theme::hexa(0x058A98, 0.08), 1.))
        })
        .child(field)
        .child(link_layer)
        .children(nodes)
        .into_any_element()
}

/// Where a link leaves its first node (the foot's middle) and reaches the second (the head's middle).
fn anchors(b: Bounds<Pixels>, from: usize, to: usize) -> (Point<Pixels>, Point<Pixels>) {
    let (fa, ra) = SCHEDULE[from].at;
    let (fz, rz) = SCHEDULE[to].at;
    let a = point(b.origin.x + b.size.width * fa, b.origin.y + px(ROW_TOP[ra] + NODE_H));
    let z = point(b.origin.x + b.size.width * fz, b.origin.y + px(ROW_TOP[rz]));
    (a, z)
}

/// A point of a cubic Bézier curve.
fn bezier(a: Point<Pixels>, c1: Point<Pixels>, c2: Point<Pixels>, z: Point<Pixels>, t: f32) -> Point<Pixels> {
    let u = 1. - t;
    let (w0, w1, w2, w3) = (u * u * u, 3. * u * u * t, 3. * u * t * t, t * t * t);
    point(a.x * w0 + c1.x * w1 + c2.x * w2 + z.x * w3, a.y * w0 + c1.y * w1 + c2.y * w2 + z.y * w3)
}

/// An agent's node: glass, its mark, its role and task, its state and how far it is. It glows in its colour while
/// it works.
fn node(p: &Palette, i: usize, a: &Agent, status: Status, progress: f32, colored: bool) -> AnyElement {
    let pr = a.pr();
    let id = pr.identity(p);
    let working = status == Status::Working;
    let ink = provider::series_color(p, pr, colored, i);
    let mut panel = theme::glass(v_flex(), p, Glass::Island)
        .absolute()
        .left(relative(a.at.0))
        .ml(px(-NODE_W / 2.))
        .top(px(ROW_TOP[a.at.1]))
        .w(px(NODE_W))
        .h(px(NODE_H))
        .p_3()
        .gap_2()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .text_color(p.text);
    if working && colored {
        panel = panel.border_color(id.edge).shadow(vec![BoxShadow { color: id.glow.into(), offset: point(px(0.), px(6.)), blur_radius: px(22.), spread_radius: px(0.), inset: false }]);
    }
    panel
        .when(status == Status::Waiting, |d| d.opacity(0.72))
        .child(
            h_flex()
                .gap_2()
                .items_center()
                .child(provider::tile(p, pr, 28., colored))
                .child(
                    v_flex()
                        .flex_1()
                        .min_w_0()
                        .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).truncate().child(tr(a.role)))
                        .child(look::meta(p, pr.name)),
                )
                .child(look::status_icon(("node-state", i), p, status, 14.)),
        )
        .child(div().text_xs().text_color(p.text_secondary).truncate().child(tr(a.task)))
        .child(
            h_flex()
                .gap_2()
                .items_center()
                .child(div().flex_1().child(usage::meter(p, progress, None, ink, 4.)))
                .child(look::meta(p, crate::i18n::percent((progress * 100.).round()))),
        )
        .into_any_element()
}

// ---------------------------------------------------------------- timeline

/// Each agent's spans of work on one time axis, done in its colour and to come in a wash, with a line at now.
fn timeline(p: &Palette, t: f32, statuses: &[Status], colored: bool) -> AnyElement {
    const LABEL_W: f32 = 176.;
    const ROW: f32 = 34.;
    let ticks = [0., 12., 24., 36., 48.];
    let axis = div()
        .relative()
        .h(px(18.))
        .children(ticks.iter().map(|&s| {
            div()
                .absolute()
                .left(relative(s / RUN_SECONDS))
                .when(s > 0., |d| d.ml(px(if s >= RUN_SECONDS { -24. } else { -10. })))
                .font_family(look::mono())
                .text_xs()
                .text_color(p.text_tertiary)
                .child(clock(s))
        }));
    let labels = v_flex().w(px(LABEL_W)).flex_shrink_0().pt(px(18.)).children(SCHEDULE.iter().enumerate().map(|(i, a)| {
        h_flex()
            .h(px(ROW))
            .gap_2()
            .items_center()
            .child(provider::tile(p, a.pr(), 20., colored))
            .child(div().text_sm().truncate().child(tr(a.role)))
            .child(div().flex_1())
            .child(look::status_dot(("tl-dot", i), p, statuses[i]))
            .pr_3()
    }));
    let rows = SCHEDULE.iter().enumerate().map(|(i, a)| {
        let ink = provider::series_color(p, a.pr(), colored, i);
        div()
            .relative()
            .h(px(ROW))
            .w_full()
            .child(div().absolute().left_0().right_0().top(px(ROW / 2.)).h(px(1.)).bg(p.divider))
            .children(a.spans.iter().map(move |&(s, e)| {
                let done = ((t.min(e) - s) / (e - s)).clamp(0., 1.);
                div()
                    .absolute()
                    .left(relative(s / RUN_SECONDS))
                    .w(relative((e - s) / RUN_SECONDS))
                    .top(px(9.))
                    .h(px(16.))
                    .rounded(px(5.))
                    .overflow_hidden()
                    .bg(look::alpha(ink, 0.18))
                    .border_1()
                    .border_color(look::alpha(ink, 0.35))
                    .child(div().h_full().w(relative(done)).bg(ink))
            }))
            .when(i == 2, |d| {
                // the moment the documentation agent waited on its rate limit, hatched
                d.child(
                    div()
                        .absolute()
                        .left(relative(LIMITED.0 / RUN_SECONDS))
                        .w(relative((LIMITED.1 - LIMITED.0) / RUN_SECONDS))
                        .top(px(9.))
                        .h(px(16.))
                        .when(t >= LIMITED.0, |d| d.child(usage::meter(p, 0., None, look::hue(p, look::Hue::Orange), 16.))),
                )
            })
    });
    let now = div()
        .absolute()
        .top(px(14.))
        .bottom_0()
        .left(relative(t / RUN_SECONDS))
        .w(px(2.))
        .ml(px(-1.))
        .rounded(px(1.))
        .bg(p.accent);
    controls::panel(p)
        .child(
            h_flex()
                .w_full()
                .child(labels)
                .child(div().relative().flex_1().min_w_0().child(axis).child(v_flex().children(rows)).child(now)),
        )
        .child(
            h_flex()
                .gap_4()
                .child(legend(p, look::alpha(p.text, 0.6), tr("Done")))
                .child(legend(p, look::alpha(p.text, 0.16), tr("To come")))
                .child(legend(p, look::hue(p, look::Hue::Orange), tr("Rate limit")))
                .child(legend(p, p.accent, tr("Now"))),
        )
        .into_any_element()
}

fn legend(p: &Palette, color: Hsla, label: &'static str) -> AnyElement {
    h_flex().gap_2().items_center().child(div().size(px(8.)).rounded(px(2.)).bg(color)).child(look::meta(p, label)).into_any_element()
}

// ---------------------------------------------------------------- messages

/// What the agents told each other so far, the newest last: when, from whom to whom, and what.
fn messages(p: &Palette, t: f32, colored: bool) -> AnyElement {
    let shown: Vec<_> = MESSAGES.iter().filter(|m| m.0 <= t).collect();
    let rows = shown.iter().enumerate().map(|(i, &&(at, from, to, text))| {
        let (pf, pt) = (SCHEDULE[from].pr(), SCHEDULE[to].pr());
        h_flex()
            .w_full()
            .gap_3()
            .px_4()
            .py_2()
            .items_start()
            .when(i > 0, |d| d.border_t_1().border_color(p.divider))
            .child(div().w(px(36.)).flex_shrink_0().pt(px(2.)).font_family(look::mono()).text_xs().text_color(p.text_tertiary).child(clock(at)))
            .child(
                h_flex()
                    .w(px(196.))
                    .flex_shrink_0()
                    .gap_1()
                    .items_center()
                    .child(provider::chip(p, pf, Some(tr(SCHEDULE[from].role)), colored))
                    .when(from != to, |d| d.child(Icon::new(L::ArrowRight).size(px(12.)).text_color(p.text_tertiary)).child(provider::mark(p, pt, 14., colored))),
            )
            .child(div().flex_1().min_w_0().text_sm().child(tr(text)))
    });
    let body = if shown.is_empty() {
        div().p_4().text_sm().text_color(p.text_secondary).child(tr("Nothing yet: the orchestrator is making its plan.")).into_any_element()
    } else {
        v_flex().py_1().children(rows).into_any_element()
    };
    controls::shell(p).child(body).into_any_element()
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{SCHEDULE, Status, clock};

    #[test]
    fn each_agent_waits_works_then_is_done() {
        let codex = &SCHEDULE[1];
        assert_eq!(codex.status(2., 1), Status::Waiting);
        assert_eq!(codex.status(10., 1), Status::Working);
        assert_eq!(codex.status(31., 1), Status::Done);
        assert_eq!(codex.progress(19.), 0.5);
        // the orchestrator waits on its sub-agents between its two spans, and its progress counts both
        let lead = &SCHEDULE[0];
        assert_eq!(lead.status(20., 0), Status::Waiting);
        assert_eq!(lead.progress(20.), 0.5);
        assert_eq!(SCHEDULE[2].status(15., 2), Status::Limited, "the documentation agent meets its rate limit");
        assert_eq!(clock(75.), "1:15");
    }
}
