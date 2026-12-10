//! The providers and agents an interface for AI names: each one's mark and an identity of its own (a hue and the
//! colours drawn from it), so a dot, a bar, a chip or a lane is known for whose it is at a glance.
//!
//! The marks come from Lobe Icons (MIT, `assets/providers/`, the set the Vue and React templates use) and remain the
//! trade marks of their owners. Where a provider has a brand colour the identity takes it; a mark worn in the text's
//! colour (OpenAI, xAI, Cursor…) is given a hue of Zeron's palette, so it still has one in a chart.
//!
//! Zeron itself draws every agent's mark in the text's ink on a quiet tile, never in a colour of the agent's own
//! (`ui/ds/agent_look.luau`): the setting **Provider colours**, which the app hands over with [`set_colored`], gives
//! that look back.

use gpui_kit::*;

use super::look::{self, Hue};
use crate::theme::{self, Palette};

/// A provider of models, or an agent that drives them.
pub struct Provider {
    pub id: &'static str,
    pub name: &'static str,
    /// Who makes it, in a few words.
    pub maker: &'static str,
    /// Its brand colour, where it has one (`0xRRGGBB`).
    pub brand: Option<u32>,
    /// The hue assigned where it has none.
    pub hue: Hue,
    /// Its mark: a 24 by 24 drawing, filled in one colour.
    pub mark: &'static [u8],
}

macro_rules! mark {
    ($file:literal) => {
        include_bytes!(concat!("../../assets/providers/", $file, ".svg"))
    };
}

pub const PROVIDERS: [Provider; 16] = [
    Provider { id: "claudecode", name: "Claude Code", maker: "Anthropic", brand: Some(0xD97757), hue: Hue::Orange, mark: mark!("claudecode") },
    Provider { id: "claude", name: "Claude", maker: "Anthropic", brand: Some(0xD97757), hue: Hue::Orange, mark: mark!("claude") },
    Provider { id: "anthropic", name: "Anthropic", maker: "Anthropic", brand: Some(0xD97757), hue: Hue::Orange, mark: mark!("anthropic") },
    Provider { id: "codex", name: "Codex", maker: "OpenAI", brand: Some(0x3F7EE8), hue: Hue::Blue, mark: mark!("codex") },
    Provider { id: "openai", name: "OpenAI", maker: "OpenAI", brand: None, hue: Hue::Emerald, mark: mark!("openai") },
    Provider { id: "gemini", name: "Gemini", maker: "Google", brand: Some(0x4C8DF6), hue: Hue::Blue, mark: mark!("gemini") },
    Provider { id: "antigravity", name: "Antigravity", maker: "Google", brand: Some(0x12B5A0), hue: Hue::Teal, mark: mark!("antigravity") },
    Provider { id: "grok", name: "Grok", maker: "xAI", brand: Some(0x8B5CF6), hue: Hue::Violet, mark: mark!("grok") },
    Provider { id: "xai", name: "xAI", maker: "xAI", brand: None, hue: Hue::Gray, mark: mark!("xai") },
    Provider { id: "cursor", name: "Cursor", maker: "Anysphere", brand: None, hue: Hue::Indigo, mark: mark!("cursor") },
    Provider { id: "mistral", name: "Mistral", maker: "Mistral AI", brand: Some(0xFA520F), hue: Hue::Orange, mark: mark!("mistral") },
    Provider { id: "deepseek", name: "DeepSeek", maker: "DeepSeek", brand: Some(0x4D6BFE), hue: Hue::Indigo, mark: mark!("deepseek") },
    Provider { id: "meta", name: "Meta", maker: "Meta", brand: Some(0x0A7CFF), hue: Hue::Sky, mark: mark!("meta") },
    Provider { id: "githubcopilot", name: "GitHub Copilot", maker: "GitHub", brand: None, hue: Hue::Purple, mark: mark!("githubcopilot") },
    Provider { id: "ollama", name: "Ollama", maker: "Ollama (local)", brand: None, hue: Hue::Lime, mark: mark!("ollama") },
    Provider { id: "openrouter", name: "OpenRouter", maker: "OpenRouter", brand: Some(0x6467F2), hue: Hue::Indigo, mark: mark!("openrouter") },
];

/// The provider behind an id (`"claudecode"`, `"codex"`…); an unknown id is a bug in the caller.
pub fn find(id: &str) -> &'static Provider {
    PROVIDERS.iter().find(|p| p.id == id).unwrap_or_else(|| panic!("unknown provider: {id}"))
}

/// The colours of a provider's identity, for the theme in use.
#[derive(Clone, Copy)]
pub struct Identity {
    /// Its mark, its dot, its bar.
    pub color: Hsla,
    /// Its name or a figure written in its colour (deeper on the light glass, so it reads).
    pub ink: Hsla,
    /// A surface washed with it: a chip, a tile, a lane.
    pub wash: Hsla,
    /// The edge of that surface.
    pub edge: Hsla,
    /// A glow under it (a tile's shadow, a running node's halo).
    pub glow: Hsla,
}

impl Provider {
    /// Its identity: its brand colour or its hue, washed and edged at Zeron's tones' strengths.
    pub fn identity(&self, p: &Palette) -> Identity {
        let color = match self.brand {
            Some(c) => theme::hex(c),
            None => look::hue(p, self.hue),
        };
        // on the light glass a brand colour is deepened a fifth for text, as the palette's 600 step is
        let ink = if p.dark {
            color
        } else {
            let mut c = color;
            c.lightness *= 0.8;
            c
        };
        Identity { color, ink, wash: look::alpha(color, 0.14), edge: look::alpha(color, 0.32), glow: look::alpha(color, 0.45) }
    }

    /// The colour its mark is drawn in: its brand colour (or the text's, for a mark that has none) when colours are
    /// on, the text's own when they are off.
    pub fn mark_color(&self, p: &Palette, colored: bool) -> Hsla {
        match self.brand {
            Some(c) if colored => theme::hex(c),
            _ => p.text,
        }
    }
}

/// Where the app keeps whether the providers wear their colours (see [`set_colored`]).
struct Colored(fn(&App) -> bool);

impl Global for Colored {}

/// Hands over the app's setting **Provider colours**, read each time a page asks; without it, they wear them.
pub fn set_colored(cx: &mut App, colored: fn(&App) -> bool) {
    cx.set_global(Colored(colored));
}

/// Whether the providers wear their colours (the setting given to [`set_colored`]; on without one).
pub fn colored(cx: &App) -> bool {
    cx.try_global::<Colored>().is_none_or(|c| (c.0)(cx))
}

/// A provider's mark, `size` px square.
pub fn mark(p: &Palette, pr: &Provider, size: f32, colored: bool) -> Svg {
    svg().data(pr.mark).size(px(size)).flex_shrink_0().text_color(pr.mark_color(p, colored))
}

/// The mark on a tile: washed with the identity when colours are on (a quiet tile in the text's ink when off, as
/// Zeron's agent marks).
pub fn tile(p: &Palette, pr: &Provider, size: f32, colored: bool) -> Div {
    let id = pr.identity(p);
    let (bg, edge) = if colored { (id.wash, id.edge) } else { (p.secondary_bg, p.border) };
    div()
        .size(px(size))
        .flex_shrink_0()
        .flex()
        .items_center()
        .justify_center()
        .rounded(px((size * 0.28).round()))
        .bg(bg)
        .border_1()
        .border_color(edge)
        .child(mark(p, pr, (size * 0.56).round(), colored))
}

/// A small pill with the mark and the name, on the identity's wash.
pub fn chip(p: &Palette, pr: &Provider, label: Option<&str>, colored: bool) -> Div {
    let id = pr.identity(p);
    let (bg, edge, text) = if colored { (id.wash, id.edge, id.ink) } else { (p.secondary_bg, transparent_black(), p.text) };
    look::h_flex_row()
        .h(px(22.))
        .pl(px(5.))
        .pr(px(8.))
        .gap(px(5.))
        .rounded_full()
        .bg(bg)
        .border_1()
        .border_color(edge)
        .text_xs()
        .font_weight(FontWeight::MEDIUM)
        .text_color(text)
        .child(mark(p, pr, 13., colored))
        .child(label.unwrap_or(pr.name).to_string())
}

/// A dot in the identity's colour (or the text's secondary ink, colours off), for a legend or a heading.
pub fn dot(p: &Palette, pr: &Provider, colored: bool) -> Div {
    div().size(px(8.)).flex_shrink_0().rounded_full().bg(if colored { pr.identity(p).color } else { p.text_secondary })
}

/// The colour a provider's series takes in a chart: its identity's, or, colours off, a grey step by its rank so the
/// series still part.
pub fn series_color(p: &Palette, pr: &Provider, colored: bool, rank: usize) -> Hsla {
    if colored {
        return pr.identity(p).color;
    }
    let steps = [0.92, 0.7, 0.5, 0.36, 0.26];
    look::alpha(p.text, steps[rank % steps.len()])
}

/// A model as the pickers, the tables and the charts name it.
pub struct Model {
    pub provider: &'static str,
    pub name: &'static str,
    /// Its context window, in thousands of tokens.
    pub context_k: u32,
    /// Prices for a million tokens, in dollars: in, out, and read from the cache. Demonstration values.
    pub price_in: f32,
    pub price_out: f32,
    pub price_cached: f32,
    /// Whether it runs on this computer (no price).
    pub local: bool,
}

/// The models the demonstration offers. **Names and prices are made up for the demo**: replace them with your own.
pub const MODELS: [Model; 9] = [
    Model { provider: "claude", name: "Claude Opus", context_k: 200, price_in: 15.0, price_out: 75.0, price_cached: 1.5, local: false },
    Model { provider: "claude", name: "Claude Sonnet", context_k: 1000, price_in: 3.0, price_out: 15.0, price_cached: 0.3, local: false },
    Model { provider: "claude", name: "Claude Haiku", context_k: 200, price_in: 1.0, price_out: 5.0, price_cached: 0.1, local: false },
    Model { provider: "openai", name: "GPT", context_k: 400, price_in: 1.25, price_out: 10.0, price_cached: 0.125, local: false },
    Model { provider: "gemini", name: "Gemini Pro", context_k: 1000, price_in: 2.5, price_out: 15.0, price_cached: 0.25, local: false },
    Model { provider: "gemini", name: "Gemini Flash", context_k: 1000, price_in: 0.3, price_out: 2.5, price_cached: 0.03, local: false },
    Model { provider: "grok", name: "Grok", context_k: 256, price_in: 3.0, price_out: 15.0, price_cached: 0.75, local: false },
    Model { provider: "mistral", name: "Mistral Large", context_k: 128, price_in: 2.0, price_out: 6.0, price_cached: 0.2, local: false },
    Model { provider: "ollama", name: "Llama (Ollama)", context_k: 128, price_in: 0.0, price_out: 0.0, price_cached: 0.0, local: true },
];

impl Model {
    pub fn provider(&self) -> &'static Provider {
        find(self.provider)
    }

    /// What a workload costs in dollars: `input` and `output` in millions of tokens, `cached` the share of the input
    /// read from the cache (0 to 1). Pure.
    pub fn cost(&self, input: f32, output: f32, cached: f32) -> f32 {
        let cached = cached.clamp(0.0, 1.0);
        input * (1.0 - cached) * self.price_in + input * cached * self.price_cached + output * self.price_out
    }
}

/// A price as the tables write it, in the interface's language: `$3.00`, `$0.125` (`3,00 $` in French), `—` for none.
pub fn price(dollars: f32) -> String {
    if dollars <= 0.0 {
        return "—".into();
    }
    let digits = if dollars < 1.0 && (dollars * 100.0).fract().abs() > 1e-3 { 3 } else { 2 };
    crate::i18n::money(format!("{:.*}", digits, dollars))
}

/// A count of tokens as people say it: `850`, `12.4 k`, `1.2 M` (`12,4 k` in French).
pub fn tokens(n: u64) -> String {
    match n {
        0..=999 => n.to_string(),
        1_000..=999_999 => trim_decimal(format!("{:.1}", n as f64 / 1e3)) + " k",
        _ => trim_decimal(format!("{:.1}", n as f64 / 1e6)) + " M",
    }
}

fn trim_decimal(s: String) -> String {
    crate::i18n::decimal(s.strip_suffix(".0").map(str::to_string).unwrap_or(s))
}

#[cfg(test)]
mod tests {
    use super::{MODELS, PROVIDERS, find, price, tokens};

    #[test]
    fn every_provider_has_a_mark_and_a_unique_id() {
        for p in &PROVIDERS {
            assert!(p.mark.starts_with(b"<svg"), "{} has no drawing", p.id);
            assert_eq!(PROVIDERS.iter().filter(|q| q.id == p.id).count(), 1, "{} twice", p.id);
        }
        for m in &MODELS {
            let _ = find(m.provider);
        }
    }

    #[test]
    fn a_workload_costs_what_its_tokens_do() {
        let opus = &MODELS[0];
        assert_eq!(opus.cost(1.0, 0.0, 0.0), 15.0);
        assert_eq!(opus.cost(0.0, 1.0, 0.0), 75.0);
        assert!((opus.cost(2.0, 0.0, 0.5) - (15.0 + 1.5)).abs() < 1e-4, "half the input from the cache");
        assert_eq!(MODELS[8].cost(5.0, 5.0, 0.0), 0.0, "a local model costs nothing per token");
    }

    #[test]
    fn figures_are_written_as_people_say_them() {
        assert_eq!(tokens(850), "850");
        // (in English, the language the tests run in)
        assert_eq!(tokens(12_400), "12.4 k");
        assert_eq!(tokens(200_000), "200 k");
        assert_eq!(tokens(1_250_000), "1.2 M");
        assert_eq!(price(3.0), "$3.00");
        assert_eq!(price(0.125), "$0.125");
        assert_eq!(price(0.0), "—");
    }
}
