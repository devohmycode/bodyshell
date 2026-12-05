//! One choice among a few: radio buttons drawn as a tray of segments, or as colour swatches. They are native radio
//! buttons of one group: Tab reaches the chosen one, the arrow keys move the choice, a click picks one.

use dioxus::prelude::*;

use super::{Icon, IconName};

/// Segments: each option is `(value, label)`, `selected` is the chosen value. `name` groups the radio buttons and
/// must be unique in the window.
#[component]
pub fn Choice(
    #[props(into)] name: String,
    #[props(into)] label: String,
    options: Vec<(String, String)>,
    #[props(into)] selected: String,
    onchange: EventHandler<String>,
) -> Element {
    rsx! {
        div { class: "segmented", role: "radiogroup", aria_label: "{label}",
            for (value , text) in options {
                label { key: "{value}", class: "segmented__item",
                    input {
                        class: "segmented__input",
                        r#type: "radio",
                        name: "{name}",
                        value: "{value}",
                        checked: value == selected,
                        onchange: {
                            let value = value.clone();
                            move |_| onchange.call(value.clone())
                        },
                    }
                    span { class: "segmented__label", "{text}" }
                }
            }
        }
    }
}

/// Colour swatches: each option is `(value, label, colour)`; an empty colour draws the theme's own accent.
#[component]
pub fn Swatches(
    #[props(into)] name: String,
    #[props(into)] label: String,
    options: Vec<(String, String, String)>,
    #[props(into)] selected: String,
    onchange: EventHandler<String>,
) -> Element {
    rsx! {
        div { class: "swatches", role: "radiogroup", aria_label: "{label}",
            for (value , text , colour) in options {
                label { key: "{value}", class: "swatch", title: "{text}",
                    input {
                        class: "swatch__input",
                        r#type: "radio",
                        name: "{name}",
                        value: "{value}",
                        aria_label: "{text}",
                        checked: value == selected,
                        onchange: {
                            let value = value.clone();
                            move |_| onchange.call(value.clone())
                        },
                    }
                    span {
                        class: if colour.is_empty() { "swatch__colour swatch__colour--theme" } else { "swatch__colour" },
                        style: if colour.is_empty() { String::new() } else { format!("background: {colour};") },
                        Icon { name: IconName::Check, size: 14 }
                    }
                }
            }
        }
    }
}
