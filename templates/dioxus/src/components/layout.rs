//! The pieces a page is laid out with: its header and a section title.

use dioxus::prelude::*;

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
