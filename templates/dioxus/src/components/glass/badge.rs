//! A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass. It lies in
//! what the stage shows (not over it): under its glass, the badge colour over the picture, then the word. Pointing at
//! its parent speeds the word up. Values from the liquid-glass kit (glass-badge.tsx).

use dioxus::prelude::*;

use super::super::use_id;
use super::{Options, use_part};

#[component]
pub fn GlassBadge(
    /// The word.
    #[props(into)]
    text: String,
    /// The badge's colour: a theme colour by default (`hsl(var(--accent))`).
    #[props(into)]
    color: Option<String>,
    /// The word's colour (`hsl(var(--accent-fg))` by default).
    #[props(into)]
    ink: Option<String>,
    /// The dot's colour, the word's by default.
    #[props(into)]
    dot: Option<String>,
    /// How much of the badge colour covers the picture under the glass, 0 to 1.
    #[props(default = 0.82)]
    tint: f64,
    /// Words a second the word flows by; 0 holds it still.
    #[props(default = 0.4)]
    speed: f64,
    #[props(into, default)] class: String,
) -> Element {
    let id = use_id("glass-badge");
    let color = color.unwrap_or_else(|| "hsl(var(--accent))".into());
    let ink = ink.unwrap_or_else(|| "hsl(var(--accent-fg))".into());
    let dot = dot.unwrap_or_else(|| ink.clone());
    let options = Options::new()
        .text("text", &text)
        .text("color", &color)
        .text("ink", &ink)
        .text("dot", &dot)
        .num("tint", tint)
        .num("speed", speed)
        .build();
    let mounted = use_part("badge", &id, options);
    rsx! {
        span {
            id: "{id}",
            class: "glass-badge {class}",
            "data-slot": "glass-badge",
            style: "background: {color}; color: {ink}",
            onmounted: mounted,
            span { class: "glass-badge__word", "aria-hidden": "true", "{text}" }
            span { class: "visually-hidden", "{text}" }
        }
    }
}
