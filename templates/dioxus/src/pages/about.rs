//! The About page: the app's name and version, what it is built with, and the licences.

use dioxus::prelude::*;

use crate::components::{IconName, PageHeader, Panel, SettingCard};
use crate::i18n::{tr, tr_with};
use crate::{APP_INITIAL, APP_NAME};

/// The Dioxus release the app is built with (the one `Cargo.toml` pins).
const DIOXUS_VERSION: &str = "0.7.10";

#[component]
pub fn About() -> Element {
    let version = env!("CARGO_PKG_VERSION");
    rsx! {
        div { class: "page",
            PageHeader { title: tr("About") }
            Panel { class: "hero",
                span { class: "mark mark--large", aria_hidden: "true", "{APP_INITIAL}" }
                div {
                    h2 { class: "hero__title", "{APP_NAME}" }
                    span { class: "chip", {tr_with("Version {version}", &[("version", &version)])} }
                    p { class: "muted", style: "margin-top: 8px",
                        {tr("A desktop application template: window, theme, appearance settings and base components.")}
                    }
                }
            }
            SettingCard {
                icon: IconName::Code,
                title: tr("Rust and Dioxus"),
                description: tr_with("Dioxus {version} and its desktop renderer: the interface is HTML and CSS in the system's web view, written in rsx!.", &[("version", &DIOXUS_VERSION)]),
            }
            SettingCard {
                icon: IconName::FileText,
                title: tr("Licences"),
                description: tr("The template is under the MIT licence; Dioxus under MIT or Apache-2.0; the Lucide icons under ISC. THIRD_PARTY_NOTICES.md gives the details."),
            }
        }
    }
}
