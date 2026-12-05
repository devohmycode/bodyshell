//! A line between groups: across, or upright between items of a row.

use dioxus::prelude::*;

#[component]
pub fn Separator(#[props(default)] vertical: bool) -> Element {
    rsx! {
        div {
            class: if vertical { "separator separator--vertical" } else { "separator" },
            role: "separator",
            aria_orientation: if vertical { "vertical" } else { "horizontal" },
        }
    }
}
