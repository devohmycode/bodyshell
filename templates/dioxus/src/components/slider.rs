//! A slider: a native range input (the arrow keys, Page Up and Page Down, Home and End move it) and its value beside
//! it. `oninput` follows the thumb; `onchange` comes once it is let go.

use dioxus::prelude::*;

#[component]
pub fn Slider(
    #[props(into)] label: String,
    value: u32,
    #[props(default = 0)] min: u32,
    #[props(default = 100)] max: u32,
    #[props(default = 1)] step: u32,
    /// What follows the value shown beside the slider (a unit: `" %"`).
    #[props(into, default)]
    suffix: String,
    /// What is shown beside the slider and read as its value, in place of the value and its suffix (`"1.18×"`).
    #[props(into)]
    text: Option<String>,
    #[props(default)] disabled: bool,
    oninput: EventHandler<u32>,
    onchange: Option<EventHandler<u32>>,
) -> Element {
    let fill = if max > min { (value.clamp(min, max) - min) as f32 * 100.0 / (max - min) as f32 } else { 0.0 };
    let shown = text.unwrap_or_else(|| format!("{value}{suffix}"));
    rsx! {
        span { class: "slider",
            input {
                class: "slider__input",
                r#type: "range",
                min: "{min}",
                max: "{max}",
                step: "{step}",
                value: "{value}",
                disabled,
                aria_label: "{label}",
                aria_valuetext: "{shown}",
                style: "--fill: {fill:.1}%",
                oninput: move |e| {
                    if let Ok(v) = e.value().parse::<u32>() {
                        oninput.call(v);
                    }
                },
                onchange: move |e| {
                    if let (Some(onchange), Ok(v)) = (onchange, e.value().parse::<u32>()) {
                        onchange.call(v);
                    }
                },
            }
            span { class: "slider__value", "{shown}" }
        }
    }
}
