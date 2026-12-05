//! A header that shows or hides what is under it. The header is a button: a click, Enter or Space opens or closes it,
//! and it tells assistive technology whether it is open (`aria-expanded`).

use dioxus::prelude::*;

use super::{Icon, IconName, use_id};

#[component]
pub fn Collapsible(#[props(into)] title: String, open: bool, ontoggle: EventHandler<bool>, children: Element) -> Element {
    let id = use_id("collapsible");
    rsx! {
        div { class: if open { "collapsible collapsible--open" } else { "collapsible" },
            button {
                r#type: "button",
                id: "{id}-header",
                class: "collapsible__header",
                aria_expanded: open,
                aria_controls: "{id}-panel",
                onclick: move |_| ontoggle.call(!open),
                span { class: "collapsible__chevron", Icon { name: IconName::ChevronRight, size: 16 } }
                span { "{title}" }
            }
            div {
                id: "{id}-panel",
                class: "collapsible__panel",
                role: "region",
                aria_labelledby: "{id}-header",
                hidden: !open,
                {children}
            }
        }
    }
}
