//! A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim
//! pulls the picture towards the centre. It has no light of its own but where it is pressed. Values from the
//! liquid-glass kit (glass-card.tsx).

use dioxus::prelude::*;

use super::super::use_id;
use super::{Options, use_part};

#[component]
pub fn GlassCard(
    /// The corner radius in pixels, for the card and its glass.
    #[props(default = 28.0)]
    radius: f64,
    #[props(into, default)] class: String,
    /// Its role for assistive technology (`group` for a card that holds one thing).
    #[props(into)]
    role: Option<String>,
    /// Its name for assistive technology.
    #[props(into)]
    label: Option<String>,
    children: Element,
) -> Element {
    let id = use_id("glass-card");
    let mounted = use_part("card", &id, Options::new().num("radius", radius).build());
    rsx! {
        div {
            id: "{id}",
            class: "glass-card {class}",
            "data-slot": "glass-card",
            "data-glass-skip": "",
            role,
            aria_label: label,
            style: "border-radius: {radius}px",
            onmounted: mounted,
            {children}
        }
    }
}
