//! Something is going on, for how long nobody knows: a turning ring and its label. The label is shown beside it, or
//! only given to assistive technology (`role="status"`). The caller removes it when the task ends; where the system
//! asks for less motion, it turns slower.

use dioxus::prelude::*;

#[component]
pub fn Spinner(
    #[props(into)] label: String,
    /// The label shown beside the ring, not only read aloud.
    #[props(default)]
    show_label: bool,
    #[props(default = 18)] size: u32,
) -> Element {
    rsx! {
        span { class: "spinner", role: "status",
            span { class: "spinner__ring", style: "width: {size}px; height: {size}px;", aria_hidden: "true" }
            span { class: if show_label { "spinner__label" } else { "visually-hidden" }, "{label}" }
        }
    }
}
