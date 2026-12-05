//! A text field with its label and a note under it (a hint, or what is wrong in red).

use dioxus::prelude::*;

#[component]
pub fn TextField(
    #[props(into)] label: String,
    value: String,
    #[props(into, default)] placeholder: String,
    /// A note under the field: a hint, or, when `invalid`, what is wrong.
    #[props(into, default)]
    hint: String,
    #[props(default)] invalid: bool,
    #[props(default)] disabled: bool,
    /// Each change of the text.
    oninput: EventHandler<String>,
    /// Enter pressed in the field, with its text.
    onenter: Option<EventHandler<String>>,
) -> Element {
    let text = value.clone();
    rsx! {
        label { class: if invalid { "field field--invalid" } else { "field" },
            span { class: "field__label", "{label}" }
            span { class: "field__box",
                input {
                    class: "field__input",
                    r#type: "text",
                    value: "{value}",
                    placeholder: "{placeholder}",
                    disabled,
                    spellcheck: "false",
                    aria_invalid: invalid,
                    oninput: move |e| oninput.call(e.value()),
                    onkeydown: move |e| {
                        if e.key() == Key::Enter
                            && let Some(onenter) = onenter
                        {
                            onenter.call(text.clone());
                        }
                    },
                }
            }
            if !hint.is_empty() {
                span { class: "field__hint", "{hint}" }
            }
        }
    }
}
