//! A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it
//! and the droplet melts back. When the web view finds the value invalid (a form's submit), the field shakes and the
//! message rises under it, then floats away. Values from the liquid-glass kit (glass-input.tsx, DROPLET_GAP and the
//! droplet springs of engine.ts).

use dioxus::prelude::*;

use super::super::{Icon, IconName, use_id};
use super::{Options, use_part};

#[component]
pub fn GlassInput(
    /// The field's name, shown above it.
    #[props(into)]
    label: Option<String>,
    /// An icon at the start of the field.
    icon: Option<IconName>,
    /// The clear button's accessible name.
    #[props(into)]
    clear_label: String,
    value: String,
    /// The input's type: text (default), email, url, tel…
    #[props(into, default = "text".to_string())]
    kind: String,
    /// Its name in a form.
    #[props(into, default)]
    name: String,
    #[props(default)] required: bool,
    #[props(into, default)] autocomplete: String,
    #[props(into, default)] placeholder: String,
    /// The message shown when the web view finds the value invalid (on a form's submit): the field shakes and it rises
    /// under the field.
    #[props(into)]
    invalid_message: Option<String>,
    /// The message for a required field left empty (`invalid_message` when not given).
    #[props(into)]
    missing_message: Option<String>,
    #[props(into, default)] class: String,
    /// Each change of the text (the clear button sends an empty one).
    oninput: EventHandler<String>,
) -> Element {
    let id = use_id("glass-input");
    let mut options = Options::new().text("value", &value);
    if let Some(text) = &invalid_message {
        options = options.text("invalid", text);
    }
    if let Some(text) = &missing_message {
        options = options.text("missing", text);
    }
    let mounted = use_part("input", &id, options.build());
    rsx! {
        div { id: "{id}", class: "glass-input {class}", "data-slot": "glass-input", "data-glass-skip": "", onmounted: mounted,
            if let Some(label) = label {
                label { r#for: "{id}-field", class: "glass-input__label", "{label}" }
            }
            div { class: "glass-input__field", "data-glass-field": "",
                if let Some(icon) = icon {
                    Icon { name: icon, size: 16 }
                }
                input {
                    id: "{id}-field",
                    class: "glass-input__input",
                    r#type: "{kind}",
                    name: "{name}",
                    value: "{value}",
                    placeholder: "{placeholder}",
                    autocomplete: "{autocomplete}",
                    required,
                    aria_describedby: "{id}-message",
                    oninput: move |e| oninput.call(e.value()),
                }
                span { class: "glass-input__room", "aria-hidden": "true" }
                // (the glass shows it, and lets the keys reach it, while there is text)
                button {
                    r#type: "button",
                    class: "glass-input__clear",
                    "data-glass-clear": "",
                    aria_label: "{clear_label}",
                    "aria-hidden": "true",
                    tabindex: "-1",
                    Icon { name: IconName::Close, size: 16 }
                }
            }
            div { class: "glass-input__pills", "data-glass-pills": "", "aria-hidden": "true" }
            span { id: "{id}-message", class: "visually-hidden", "data-glass-message": "" }
        }
    }
}
