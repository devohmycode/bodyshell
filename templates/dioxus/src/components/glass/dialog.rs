//! A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. The pane
//! rises a little past its size, then settles, while the stage dims behind it and the button fades out. Escape and a
//! press outside ask to close it; focus stays in the pane while it is open, and goes back to the button after. A
//! button marked `data-glass-close` lets in the soft light of a choice where it is pressed. The pane and the dim
//! cover the stage: put the dialog straight in its GlassStage. Values from the liquid-glass kit (glass-dialog.tsx,
//! the Card's glass).

use dioxus::prelude::*;

use super::super::use_id;
use super::{Options, use_part};

#[component]
pub fn GlassDialog(
    open: bool,
    /// Asked to open (the button) or to close (Escape, a press outside).
    onchange: EventHandler<bool>,
    /// What the glass button that opens it shows (a GlassSwap comes back letter by letter).
    trigger: Element,
    /// The button's accessible name, when what it shows is not text.
    #[props(into)]
    trigger_label: Option<String>,
    #[props(into)] title: String,
    #[props(into)] description: Option<String>,
    #[props(into, default)] class: String,
    /// The pane's content: mark the buttons that close it `data-glass-close`.
    children: Element,
) -> Element {
    let id = use_id("glass-dialog");
    let mounted = use_part("dialog", &id, Options::new().flag("open", open).build());
    rsx! {
        div { id: "{id}", class: "glass-dialog-root", onmounted: mounted,
            span { class: "glass-dialog-wrap", "data-glass-wrap": "", "data-glass-skip": "",
                button {
                    r#type: "button",
                    class: "glass-trigger",
                    "data-slot": "glass-dialog-trigger",
                    aria_haspopup: "dialog",
                    aria_expanded: "{open}",
                    aria_label: trigger_label,
                    onclick: move |_| onchange.call(true),
                    {trigger}
                }
            }
            div { class: "glass-dialog-dim", "data-glass-dim": "", "data-glass-skip": "", "aria-hidden": "true", hidden: true }
            div {
                class: "glass-dialog {class}",
                "data-slot": "glass-dialog",
                "data-glass-skip": "",
                role: "dialog",
                aria_modal: "true",
                aria_labelledby: "{id}-title",
                aria_describedby: if description.is_some() { "{id}-description" },
                hidden: true,
                h2 { id: "{id}-title", class: "glass-dialog__title", "{title}" }
                if let Some(description) = &description {
                    p { id: "{id}-description", class: "glass-dialog__description", "{description}" }
                }
                {children}
            }
            // (Escape or a press outside: the glass says "false" here)
            input { id: "{id}-value", r#type: "hidden", oninput: move |e| onchange.call(e.value() == "true") }
        }
    }
}
