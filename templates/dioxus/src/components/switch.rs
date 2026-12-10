//! A switch: a native checkbox, hidden, with its look drawn beside it as a track and its thumb. It carries the
//! `switch` role, so it is read as on or off; Tab reaches it, Space turns it, and a click on its label too.

use dioxus::prelude::*;

#[component]
pub fn Switch(#[props(into)] label: String, checked: bool, #[props(default)] disabled: bool, onchange: EventHandler<bool>) -> Element {
    rsx! {
        label { class: if disabled { "switch switch--disabled" } else { "switch" },
            input {
                class: "switch__input",
                r#type: "checkbox",
                role: "switch",
                checked,
                disabled,
                onchange: move |e| onchange.call(e.checked()),
            }
            span { class: "switch__track", span { class: "switch__thumb" } }
            span { class: "switch__label", "{label}" }
        }
    }
}
