//! A small label or count beside what it is about, in five looks.

use dioxus::prelude::*;

/// What a badge tells, by its colour.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum BadgeKind {
    #[default]
    Neutral,
    Accent,
    Success,
    Warning,
    Danger,
}

impl BadgeKind {
    fn class(self) -> &'static str {
        match self {
            BadgeKind::Neutral => "badge badge--neutral",
            BadgeKind::Accent => "badge badge--accent",
            BadgeKind::Success => "badge badge--success",
            BadgeKind::Warning => "badge badge--warning",
            BadgeKind::Danger => "badge badge--danger",
        }
    }
}

#[component]
pub fn Badge(#[props(into)] label: String, #[props(default)] kind: BadgeKind) -> Element {
    rsx! {
        span { class: kind.class(), "{label}" }
    }
}
