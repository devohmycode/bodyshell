//! A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held pointer a
//! little and swings back. It flashes where it was pressed and keeps a soft light there while held. Two glass buttons
//! pulled together melt into one body, and a little of their light crosses over. A press let go outside the glass,
//! or after carrying it, clicks nothing.

use dioxus::prelude::*;

use super::super::use_id;
use super::{Options, use_part};

#[component]
pub fn GlassButton(
    #[props(into, default)] class: String,
    /// Whether the glass follows a held pointer a little and swings back when let go (on by default).
    #[props(default = true)]
    pull: bool,
    /// How much of the stage's tint covers the glass, 0 to 1 (the stage's lens setting by default; 0.6 reads well
    /// over any backdrop).
    cover: Option<f64>,
    #[props(default)] disabled: bool,
    /// Submits its form (a plain button by default).
    #[props(default)]
    submit: bool,
    /// The button's name for assistive technology, when its content is an icon.
    #[props(into)]
    label: Option<String>,
    /// Its click (a submit button may leave it to its form).
    onclick: Option<EventHandler<MouseEvent>>,
    children: Element,
) -> Element {
    let id = use_id("glass-button");
    let mut options = Options::new().flag("pull", pull);
    if let Some(cover) = cover {
        options = options.num("cover", cover);
    }
    let mounted = use_part("button", &id, options.build());
    rsx! {
        button {
            id: "{id}",
            r#type: if submit { "submit" } else { "button" },
            class: "glass-button {class}",
            "data-slot": "glass-button",
            "data-glass-skip": "",
            disabled,
            aria_label: label,
            onmounted: mounted,
            onclick: move |e| {
                if let Some(onclick) = onclick {
                    onclick.call(e);
                }
            },
            {children}
        }
    }
}
