//! What a page or a part of it shows when it has nothing yet: an icon, a title, a text and, given as `children`, an
//! optional action.

use dioxus::prelude::*;

use super::{Icon, IconName};

#[component]
pub fn EmptyState(
    #[props(default = IconName::Inbox)] icon: IconName,
    #[props(into)] title: String,
    #[props(into, default)] text: String,
    children: Element,
) -> Element {
    rsx! {
        div { class: "empty-state",
            span { class: "empty-state__icon", Icon { name: icon, size: 28 } }
            h3 { class: "empty-state__title", "{title}" }
            if !text.is_empty() {
                p { class: "empty-state__text", "{text}" }
            }
            div { class: "empty-state__action", {children} }
        }
    }
}
