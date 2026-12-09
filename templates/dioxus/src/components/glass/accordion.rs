//! An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together
//! over 0.45 s, while the others make room. The label leaves at once, the content rises in 150 ms later, and the card
//! takes the soft light of a choice as it opens. While one is open, glass buttons step to the card before or after it
//! and close it (Escape closes it too). Up to five items; the close button sits at the stage's top right, so put the
//! accordion straight in its GlassStage. Values from the liquid-glass kit (glass-accordion.tsx).

use dioxus::prelude::*;

use super::super::{Icon, IconName, use_id};
use super::{Options, use_part};

/// One item of a [`GlassAccordion`]: the pill's label and icon, and the card it grows into.
#[derive(Clone, PartialEq)]
pub struct GlassAccordionItem {
    pub value: String,
    pub label: String,
    /// An icon before the label, drawn thin.
    pub icon: Option<IconName>,
    pub content: Element,
}

#[component]
pub fn GlassAccordion(
    items: Vec<GlassAccordionItem>,
    /// The list's accessible name.
    #[props(into)]
    label: String,
    /// The buttons' accessible names.
    #[props(into)]
    previous_label: String,
    #[props(into)] next_label: String,
    #[props(into)] close_label: String,
    /// The open item's value, if any.
    value: Option<String>,
    #[props(into, default)] class: String,
    /// The item opened (its value), or none once closed.
    onchange: EventHandler<Option<String>>,
) -> Element {
    let id = use_id("glass-accordion");
    let index = value.as_ref().and_then(|value| items.iter().position(|item| &item.value == value));
    let mounted = use_part("accordion", &id, Options::new().num("index", index.map_or(-1.0, |i| i as f64)).build());
    // Open at first or not; the glass opens and closes the items from then on.
    let first = use_hook(|| index);
    let values: Vec<String> = items.iter().map(|item| item.value.clone()).collect();
    rsx! {
        div { id: "{id}", class: "glass-accordion {class}", "data-slot": "glass-accordion", "data-glass-skip": "", onmounted: mounted,
            div { class: "glass-accordion__steps",
                span { class: "glass-accordion__wrap",
                    button { r#type: "button", class: "glass-accordion__button", "data-glass-act": "prev", aria_label: "{previous_label}",
                        Icon { name: IconName::ChevronUp, size: 20, stroke: 2.5 }
                    }
                }
                span { class: "glass-accordion__wrap",
                    button { r#type: "button", class: "glass-accordion__button", "data-glass-act": "next", aria_label: "{next_label}",
                        Icon { name: IconName::ChevronDown, size: 20, stroke: 2.5 }
                    }
                }
            }
            ul { class: "glass-accordion__list", aria_label: "{label}",
                for (i , item) in items.into_iter().enumerate() {
                    li { key: "{i}", class: "glass-accordion__item", "data-glass-item": "", "data-open": if first == Some(i) { "" },
                        div { class: "glass-accordion__pill", "data-glass-pill": "",
                            button {
                                r#type: "button",
                                class: "glass-accordion__label",
                                "data-glass-label": "",
                                aria_expanded: "{first == Some(i)}",
                                aria_controls: "{id}-{i}",
                                if let Some(icon) = item.icon {
                                    Icon { name: icon, size: 28, stroke: 1.5 }
                                }
                                "{item.label}"
                            }
                            div { id: "{id}-{i}", class: "glass-accordion__card", role: "region", tabindex: "-1", {item.content} }
                        }
                    }
                }
            }
            span { class: "glass-accordion__wrap glass-accordion__wrap--close",
                button { r#type: "button", class: "glass-accordion__button", "data-glass-act": "close", aria_label: "{close_label}",
                    Icon { name: IconName::Close, size: 20, stroke: 2.5 }
                }
            }
            // (the item a click, a button or Escape opens: the glass says its place here, -1 once closed)
            input {
                id: "{id}-value",
                r#type: "hidden",
                oninput: move |e| onchange.call(e.value().parse::<usize>().ok().and_then(|i| values.get(i).cloned())),
            }
        }
    }
}
