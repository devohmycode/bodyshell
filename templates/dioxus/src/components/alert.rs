//! A message inside the page, where it is about: a banner with its icon, a title, a text and an optional action (given
//! as `children`). It stays until the page drops it, unlike a notification. An error or a warning is announced at once
//! (`role="alert"`), information and success politely (`role="status"`).

use dioxus::prelude::*;

use super::{Icon, IconName};

/// What an alert tells, by its icon and colour.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum AlertKind {
    #[default]
    Info,
    Success,
    Warning,
    Error,
}

impl AlertKind {
    fn class(self) -> &'static str {
        match self {
            AlertKind::Info => "alert alert--info",
            AlertKind::Success => "alert alert--success",
            AlertKind::Warning => "alert alert--warning",
            AlertKind::Error => "alert alert--error",
        }
    }

    fn icon(self) -> IconName {
        match self {
            AlertKind::Info => IconName::Info,
            AlertKind::Success => IconName::CircleCheck,
            AlertKind::Warning => IconName::TriangleAlert,
            AlertKind::Error => IconName::CircleX,
        }
    }

    fn role(self) -> &'static str {
        match self {
            AlertKind::Info | AlertKind::Success => "status",
            AlertKind::Warning | AlertKind::Error => "alert",
        }
    }
}

#[component]
pub fn Alert(#[props(default)] kind: AlertKind, #[props(into)] title: String, #[props(into, default)] text: String, children: Element) -> Element {
    rsx! {
        div { class: kind.class(), role: kind.role(),
            span { class: "alert__icon", Icon { name: kind.icon(), size: 20 } }
            div { class: "alert__body",
                p { class: "alert__title", "{title}" }
                if !text.is_empty() {
                    p { class: "alert__text", "{text}" }
                }
            }
            div { class: "alert__action", {children} }
        }
    }
}
