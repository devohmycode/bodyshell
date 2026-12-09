//! A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then
//! frosts back over where it lands. Tap it, drag it or flick it; Space and Enter toggle it. Sizes and optics are the
//! liquid-glass kit's (controls/glass: physics.ts, Switch.tsx).

use dioxus::prelude::*;

use super::super::use_id;
use super::{Options, use_part};

#[component]
pub fn GlassSwitch(
    /// The setting's name, shown beside the switch.
    #[props(into)]
    label: Option<String>,
    /// A line under the label.
    #[props(into)]
    description: Option<String>,
    checked: bool,
    /// The track's colour when on: a theme colour by default (`hsl(var(--accent))`).
    #[props(into)]
    color: Option<String>,
    #[props(default)] disabled: bool,
    #[props(into, default)] class: String,
    onchange: EventHandler<bool>,
) -> Element {
    let id = use_id("glass-switch");
    let color = color.unwrap_or_else(|| "hsl(var(--accent))".into());
    let options = Options::new().flag("checked", checked).text("color", &color).build();
    let mounted = use_part("switch", &id, options);
    rsx! {
        div { class: "glass-toggle {class}", "data-glass-skip": "",
            button {
                id: "{id}",
                r#type: "button",
                role: "switch",
                aria_checked: "{checked}",
                class: "glass-switch",
                "data-slot": "glass-switch",
                style: "--glass-color: {color}",
                disabled,
                onmounted: mounted,
            }
            // (a tap, a drag or a flick is decided by the glass, which says "true" or "false" here)
            input { id: "{id}-value", r#type: "hidden", oninput: move |e| onchange.call(e.value() == "true") }
            if let Some(label) = label {
                label { r#for: "{id}", class: "glass-toggle__label",
                    "{label}"
                    if let Some(description) = description {
                        small { class: "glass-toggle__description", "{description}" }
                    }
                }
            }
        }
    }
}
