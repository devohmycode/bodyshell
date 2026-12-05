//! Buttons: a labelled button in four kinds, and a button that shows only an icon (its label is read aloud and shown
//! as a tooltip). Both are `<button>` elements: Tab reaches them, Enter and Space press them.

use dioxus::prelude::*;

use super::{Icon, IconName};

/// What a button does, by its look.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum ButtonKind {
    /// An ordinary action.
    #[default]
    Standard,
    /// The main action of a page or a dialog.
    Accent,
    /// A quiet action, without a frame.
    Subtle,
    /// An action that cannot be undone.
    Danger,
}

impl ButtonKind {
    fn class(self) -> &'static str {
        match self {
            ButtonKind::Standard => "btn btn--standard",
            ButtonKind::Accent => "btn btn--accent",
            ButtonKind::Subtle => "btn btn--subtle",
            ButtonKind::Danger => "btn btn--danger",
        }
    }
}

#[component]
pub fn Button(
    #[props(into)] label: String,
    #[props(default)] kind: ButtonKind,
    icon: Option<IconName>,
    #[props(default)] disabled: bool,
    onclick: EventHandler<MouseEvent>,
) -> Element {
    rsx! {
        button {
            r#type: "button",
            class: kind.class(),
            disabled,
            onclick: move |e| onclick.call(e),
            if let Some(icon) = icon {
                Icon { name: icon, size: 16 }
            }
            span { "{label}" }
        }
    }
}

#[component]
pub fn IconButton(icon: IconName, #[props(into)] label: String, #[props(into, default)] class: String, onclick: EventHandler<MouseEvent>) -> Element {
    rsx! {
        button {
            r#type: "button",
            class: if class.is_empty() { "icon-button" } else { "{class}" },
            aria_label: "{label}",
            title: "{label}",
            onclick: move |e| onclick.call(e),
            Icon { name: icon, size: 16 }
        }
    }
}
