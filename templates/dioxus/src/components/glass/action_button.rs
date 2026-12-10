//! A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the
//! action runs, and splits off again once it is done. Its label changes letter by letter (idle, pending, done) and a
//! screen reader hears each state. Values from the liquid-glass kit.

use std::time::Duration;

use dioxus::core::Task;
use dioxus::prelude::*;

use super::super::use_id;
use super::{GlassDone, GlassPhase, GlassSwap, Options, SwapTempo, use_part};

/// How long the button says it is done before it is idle again.
const DONE_FOR: Duration = Duration::from_millis(2400);

#[component]
pub fn GlassActionButton(
    /// What the button says while idle.
    #[props(into)]
    idle: String,
    /// What it says while the action runs.
    #[props(into)]
    pending: String,
    /// What it says once the action is done.
    #[props(into)]
    success: String,
    #[props(into, default)] class: String,
    /// The action: the button stays pending until it calls [`GlassDone::succeed`] (it then says it is done) or
    /// [`GlassDone::fail`] (it goes back to idle).
    onaction: EventHandler<GlassDone>,
) -> Element {
    let id = use_id("glass-action");
    let mut state = use_signal(GlassPhase::default);
    let mut timer = use_signal(|| None::<Task>);
    // Done, it says so for a moment, then it is idle again.
    use_effect(move || {
        let now = state();
        if let Some(task) = timer.write().take() {
            task.cancel();
        }
        if now == GlassPhase::Success {
            timer.set(Some(spawn(async move {
                tokio::time::sleep(DONE_FOR).await;
                state.set(GlassPhase::Idle);
            })));
        }
    });
    let now = state();
    let text = match now {
        GlassPhase::Idle => idle,
        GlassPhase::Pending => pending,
        GlassPhase::Success => success.clone(),
    };
    // (the text is there so that the label's box follows a new word in another language too)
    let mounted = use_part("action", &id, Options::new().text("state", now.key()).text("text", &text).build());
    let run = move |_| {
        if *state.peek() != GlassPhase::Idle {
            return;
        }
        state.set(GlassPhase::Pending);
        onaction.call(GlassDone(state));
    };
    rsx! {
        span { class: "glass-action", "data-glass-skip": "",
            button {
                id: "{id}",
                r#type: "button",
                class: "glass-action__button {class}",
                "data-slot": "glass-action-button",
                "data-state": now.key(),
                "data-done": "{success}",
                aria_busy: "{now == GlassPhase::Pending}",
                aria_disabled: "{now != GlassPhase::Idle}",
                onmounted: mounted,
                onclick: run,
                span { class: "glass-action__label", "data-glass-label": "", "aria-hidden": "true",
                    span { class: "glass-action__word", "data-glass-word": "",
                        GlassSwap { text: text.clone(), tempo: SwapTempo::Quick }
                    }
                }
                span { class: "glass-action__room", "aria-hidden": "true" }
                span { class: "glass-action__drop", "data-glass-drop": "", "aria-hidden": "true",
                    GlassSwap { swap_key: now.key(), tempo: SwapTempo::Quick,
                        DropIcon { state: now }
                    }
                }
                span { class: "visually-hidden", "{text}" }
            }
            span { role: "status", class: "visually-hidden",
                if now != GlassPhase::Idle {
                    "{text}"
                }
            }
        }
    }
}

/// The droplet's icon in each state: an arrow, a turning arc, a check that draws itself.
#[component]
fn DropIcon(state: GlassPhase) -> Element {
    rsx! {
        svg {
            view_box: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            stroke_linecap: "round",
            stroke_linejoin: "round",
            stroke_width: if state == GlassPhase::Idle { "2" } else { "2.5" },
            "aria-hidden": "true",
            "data-glass-spin": if state == GlassPhase::Pending { Some("") } else { None },
            match state {
                GlassPhase::Idle => rsx! {
                    path { d: "M4 12h14" }
                    path { d: "m11 5 7 7-7 7" }
                },
                GlassPhase::Pending => rsx! {
                    path { d: "M21 12a9 9 0 1 1-6.22-8.56" }
                },
                GlassPhase::Success => rsx! {
                    path { d: "M4.5 12.75l6 6 9-13.5", "data-glass-draw": "" }
                },
            }
        }
    }
}
