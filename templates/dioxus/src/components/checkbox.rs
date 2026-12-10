//! A checkbox: a native checkbox, hidden, with its look drawn beside it. Tab reaches it, Space turns it, and a click
//! on its label too. It can also be mixed (a box that stands for others, some ticked): it is read as such, and a click
//! ticks it.

use dioxus::prelude::*;

use super::{Icon, IconName, use_id};

#[component]
pub fn Checkbox(
    #[props(into)] label: String,
    checked: bool,
    /// Neither on nor off: some of the boxes it stands for are ticked.
    #[props(default)]
    mixed: bool,
    #[props(default)] disabled: bool,
    onchange: EventHandler<bool>,
) -> Element {
    let id = use_id("checkbox");
    // (mixed is a property of the box, not an attribute: it is set on the element itself)
    let box_id = id.clone();
    use_effect(use_reactive!(|mixed| {
        document::eval(&format!("const box = document.getElementById('{box_id}'); if (box) box.indeterminate = {mixed};"));
    }));
    rsx! {
        label { class: if disabled { "checkbox checkbox--disabled" } else { "checkbox" },
            input {
                id: "{id}",
                class: "checkbox__input",
                r#type: "checkbox",
                checked,
                disabled,
                onchange: move |e| onchange.call(e.checked()),
            }
            span { class: "checkbox__box",
                Icon { name: if mixed { IconName::Minus } else { IconName::Check }, size: 14 }
            }
            span { class: "checkbox__label", "{label}" }
        }
    }
}
