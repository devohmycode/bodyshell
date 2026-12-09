//! A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check
//! draws itself in from its short arm to its tip. Space toggles it, square or round. Sizes and optics are the
//! liquid-glass kit's (controls/glass: physics.ts, Checkbox.tsx).

use dioxus::prelude::*;

use super::super::use_id;
use super::{Options, use_part};

#[component]
pub fn GlassCheckbox(
    /// What it is for, shown beside it.
    #[props(into)]
    label: Option<String>,
    checked: bool,
    /// The box's colour when checked: a theme colour by default (`hsl(var(--accent))`).
    #[props(into)]
    color: Option<String>,
    /// A round box instead of a square one.
    #[props(default)]
    circle: bool,
    #[props(default)] disabled: bool,
    #[props(into, default)] class: String,
    onchange: EventHandler<bool>,
) -> Element {
    let id = use_id("glass-checkbox");
    let color = color.unwrap_or_else(|| "hsl(var(--accent))".into());
    let options = Options::new().flag("checked", checked).flag("circle", circle).text("color", &color).build();
    let mounted = use_part("checkbox", &id, options);
    rsx! {
        div { class: "glass-toggle {class}", "data-glass-skip": "",
            button {
                id: "{id}",
                r#type: "button",
                role: "checkbox",
                aria_checked: "{checked}",
                class: if circle { "glass-checkbox glass-checkbox--circle" } else { "glass-checkbox" },
                "data-slot": "glass-checkbox",
                style: "--glass-color: {color}",
                disabled,
                onmounted: mounted,
            }
            // (the glass decides each toggle and says "true" or "false" here)
            input { id: "{id}-value", r#type: "hidden", oninput: move |e| onchange.call(e.value() == "true") }
            if let Some(label) = label {
                label { r#for: "{id}", class: "glass-toggle__label", "{label}" }
            }
        }
    }
}
