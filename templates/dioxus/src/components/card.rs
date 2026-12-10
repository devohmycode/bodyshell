//! Cards: a setting card (icon, title, description and the control on the right, with an optional part under it) and
//! a free card, in the theme's surface colour.

use dioxus::prelude::*;

use super::{Icon, IconName};

/// A card: `children` go on the right (the control), `below` under it (more controls, on the nested background).
#[component]
pub fn SettingCard(icon: IconName, #[props(into)] title: String, #[props(into, default)] description: String, below: Option<Element>, children: Element) -> Element {
    rsx! {
        section { class: "card",
            div { class: "card__main",
                div { class: "card__heading",
                    Icon { name: icon, size: 20 }
                    div {
                        h3 { class: "card__title", "{title}" }
                        if !description.is_empty() {
                            p { class: "card__description", "{description}" }
                        }
                    }
                }
                div { class: "card__actions", {children} }
            }
            if let Some(below) = below {
                div { class: "card__nested", {below} }
            }
        }
    }
}

#[component]
pub fn Panel(#[props(into, default)] class: String, children: Element) -> Element {
    rsx! {
        section { class: "card panel {class}", {children} }
    }
}
