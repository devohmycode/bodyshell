//! A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen
//! option, it clears while it travels or is held and frosts back over where it lands. Drag it across, click an
//! option or use the arrow keys. Values from the liquid-glass kit (glass-tabs, glass-lens).

use dioxus::prelude::*;

use super::super::use_id;
use super::{Options, use_part};

/// One option of the control.
#[derive(Clone, PartialEq, Debug)]
pub struct GlassTabsOption {
    pub value: String,
    pub label: String,
}

#[component]
pub fn GlassTabs(
    /// What the control is called for a screen reader.
    #[props(into)]
    label: String,
    options: Vec<GlassTabsOption>,
    /// The chosen option's value.
    #[props(into)]
    value: String,
    #[props(into, default)] class: String,
    onchange: EventHandler<String>,
) -> Element {
    let id = use_id("glass-tabs");
    let index = options.iter().position(|option| option.value == value).unwrap_or(0);
    let labels: Vec<&str> = options.iter().map(|option| option.label.as_str()).collect();
    // (the labels are there so that new ones are painted under the lens)
    let part = Options::new().num("index", index as f64).text("labels", &labels.join("\n")).build();
    let mounted = use_part("tabs", &id, part);
    let values: Vec<String> = options.iter().map(|option| option.value.clone()).collect();
    rsx! {
        div {
            id: "{id}",
            role: "radiogroup",
            aria_label: "{label}",
            class: "glass-tabs {class}",
            "data-slot": "glass-tabs",
            "data-glass-skip": "",
            onmounted: mounted,
            for (i , option) in options.iter().enumerate() {
                button {
                    key: "{option.value}",
                    r#type: "button",
                    role: "radio",
                    aria_checked: "{i == index}",
                    tabindex: if i == index { "0" } else { "-1" },
                    class: "glass-tabs__option",
                    "{option.label}"
                }
            }
            // (a click, a drag or the arrows choose: the glass says which option here, by its place)
            input {
                id: "{id}-value",
                r#type: "hidden",
                oninput: move |e| {
                    if let Some(picked) = e.value().parse::<usize>().ok().and_then(|i| values.get(i)) {
                        onchange.call(picked.clone());
                    }
                },
            }
        }
    }
}
