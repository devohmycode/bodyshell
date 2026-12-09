//! A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as
//! one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. Nothing plays for what is
//! there from the start; under reduced motion the new label fades in.

use std::cell::RefCell;
use std::rc::Rc;

use dioxus::prelude::*;

use super::super::use_id;
use super::{SwapTempo, js_string, use_glass_settings};

#[component]
pub fn GlassSwap(
    /// The label as text: it comes in letter by letter (or as one piece with `whole`).
    #[props(into)]
    text: Option<String>,
    /// What tells one label from the next when it is not text (an icon's name).
    #[props(into)]
    swap_key: Option<String>,
    /// The tempo of the change: the GlassConfig's around, else default; quick plays it in 250 ms.
    tempo: Option<SwapTempo>,
    /// Text rises in as one piece too, as an icon does.
    #[props(default)]
    whole: bool,
    #[props(into, default)] class: String,
    /// The label when it is not text (an icon).
    children: Element,
) -> Element {
    let base = use_id("glass-swap");
    let tempo = tempo.or(use_glass_settings().tempo).unwrap_or_default().key();
    let key = swap_key.or_else(|| text.clone()).unwrap_or_default();
    // Each key makes an element of its own, which plays its entrance once it is on the page.
    let shown = use_hook(|| Rc::new(RefCell::new((key.clone(), 0u64))));
    let version = {
        let mut shown = shown.borrow_mut();
        if shown.0 != key {
            *shown = (key.clone(), shown.1 + 1);
        }
        shown.1
    };
    let id = format!("{base}-{version}");
    let play = version > 0;
    let letters: Option<Vec<char>> = if whole { None } else { text.as_ref().map(|t| t.chars().collect()) };
    rsx! {
        for current in [id] {
            span {
                key: "{current}",
                id: "{current}",
                class: "glass-swap {class}",
                "data-slot": "glass-swap",
                onmounted: {
                    let current = current.clone();
                    move |_| {
                        document::eval(&format!("window.Glass && Glass.swap({}, \"{tempo}\", {play});", js_string(&current)));
                    }
                },
                if let Some(letters) = &letters {
                    span { "aria-hidden": "true",
                        for (index , letter) in letters.iter().enumerate() {
                            span { key: "{index}", class: "glass-swap__letter", "data-glass-letter": "", "{letter}" }
                        }
                    }
                    span { class: "visually-hidden", {text.clone().unwrap_or_default()} }
                } else if let Some(text) = &text {
                    "{text}"
                } else {
                    {children.clone()}
                }
            }
        }
    }
}
