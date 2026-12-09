//! A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as
//! it moves. Drag it, click the track to jump, or use the arrow keys (a native range input). Sizes and optics are the
//! liquid-glass kit's (controls/glass: physics.ts, RangeSlider.tsx).

use dioxus::prelude::*;

use super::super::{Icon, IconName, use_id};
use super::{Options, use_part};

#[component]
pub fn GlassSlider(
    /// What the slider sets, shown over it.
    #[props(into)]
    label: String,
    value: f64,
    #[props(default = 0.0)] min: f64,
    #[props(default = 100.0)] max: f64,
    #[props(default = 1.0)] step: f64,
    /// The filled part's colour: a theme colour by default (`hsl(var(--accent))`).
    #[props(into)]
    color: Option<String>,
    /// An icon before the track.
    start: Option<IconName>,
    /// An icon after the track.
    end: Option<IconName>,
    #[props(default)] disabled: bool,
    #[props(into, default)] class: String,
    onchange: EventHandler<f64>,
) -> Element {
    let id = use_id("glass-slider");
    let color = color.unwrap_or_else(|| "hsl(var(--accent))".into());
    let current = value.clamp(min, max.max(min));
    let options = Options::new()
        .num("value", current)
        .num("min", min)
        .num("max", max)
        .num("step", step)
        .text("color", &color)
        .build();
    let mounted = use_part("slider", &id, options);
    rsx! {
        div { id: "{id}", class: "glass-slider {class}", "data-slot": "glass-slider", "data-glass-skip": "", onmounted: mounted,
            div { class: "glass-slider__head",
                label { r#for: "{id}-input", "{label}" }
                output { "for": "{id}-input", class: "glass-slider__value", "{current}" }
            }
            div { class: "glass-slider__row",
                if let Some(icon) = start {
                    Icon { name: icon, size: 16 }
                }
                div { class: "glass-slider__track", "data-glass-track": "",
                    input {
                        id: "{id}-input",
                        class: "glass-slider__input",
                        r#type: "range",
                        min: "{min}",
                        max: "{max}",
                        step: "{step}",
                        value: "{current}",
                        disabled,
                        style: "accent-color: {color}",
                        // (the arrow keys move the native input; a drag on the glass sets its value and sends this too)
                        oninput: move |e| {
                            if let Ok(v) = e.value().parse::<f64>() {
                                onchange.call(v);
                            }
                        },
                    }
                }
                if let Some(icon) = end {
                    Icon { name: icon, size: 16 }
                }
            }
        }
    }
}
