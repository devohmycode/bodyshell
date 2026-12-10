//! A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a neck
//! that stretches and snaps; closing plays the same motion backwards. From the keys it opens and closes at once:
//! arrows, Home, End, a letter, Enter or Space to choose, Escape to close. Values from the liquid-glass kit
//! (glass-select.tsx and glass-popup.tsx).

use dioxus::prelude::*;

use super::super::{Icon, IconName, use_id};
use super::{Options, use_part};

/// One choice of a [`GlassSelect`] (its label shows in the list and, once chosen, on the button).
#[derive(Clone, PartialEq, Debug)]
pub struct GlassSelectOption {
    pub value: String,
    pub label: String,
    pub disabled: bool,
}

impl GlassSelectOption {
    pub fn new(value: impl Into<String>, label: impl Into<String>) -> Self {
        Self { value: value.into(), label: label.into(), disabled: false }
    }

    /// The same choice, shown but not chosen.
    pub fn disabled(self) -> Self {
        Self { disabled: true, ..self }
    }
}

#[component]
pub fn GlassSelect(
    /// The select's name, shown above it.
    #[props(into)]
    label: String,
    /// What the button says while nothing is chosen.
    #[props(into, default)]
    placeholder: String,
    options: Vec<GlassSelectOption>,
    /// The value chosen, if any.
    value: Option<String>,
    #[props(into, default)] class: String,
    onchange: EventHandler<String>,
) -> Element {
    let id = use_id("glass-select");
    let mounted = use_part("select", &id, Options::new().build());
    let selected = options.iter().find(|option| Some(&option.value) == value.as_ref()).cloned();
    rsx! {
        div { id: "{id}", class: "glass-select {class}", "data-slot": "glass-select", "data-glass-skip": "", onmounted: mounted,
            span { id: "{id}-label", class: "glass-select__label", "{label}" }
            span { class: "glass-select__wrap", "data-glass-wrap": "",
                button {
                    r#type: "button",
                    class: "glass-select__trigger",
                    "data-glass-trigger": "",
                    role: "combobox",
                    aria_haspopup: "listbox",
                    aria_expanded: "false",
                    aria_controls: "{id}-list",
                    aria_labelledby: "{id}-label {id}-chosen",
                    if let Some(selected) = &selected {
                        span { id: "{id}-chosen", "{selected.label}" }
                    } else {
                        span { id: "{id}-chosen", class: "glass-select__placeholder", "{placeholder}" }
                    }
                    Icon { name: IconName::ChevronDown, size: 16 }
                }
            }
            span { class: "glass-shadow", "data-glass-shadow": "", "aria-hidden": "true" }
            div { id: "{id}-list", class: "glass-select__panel", "data-glass-panel": "", hidden: true,
                div { class: "glass-select__list", "data-glass-list": "", role: "listbox", aria_labelledby: "{id}-label",
                    for (index , option) in options.iter().enumerate() {
                        div {
                            key: "{option.value}",
                            class: "glass-select__option",
                            role: "option",
                            tabindex: "-1",
                            "data-value": "{option.value}",
                            aria_selected: "{Some(&option.value) == value.as_ref()}",
                            aria_disabled: if option.disabled { "true" },
                            style: "--i: {index}",
                            "{option.label}"
                        }
                    }
                }
            }
            // (a choice by a click or the keys: the glass says its value here)
            input { id: "{id}-value", r#type: "hidden", oninput: move |e| onchange.call(e.value()) }
        }
    }
}
