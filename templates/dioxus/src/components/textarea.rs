//! A text on several lines, with its label and a note under it (a hint, or what is wrong in red), as the text field.
//! It grows with its text from `rows` lines up to `max_rows`, then scrolls. A click on the label focuses it.

use dioxus::prelude::*;

use super::use_id;

#[component]
pub fn TextArea(
    #[props(into)] label: String,
    value: String,
    #[props(into, default)] placeholder: String,
    /// A note under the field: a hint, or, when `invalid`, what is wrong.
    #[props(into, default)]
    hint: String,
    #[props(default)] invalid: bool,
    #[props(default)] disabled: bool,
    /// The lines shown when it is empty.
    #[props(default = 3)]
    rows: usize,
    /// The lines it grows to before it scrolls.
    #[props(default = 8)]
    max_rows: usize,
    /// Each change of the text.
    oninput: EventHandler<String>,
) -> Element {
    let id = use_id("textarea");
    let max_rows = max_rows.max(rows);
    // (the web views that size a field to its text do it in CSS; the others count its lines)
    let lines = value.lines().count().max(1) + usize::from(value.ends_with('\n'));
    let shown = lines.clamp(rows, max_rows);
    rsx! {
        div { class: if invalid { "field field--invalid" } else { "field" },
            label { class: "field__label", r#for: "{id}", "{label}" }
            textarea {
                id: "{id}",
                class: "field__box textarea",
                style: "--rows: {rows}; --max-rows: {max_rows};",
                rows: "{shown}",
                value: "{value}",
                placeholder: "{placeholder}",
                disabled,
                aria_invalid: invalid,
                aria_describedby: if hint.is_empty() { None } else { Some(format!("{id}-hint")) },
                oninput: move |e| oninput.call(e.value()),
            }
            if !hint.is_empty() {
                span { id: "{id}-hint", class: "field__hint", "{hint}" }
            }
        }
    }
}
