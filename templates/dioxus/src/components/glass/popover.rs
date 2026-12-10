//! A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover,
//! then folds back. A button marked `data-glass-close` inside it closes it (its own click does the rest); so do
//! Escape, Tab out of it and a press outside. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).

use dioxus::prelude::*;

use super::super::use_id;
use super::{Options, use_part};

#[component]
pub fn GlassPopover(
    /// What the glass button shows: an icon and its label (a GlassSwap comes back letter by letter).
    trigger: Element,
    /// The button's accessible name, when what it shows is not text.
    #[props(into)]
    trigger_label: Option<String>,
    #[props(into)] title: String,
    #[props(into)] description: Option<String>,
    #[props(into, default)] class: String,
    /// The popover's content: mark the buttons that close it `data-glass-close`.
    children: Element,
) -> Element {
    let id = use_id("glass-popover");
    let mounted = use_part("popover", &id, Options::new().build());
    rsx! {
        div { id: "{id}", class: "glass-morph {class}", "data-slot": "glass-popover", "data-glass-skip": "", onmounted: mounted,
            span { class: "glass-morph__wrap", "data-glass-wrap": "",
                button {
                    r#type: "button",
                    class: "glass-trigger",
                    "data-glass-trigger": "",
                    aria_haspopup: "dialog",
                    aria_expanded: "false",
                    aria_controls: "{id}-panel",
                    aria_label: trigger_label,
                    {trigger}
                }
            }
            span { class: "glass-shadow", "data-glass-shadow": "", "aria-hidden": "true" }
            div {
                id: "{id}-panel",
                class: "glass-morph__panel glass-morph__panel--popover",
                "data-glass-panel": "",
                role: "dialog",
                aria_labelledby: "{id}-title",
                aria_describedby: if description.is_some() { "{id}-description" },
                hidden: true,
                div { class: "glass-popover__body", "data-glass-list": "",
                    h2 { id: "{id}-title", class: "glass-popover__title", "{title}" }
                    if let Some(description) = &description {
                        p { id: "{id}-description", class: "glass-popover__description", "{description}" }
                    }
                    {children}
                }
            }
        }
    }
}
