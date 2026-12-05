//! How much of a plan, a quota or a context window is used: a meter whose unused part is hatched, with the pace
//! marker (where use would be if it were spread evenly) and when it starts again; a card per window, grouped under
//! its provider; the banner that warns as a limit nears; and the composer's ring for the context window.
//!
//! The meters follow the usage panel the Vue and React templates have; the ring and its inks are Zeron's
//! (`ui/ds/context_usage.luau`: the text's own ink, amber from three quarters, red from nine tenths).

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::look::{self, Hue};
use super::provider::{self, Provider};
use crate::theme::{self, Glass, Palette};
use crate::i18n::tr;

/// The ink a share of a window is shown in: calm under three quarters, amber from there, red from nine tenths. Pure.
pub fn level(used: f32) -> Level {
    if used >= 0.9 {
        Level::Critical
    } else if used >= 0.75 {
        Level::High
    } else {
        Level::Normal
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Level {
    Normal,
    High,
    Critical,
}

impl Level {
    pub fn color(self, p: &Palette, calm: Hsla) -> Hsla {
        match self {
            Level::Normal => calm,
            Level::High => look::hue(p, Hue::Amber),
            Level::Critical => look::hue(p, Hue::Red),
        }
    }
}

/// A meter: a slim track filled to `used` (0 to 1) in `ink`, the rest hatched; a tick at `pace`, where use would be if
/// it were spread evenly over the window.
pub fn meter(p: &Palette, used: f32, pace: Option<f32>, ink: Hsla, height: f32) -> AnyElement {
    let used = used.clamp(0.0, 1.0);
    let (track, hatch, tick) = (p.switch_track, look::alpha(p.text, if p.dark { 0.10 } else { 0.12 }), p.text);
    div()
        .relative()
        .w_full()
        .h(px(height))
        .child(
            canvas(
                |_, _, _| {},
                move |b, _, window, _| {
                    let r = px(height / 2.0);
                    window.paint_quad(PaintQuad::new(b).corner_radii(r).background(track));
                    // the unused part, hatched: short diagonal strokes every 5 px, clipped to it
                    let start = b.origin.x + b.size.width * used;
                    let rest = Bounds::new(point(start, b.origin.y), size(b.size.width - b.size.width * used, b.size.height));
                    window.with_content_mask(Some(ContentMask { bounds: rest, ..Default::default() }), |window| {
                        let h = b.size.height;
                        let mut x = start - h;
                        while x < b.origin.x + b.size.width {
                            let mut path = PathBuilder::stroke(px(1.));
                            path.move_to(point(x, b.origin.y + h));
                            path.line_to(point(x + h, b.origin.y));
                            if let Ok(path) = path.build() {
                                window.paint_path(path, hatch);
                            }
                            x += px(5.);
                        }
                    });
                    if used > 0.0 {
                        let filled = Bounds::new(b.origin, size(b.size.width * used, b.size.height));
                        window.paint_quad(PaintQuad::new(filled).corner_radii(r).background(ink));
                    }
                    if let Some(pace) = pace {
                        let x = b.origin.x + b.size.width * pace.clamp(0.0, 1.0);
                        let tick_b = Bounds::new(point(x - px(1.), b.origin.y - px(3.)), size(px(2.), b.size.height + px(6.)));
                        window.paint_quad(PaintQuad::new(tick_b).corner_radii(px(1.)).background(tick));
                    }
                },
            )
            .size_full(),
        )
        .into_any_element()
}

/// One window of a plan: its name, how much of it is used in large figures, the meter, and when it starts again.
pub struct UsageWindow {
    pub label: &'static str,
    pub used: f32,
    pub pace: Option<f32>,
    pub resets: &'static str,
}

/// A window's card.
pub fn meter_card(p: &Palette, w: &UsageWindow, calm: Hsla) -> AnyElement {
    let lvl = level(w.used);
    let ink = lvl.color(p, calm);
    let pct = (w.used * 100.0).round() as u32;
    let ahead = w.pace.is_some_and(|pace| w.used > pace + 0.05);
    v_stack()
        .flex_1()
        .min_w(px(190.))
        .p_4()
        .gap_3()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.divider)
        .child(
            look::h_flex_row()
                .w_full()
                .justify_between()
                .child(div().text_sm().text_color(p.text_secondary).child(tr(w.label)))
                .when(lvl != Level::Normal, |d| d.child(Icon::new(L::TriangleAlert).size(px(14.)).text_color(ink))),
        )
        .child(
            look::h_flex_row()
                .items_baseline()
                .gap_1()
                .child(div().text_size(px(26.)).font_weight(FontWeight::SEMIBOLD).text_color(if lvl == Level::Normal { p.text } else { ink }).child(format!("{pct}")))
                .child(div().text_sm().text_color(p.text_secondary).child(tr("% used"))),
        )
        .child(meter(p, w.used, w.pace, ink, 8.))
        .child(
            look::h_flex_row()
                .w_full()
                .justify_between()
                .gap_2()
                .child(
                    look::h_flex_row()
                        .h(px(20.))
                        .px(px(6.))
                        .gap_1()
                        .rounded(px(6.))
                        .bg(p.secondary_bg)
                        .text_xs()
                        .text_color(p.text_secondary)
                        .child(Icon::new(L::RotateCcw).size(px(11.)))
                        .child(tr(w.resets)),
                )
                .when_some(w.pace, |d, _| d.child(look::meta(p, if ahead { tr("Ahead of the pace") } else { tr("On pace") }))),
        )
        .into_any_element()
}

/// A provider's heading over its windows: its dot, its mark, its name and its plan.
pub fn provider_heading(p: &Palette, pr: &Provider, plan: &str, colored: bool) -> AnyElement {
    look::h_flex_row()
        .gap_2()
        .pt_3()
        .child(provider::dot(p, pr, colored))
        .child(provider::mark(p, pr, 16., colored))
        .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(pr.name))
        .child(look::meta(p, plan.to_string()))
        .into_any_element()
}

/// The banner that warns a limit is near: glass, washed with the tone of how near, the provider's mark, what is near
/// its limit and when it starts again, and what to do.
pub fn quota_banner(p: &Palette, pr: &Provider, title: &str, text: &str, used: f32, colored: bool, actions: Vec<AnyElement>) -> AnyElement {
    let lvl = level(used);
    let tone = look::tone(p, if lvl == Level::Critical { Hue::Red } else { Hue::Amber });
    theme::glass(div().flex().flex_row().items_center(), p, Glass::Menu)
        .w_full()
        .px_4()
        .py_3()
        .gap_3()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(tone.wash)
        .border_color(tone.edge)
        .child(provider::tile(p, pr, 32., colored))
        .child(
            v_stack()
                .flex_1()
                .min_w_0()
                .gap(px(2.))
                .child(
                    look::h_flex_row()
                        .gap_2()
                        .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(title.to_string()))
                        .child(div().text_xs().font_weight(FontWeight::MEDIUM).text_color(tone.ink).child(crate::i18n::percent((used * 100.0).round()))),
                )
                .child(div().text_xs().text_color(p.text_secondary).child(text.to_string()))
                .child(div().pt_1().child(meter(p, used, None, tone.ink, 4.))),
        )
        .children(actions)
        .into_any_element()
}

/// The context ring: how full the model's context window is, as a ring that fills clockwise from the top, in the ink
/// of its level.
pub fn context_ring(p: &Palette, used: f32, diameter: f32) -> AnyElement {
    let used = used.clamp(0.0, 1.0);
    let ink = level(used).color(p, p.text_secondary);
    let track = p.switch_track;
    canvas(
        |_, _, _| {},
        move |b, _, window, _| {
            let c = b.center();
            let r = (diameter / 2.0) - 1.5;
            let ring = |from: f32, to: f32| {
                let mut path = PathBuilder::stroke(px(2.5));
                let steps = ((to - from) * 64.0).ceil().max(1.0) as usize;
                for i in 0..=steps {
                    let a = (from + (to - from) * i as f32 / steps as f32) * std::f32::consts::TAU - std::f32::consts::FRAC_PI_2;
                    let pt = point(c.x + px(r * a.cos()), c.y + px(r * a.sin()));
                    if i == 0 {
                        path.move_to(pt);
                    } else {
                        path.line_to(pt);
                    }
                }
                path.build().ok()
            };
            if let Some(path) = ring(0.0, 1.0) {
                window.paint_path(path, track);
            }
            if used > 0.0
                && let Some(path) = ring(0.0, used)
            {
                window.paint_path(path, ink);
            }
        },
    )
    .size(px(diameter))
    .flex_shrink_0()
    .into_any_element()
}

/// A column (what `v_flex` gives, without its import here).
fn v_stack() -> Div {
    div().flex().flex_col()
}

#[cfg(test)]
mod tests {
    use super::{Level, level};

    #[test]
    fn a_window_turns_amber_then_red_as_it_fills() {
        assert_eq!(level(0.2), Level::Normal);
        assert_eq!(level(0.749), Level::Normal);
        assert_eq!(level(0.75), Level::High);
        assert_eq!(level(0.9), Level::Critical);
        assert_eq!(level(1.2), Level::Critical);
    }
}
