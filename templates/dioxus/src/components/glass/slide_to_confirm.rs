//! Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the
//! thumb while it runs and the thumb takes the accent colour once it is done. A flick past half way confirms too; let
//! go early and it springs back. Values from the liquid-glass kit.

use dioxus::prelude::*;

use super::super::use_id;
use super::{GlassDone, GlassPhase, GlassSwap, Options, use_part};

/// The thumb's chevron (the glass turns it into a check once the action is done).
const CHEVRON: &str = "9.5 5.5 16 12 9.5 18.5";

#[component]
pub fn GlassSlideToConfirm(
    /// What the track says, and the slider's name: "Slide to send".
    #[props(into)]
    label: String,
    /// What it says while the action runs.
    #[props(into)]
    pending: String,
    /// What it says once the action is done.
    #[props(into)]
    success: String,
    #[props(into, default)] class: String,
    /// The action: the slide stays pending until it calls [`GlassDone::succeed`] (it then says it is done) or
    /// [`GlassDone::fail`] (it springs back).
    onconfirm: EventHandler<GlassDone>,
) -> Element {
    let id = use_id("glass-slide");
    let mut phase = use_signal(GlassPhase::default);
    let now = phase();
    let mounted = use_part("slide", &id, Options::new().text("label", &label).text("phase", now.key()).build());
    let said = match now {
        GlassPhase::Idle => String::new(),
        GlassPhase::Pending => pending.clone(),
        GlassPhase::Success => success.clone(),
    };
    rsx! {
        div {
            id: "{id}",
            class: "glass-slide {class}",
            "data-slot": "glass-slide-to-confirm",
            "data-glass-skip": "",
            onmounted: mounted,
            div {
                class: "glass-slide__track",
                "data-glass-track": "",
                role: "slider",
                tabindex: "0",
                aria_label: "{label}",
                aria_valuemin: "0",
                aria_valuemax: "100",
                aria_valuenow: "0",
                "data-pending": "{pending}",
                "data-success": "{success}",
                span { class: "glass-slide__label", "aria-hidden": "true", "{label}" }
            }
            div { class: "glass-slide__thumb", "data-glass-thumb": "", "aria-hidden": "true",
                svg {
                    view_box: "0 0 24 24",
                    fill: "none",
                    stroke: "currentColor",
                    stroke_width: "2.25",
                    stroke_linecap: "round",
                    stroke_linejoin: "round",
                    polyline { points: CHEVRON }
                    path {
                        class: "glass-slide__arc",
                        "data-glass-arc": "",
                        d: "M21 12a9 9 0 1 1-6.22-8.56",
                        stroke_width: "2.5",
                        opacity: "0",
                    }
                }
            }
            div { class: "glass-slide__status", "data-glass-status": "", "aria-hidden": "true",
                GlassSwap { text: said.clone(), swap_key: now.key(), whole: true }
            }
            span { role: "status", class: "visually-hidden", "{said}" }
            // (the slide runs itself and says here each phase it reaches: pending, success, idle)
            input {
                id: "{id}-value",
                r#type: "hidden",
                oninput: move |e| match e.value().as_str() {
                    "pending" if *phase.peek() == GlassPhase::Idle => {
                        phase.set(GlassPhase::Pending);
                        onconfirm.call(GlassDone(phase));
                    }
                    "idle" => phase.set(GlassPhase::Idle),
                    _ => {}
                },
            }
        }
    }
}
