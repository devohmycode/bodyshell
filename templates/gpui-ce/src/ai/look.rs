//! The looks the agent components share: Zeron's palette of hues (`ui/ds/palette.luau`, MIT), an agent's states
//! and their colours (`ui/ds/status.luau`), the code's wash and face, and a pulsing dot. The spinner and the tabs
//! (Zeron's segmented control) are general controls: `controls::spinner`, `controls::tabs`.

use std::time::Duration;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::theme::{self, Palette};
use crate::i18n::tr;

/// A hue of Zeron's palette. Each is drawn at its 400 step on the dark glass and at its 600 step on the light one,
/// so every hue reads at the same perceived lightness. (The whole palette is here, for your own components: not
/// every hue is used by the demonstration.)
#[allow(dead_code)]
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Hue {
    Gray,
    Red,
    Orange,
    Amber,
    Yellow,
    Lime,
    Green,
    Emerald,
    Teal,
    Cyan,
    Sky,
    Blue,
    Indigo,
    Violet,
    Purple,
    Fuchsia,
    Pink,
    Rose,
}

impl Hue {
    /// The steps 300, 400, 500 and 600 of the hue (Zeron's OKLCH palette).
    const fn steps(self) -> [u32; 4] {
        match self {
            Hue::Gray => [0xC5C5CA, 0xAAAAB0, 0x909097, 0x77777D],
            Hue::Red => [0xFFADA6, 0xF9837B, 0xE4605B, 0xC54744],
            Hue::Orange => [0xFFB58F, 0xF4925E, 0xE07434, 0xC25A14],
            Hue::Amber => [0xF5C283, 0xE9A64B, 0xD68D0A, 0xB47501],
            Hue::Yellow => [0xE6D288, 0xD7BD54, 0xC6A81C, 0xA88C04],
            Hue::Lime => [0xBBDB95, 0x9FC768, 0x86B241, 0x6D9624],
            Hue::Green => [0x9EDAA5, 0x73C580, 0x4DAE60, 0x329248],
            Hue::Emerald => [0x91DAB5, 0x5DC496, 0x27AC7A, 0x039062],
            Hue::Teal => [0x8ED8CB, 0x58C2B2, 0x18AA99, 0x068D7E],
            Hue::Cyan => [0x8AD5E1, 0x51BFCE, 0x09A6B7, 0x058A98],
            Hue::Sky => [0x8BD0F4, 0x54B7E6, 0x149DD2, 0x0482AF],
            Hue::Blue => [0xA3C8FE, 0x74ACFE, 0x4B8FF3, 0x3375D4],
            Hue::Indigo => [0xB5C2FF, 0x93A3FE, 0x7584F4, 0x5E6AD5],
            Hue::Violet => [0xC6BBFE, 0xAD98FE, 0x9579EE, 0x7C5FD0],
            Hue::Purple => [0xD6B4FE, 0xC191F6, 0xA971E3, 0x8F58C5],
            Hue::Fuchsia => [0xEBACEE, 0xDA88DE, 0xC367C9, 0xA64EAC],
            Hue::Pink => [0xFAA9CF, 0xEC83B7, 0xD6629E, 0xB84984],
            Hue::Rose => [0xFFABB5, 0xF78192, 0xE25E76, 0xC3445E],
        }
    }
}

/// A hue as a mark, a dot or a bar wears it: 400 in the dark, 600 in the light.
pub fn hue(p: &Palette, h: Hue) -> Hsla {
    let s = h.steps();
    theme::hex(if p.dark { s[1] } else { s[3] })
}

/// A hue as text on its own wash wears it: a step paler in the dark (300), a step deeper in the light (600).
pub fn ink(p: &Palette, h: Hue) -> Hsla {
    let s = h.steps();
    theme::hex(if p.dark { s[0] } else { s[3] })
}

/// `c` at an opacity, whatever its own.
pub fn alpha(c: Hsla, a: f32) -> Hsla {
    let mut c = c;
    c.alpha = a;
    c
}

/// The tones of a note (Zeron's `tone`): its ink, its wash and its edge.
#[derive(Clone, Copy)]
pub struct Tone {
    pub ink: Hsla,
    pub wash: Hsla,
    pub edge: Hsla,
}

pub fn tone(p: &Palette, h: Hue) -> Tone {
    let c = hue(p, h);
    Tone { ink: ink(p, h), wash: alpha(c, 0.14), edge: alpha(c, 0.30) }
}

/// The wash code sits on (a command's output, a diff, a code block): deeper than the page in the dark, a breath of
/// grey on the light.
pub fn code_bg(p: &Palette) -> Hsla {
    if p.dark { theme::hex8(0x00000047) } else { theme::hex8(0x0000000A) }
}

/// The face code is set in: JetBrains Mono, built into the app, unless a theme folder or the user chooses another.
pub fn mono() -> SharedString {
    theme::mono_family().into()
}

/// Where an agent, a tool or a task stands (Zeron's `ds/status`): each state has a word, a glyph and a hue. (All of
/// Zeron's states are here, though the demonstration does not show every one.)
#[allow(dead_code)]
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Status {
    /// Under way: the working ring, in the text's own ink.
    Working,
    /// Not started yet, or waiting on others.
    Waiting,
    /// Asks you something.
    Input,
    /// Waits for your yes before it acts.
    Approval,
    /// Plans before it acts.
    Plan,
    Done,
    Failed,
    /// Stopped by a limit (a quota, a budget).
    Limited,
}

impl Status {
    pub fn label(self) -> &'static str {
        match self {
            Status::Working => tr("Working"),
            Status::Waiting => tr("Waiting"),
            Status::Input => tr("Asks you"),
            Status::Approval => tr("Awaits your approval"),
            Status::Plan => tr("Planning"),
            Status::Done => tr("Done"),
            Status::Failed => tr("Failed"),
            Status::Limited => tr("Limit reached"),
        }
    }

    pub fn color(self, p: &Palette) -> Hsla {
        match self {
            Status::Working => p.text_secondary,
            Status::Waiting => hue(p, Hue::Gray),
            Status::Input => hue(p, Hue::Indigo),
            Status::Approval => hue(p, Hue::Amber),
            Status::Plan => hue(p, Hue::Violet),
            Status::Done => hue(p, Hue::Emerald),
            Status::Failed => hue(p, Hue::Red),
            Status::Limited => hue(p, Hue::Orange),
        }
    }

    pub fn icon(self) -> L {
        match self {
            Status::Working => L::LoaderCircle,
            Status::Waiting => L::Circle,
            Status::Input => L::MessageCircleQuestionMark,
            Status::Approval => L::ShieldAlert,
            Status::Plan => L::ListTodo,
            Status::Done => L::CircleCheck,
            Status::Failed => L::CircleX,
            Status::Limited => L::Gauge,
        }
    }
}

/// A state's glyph in its hue; the working one turns.
pub fn status_icon(id: impl Into<ElementId>, p: &Palette, status: Status, size: f32) -> AnyElement {
    if status == Status::Working {
        return crate::controls::spinner(id, p, size, status.label());
    }
    Icon::new(status.icon()).size(px(size)).text_color(status.color(p)).into_any_element()
}

/// A list row's dot: the state's hue, breathing while it works or waits on you.
pub fn status_dot(id: impl Into<ElementId>, p: &Palette, status: Status) -> AnyElement {
    let color = status.color(p);
    let dot = div().size(px(7.)).flex_shrink_0().rounded_full().bg(color);
    if matches!(status, Status::Working | Status::Input | Status::Approval) {
        dot.with_animation(id, Animation::new(Duration::from_millis(1400)).repeat().with_max_fps(crate::controls::WAITING_FPS).with_easing(pulsating_between(0.35, 1.0)), |d, t| d.opacity(t)).into_any_element()
    } else {
        dot.into_any_element()
    }
}

/// A text a light sweeps over, left to right, again and again: what is under way (the agent's state, the tool that
/// runs). Its letters go from the quiet ink to the text's own as the light passes; without animations it stays in the
/// quiet ink.
pub fn shimmer(id: impl Into<ElementId>, p: &Palette, text: impl Into<SharedString>) -> AnyElement {
    let text: SharedString = text.into();
    let (quiet, lit) = (p.text_secondary, p.text);
    if !p.animations || text.is_empty() {
        return div().text_color(quiet).child(text).into_any_element();
    }
    // the letters' byte ranges, so that each can take its own colour
    let letters: Vec<std::ops::Range<usize>> = text.char_indices().map(|(at, c)| at..at + c.len_utf8()).collect();
    let count = letters.len() as f32;
    // the light is a quarter of the text wide (four letters at least), and starts and ends off the text
    let width = (count / 4.).max(4.);
    let seconds = (0.8 + count * 0.04).clamp(1.2, 3.0);
    let sweep = Animation::new(Duration::from_secs_f32(seconds)).repeat().with_max_fps(crate::controls::WAITING_FPS);
    let shown = text.clone();
    div()
        .text_color(quiet)
        .child(StyledText::new(text.clone()).with_animation(id, sweep, move |_, t| {
            let center = -width + t * (count + 2. * width);
            let lights = letters.iter().enumerate().filter_map(|(i, range)| {
                let near = 1. - ((i as f32 - center).abs() / width);
                (near > 0.).then(|| {
                    // a soft edge: brighter at the light's middle
                    let k = 0.5 - 0.5 * (near * std::f32::consts::PI).cos();
                    (range.clone(), HighlightStyle { color: Some(mix(quiet, lit, k)), ..Default::default() })
                })
            });
            StyledText::new(shown.clone()).with_highlights(lights.collect::<Vec<_>>())
        }))
        .into_any_element()
}

/// The colour `k` of the way from `a` to `b`, keeping `a`'s hue (for inks, which are greys or near greys).
fn mix(a: Hsla, b: Hsla, k: f32) -> Hsla {
    let at = |x: f32, y: f32| x + (y - x) * k;
    let mut c = a;
    c.color.saturation = at(a.color.saturation, b.color.saturation);
    c.color.lightness = at(a.color.lightness, b.color.lightness);
    c.alpha = at(a.alpha, b.alpha);
    c
}

/// A state as a small word on its wash, with its glyph.
pub fn status_pill(id: impl Into<ElementId>, p: &Palette, status: Status) -> AnyElement {
    let color = status.color(p);
    let wash = if status == Status::Working { p.secondary_bg } else { alpha(color, 0.14) };
    h_flex_row()
        .h(px(22.))
        .px(px(8.))
        .gap(px(5.))
        .rounded_full()
        .bg(wash)
        .text_xs()
        .font_weight(FontWeight::MEDIUM)
        .text_color(if status == Status::Working { p.text_secondary } else { color })
        .child(status_icon(id, p, status, 12.))
        .child(status.label())
        .into_any_element()
}

/// A row of items centred on one line (what `h_flex` gives, without its import in every file).
pub fn h_flex_row() -> Div {
    div().flex().flex_row().items_center().flex_shrink_0()
}

/// A small grey count or label in tabular figures, for a line of metadata.
pub fn meta(p: &Palette, text: impl Into<SharedString>) -> Div {
    div().text_xs().text_color(p.text_tertiary).whitespace_nowrap().child(text.into())
}

/// A hairline, across or down.
pub fn rule(p: &Palette) -> Div {
    div().h(px(1.)).w_full().flex_shrink_0().bg(p.divider)
}

/// A keyboard key, as a hint shows it (Zeron's `kbd`).
pub fn kbd(p: &Palette, key: &'static str) -> AnyElement {
    div()
        .h(px(18.))
        .min_w(px(18.))
        .px(px(4.))
        .flex()
        .items_center()
        .justify_center()
        .rounded(px(4.))
        .border_1()
        .border_color(p.border)
        .bg(p.secondary_bg)
        .text_xs()
        .text_color(p.text_secondary)
        .child(key)
        .into_any_element()
}

/// A hint at a panel's foot: keys and what they do (`↑↓ Naviguer`).
pub fn key_hints(p: &Palette, hints: &[(&[&'static str], &'static str)]) -> AnyElement {
    h_flex_row()
        .w_full()
        .gap_3()
        .px_2()
        .py(px(6.))
        .children(hints.iter().map(|(keys, what)| {
            h_flex_row().gap_1().children(keys.iter().map(|k| kbd(p, k))).child(div().text_xs().text_color(p.text_tertiary).child(*what))
        }))
        .into_any_element()
}

/// A figure in large type over its label, with a change beside it (Zeron's `stat`).
pub fn stat(p: &Palette, value: impl Into<SharedString>, label: impl Into<SharedString>, delta: Option<(String, Hsla)>) -> AnyElement {
    div()
        .flex()
        .flex_col()
        .gap(px(2.))
        .child(
            h_flex_row()
                .items_baseline()
                .gap_2()
                .child(div().text_2xl().font_weight(FontWeight::SEMIBOLD).child(value.into()))
                .when_some(delta, |d, (text, color)| d.child(div().text_xs().font_weight(FontWeight::MEDIUM).text_color(color).child(text))),
        )
        .child(div().text_xs().text_color(p.text_secondary).child(label.into()))
        .into_any_element()
}

#[cfg(test)]
mod tests {
    // (not `super::*`: GPUI's prelude brings a `test` of its own)
    use super::mix;

    #[test]
    fn the_shimmer_goes_from_the_quiet_ink_to_the_text() {
        let p = crate::theme::Palette::dark();
        assert_eq!(mix(p.text_secondary, p.text, 0.), p.text_secondary);
        let lit = mix(p.text_secondary, p.text, 1.);
        assert!((lit.color.lightness - p.text.color.lightness).abs() < 1e-6 && (lit.alpha - p.text.alpha).abs() < 1e-6);
        // halfway, halfway in lightness and in opacity (the quiet ink may be the text's at a lower opacity)
        let half = mix(p.text_secondary, p.text, 0.5);
        let middle = |a: f32, b: f32| (a + b) / 2.;
        assert!((half.color.lightness - middle(p.text_secondary.color.lightness, p.text.color.lightness)).abs() < 1e-6);
        assert!((half.alpha - middle(p.text_secondary.alpha, p.text.alpha)).abs() < 1e-6);
        assert_ne!(p.text_secondary, p.text);
    }
}
