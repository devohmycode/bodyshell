//! How far a task has gone: a bar filled to its value, with the value beside its label; with no value (the total is
//! unknown) a stripe runs along it instead. It carries the `progressbar` role, with its value for assistive technology.

use dioxus::prelude::*;

use super::use_id;
use crate::i18n::tr_with;

/// `value` goes from 0 to 100; `None` while the total is unknown.
#[component]
pub fn ProgressBar(#[props(into)] label: String, value: Option<u32>) -> Element {
    let id = use_id("progress");
    let value = value.map(|v| v.min(100));
    let text = value.map(|v| tr_with("{value}%", &[("value", &v)]));
    rsx! {
        div { class: "progress",
            div { class: "progress__head",
                span { id: "{id}-label", class: "progress__label", "{label}" }
                if let Some(text) = &text {
                    span { class: "progress__value", "{text}" }
                }
            }
            div {
                class: "progress__track",
                role: "progressbar",
                aria_labelledby: "{id}-label",
                aria_valuemin: "0",
                aria_valuemax: "100",
                aria_valuenow: value.map(|v| v.to_string()),
                aria_valuetext: text.clone(),
                aria_busy: value.is_none(),
                match value {
                    Some(v) => rsx! {
                        div { class: "progress__fill", style: "width: {v}%;" }
                    },
                    None => rsx! {
                        div { class: "progress__fill progress__fill--indeterminate" }
                    },
                }
            }
        }
    }
}
