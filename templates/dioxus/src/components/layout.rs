//! The pieces a page is laid out with: its header, a section title, a setting card (icon, title, description and the
//! control on the right, with an optional part under it) and a free card.

use dioxus::prelude::*;

use super::{Icon, IconName};

#[component]
pub fn PageHeader(#[props(into)] title: String, #[props(into, default)] subtitle: String) -> Element {
    rsx! {
        header { class: "page-header",
            h1 { class: "page-header__title", "{title}" }
            if !subtitle.is_empty() {
                p { class: "page-header__subtitle", "{subtitle}" }
            }
        }
    }
}

#[component]
pub fn Section(#[props(into)] title: String) -> Element {
    rsx! {
        h2 { class: "section", "{title}" }
    }
}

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
