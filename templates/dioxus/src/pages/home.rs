//! The Home page: a welcome, the first steps with the template, and the way to the other pages.

use dioxus::prelude::*;

use crate::app::{Page, go};
use crate::components::{Button, ButtonKind, IconName, PageHeader, Panel, Section, SettingCard};
use crate::i18n::{tr, tr_with};
use crate::{APP_INITIAL, APP_NAME};

#[component]
pub fn Home() -> Element {
    rsx! {
        div { class: "page",
            PageHeader {
                title: tr_with("Welcome to {name}", &[("name", &APP_NAME)]),
                subtitle: tr("A starting point for a desktop application in Rust with Dioxus."),
            }
            Panel { class: "hero",
                span { class: "mark mark--large", aria_hidden: "true", "{APP_INITIAL}" }
                div {
                    h2 { class: "hero__title", {tr("A base ready to use")} }
                    p { class: "muted",
                        {tr("A frameless window with its own title bar and a navigation pane, light and dark themes, an accent colour, a frosted veil, base components and appearance settings that are kept between launches.")}
                    }
                }
            }
            Section { title: tr("Getting started") }
            Panel { class: "steps",
                Step { number: 1, title: tr("Rename the application"), text: tr("Its name, its identifier and its settings folder are in src/main.rs and src/settings.rs.") }
                Step { number: 2, title: tr("Add a page"), text: tr("A variant of Page in src/app.rs, then its component in src/pages/.") }
                Step { number: 3, title: tr("Build with the components"), text: tr("In src/components/, each component is written in rsx! and styled by src/styles/components.css.") }
            }
            Section { title: tr("What the template holds") }
            // @bodyshell:if gallery
            SettingCard {
                icon: IconName::Grid,
                title: tr("Gallery"),
                description: tr("The 24 base components, live: buttons, fields, lists, table, menus, alerts and more"),
                Button { label: tr("View"), onclick: move |_| go(Page::Gallery) }
            }
            // @bodyshell:end
            SettingCard {
                icon: IconName::Palette,
                title: tr("Appearance"),
                description: tr("Theme, accent colour, frosted veil and language"),
                Button { label: tr("Open"), kind: ButtonKind::Accent, onclick: move |_| go(Page::Appearance) }
            }
            SettingCard {
                icon: IconName::Info,
                title: tr("About"),
                description: tr("Version, stack and licences"),
                Button { label: tr("Open"), onclick: move |_| go(Page::About) }
            }
        }
    }
}

#[component]
fn Step(number: u32, #[props(into)] title: String, #[props(into)] text: String) -> Element {
    rsx! {
        div { class: "step",
            span { class: "step__number", "{number}" }
            div {
                h3 { class: "card__title", "{title}" }
                p { class: "card__description", "{text}" }
            }
        }
    }
}
