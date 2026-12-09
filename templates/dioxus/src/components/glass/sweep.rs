//! A glass button that turns its GlassStage behind a wave of colour. While its action runs the stage leans in towards
//! the button (1.5 s at least); when it is done the stage is struck further in, `onturn` changes what the stage shows,
//! and a ring of colour opens from under the button with the new page behind it, bending and blurring the picture as
//! it passes and leaving its colour on the edges. Its handle ([`use_glass_sweep`]) turns the stage from a side too.
//! Under reduced motion, or without WebGL2, the page simply changes. Values from the liquid-glass kit
//! (glass-sweep.ts) and, for the wave, Distortion Waves by Jakub Antalik (MIT; see `js/sweep.js`).

use std::time::Duration;

use dioxus::prelude::*;

use super::super::use_id;
use super::{GlassDone, GlassPhase, Options, js_string, use_part};

/// Where a turn starts: under the button, or from a side of the stage.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum GlassSweepFrom {
    #[default]
    Center,
    Top,
    Bottom,
    Left,
    Right,
}

impl GlassSweepFrom {
    const ALL: [GlassSweepFrom; 5] =
        [GlassSweepFrom::Center, GlassSweepFrom::Top, GlassSweepFrom::Bottom, GlassSweepFrom::Left, GlassSweepFrom::Right];

    fn key(self) -> &'static str {
        match self {
            GlassSweepFrom::Center => "center",
            GlassSweepFrom::Top => "top",
            GlassSweepFrom::Bottom => "bottom",
            GlassSweepFrom::Left => "left",
            GlassSweepFrom::Right => "right",
        }
    }

    fn from_key(key: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|from| from.key() == key)
    }
}

/// A [`GlassSweep`]'s handle: [`GlassSweepHandle::turn`] turns its stage from a side. Make it with
/// [`use_glass_sweep`] and give it to the sweep.
#[derive(Clone, Copy, PartialEq)]
pub struct GlassSweepHandle {
    asked: Signal<(u64, GlassSweepFrom, u64)>,
}

/// A handle for a [`GlassSweep`], kept by the component that calls it.
pub fn use_glass_sweep() -> GlassSweepHandle {
    GlassSweepHandle { asked: use_signal(|| (0, GlassSweepFrom::Center, 0)) }
}

impl GlassSweepHandle {
    /// Turns the stage: it leans in towards `from` while `work` passes (1.5 s at least), then the sweep's `onturn`
    /// gets `from` and changes the page, and the wave uncovers it.
    pub fn turn(mut self, from: GlassSweepFrom, work: Duration) {
        let n = self.asked.peek().0 + 1;
        self.asked.set((n, from, work.as_millis() as u64));
    }
}

#[component]
pub fn GlassSweep(
    /// The handle that turns the stage from a side, if any.
    handle: Option<GlassSweepHandle>,
    /// The wave's colours (any CSS colours, theme tokens included): deep, vivid, light, pale; the kit's own palette
    /// when not given.
    colors: Option<[String; 4]>,
    /// Shown, but its action cannot start.
    #[props(default)]
    disabled: bool,
    #[props(into, default)] class: String,
    /// The work the button starts: the stage leans in until it calls [`GlassDone::succeed`] (then the page turns), or
    /// [`GlassDone::fail`] (the stage lets go).
    onaction: EventHandler<GlassDone>,
    /// Changes what the stage shows, once the work is done: the wave uncovers it. It gets where the turn started
    /// (the centre for the button's own).
    onturn: EventHandler<GlassSweepFrom>,
    /// The wave of the button's own turn has crossed.
    onsettled: Option<EventHandler<()>>,
    children: Element,
) -> Element {
    let id = use_id("glass-sweep");
    let mut phase = use_signal(GlassPhase::default);
    let mut turns = use_signal(|| 0u64);
    let mut options = Options::new().text("phase", phase().key());
    if let Some(colors) = &colors {
        let list: Vec<String> = colors.iter().map(|color| js_string(color)).collect();
        options = options.object("colors", format!("[{}]", list.join(",")));
    }
    if let Some(handle) = handle {
        let (n, from, work) = (handle.asked)();
        let turn = Options::new().num("n", n as f64).text("from", from.key()).num("work", work as f64).build();
        options = options.object("turn", turn);
    }
    let mounted = use_part("sweep", &id, options.build());
    let blocked = disabled || phase() != GlassPhase::Idle;
    rsx! {
        span { class: "glass-sweep-wrap", "data-glass-wrap": "", "data-glass-skip": "",
            button {
                id: "{id}",
                r#type: "button",
                class: "glass-sweep {class}",
                "data-slot": "glass-sweep",
                "data-turn": "{turns}",
                aria_disabled: "{blocked}",
                onmounted: mounted,
                {children}
            }
            // (the glass says here: start, turn:<from>, end:<from>)
            input {
                id: "{id}-value",
                r#type: "hidden",
                oninput: move |e| {
                    let said = e.value();
                    if said == "start" {
                        if *phase.peek() == GlassPhase::Idle {
                            phase.set(GlassPhase::Pending);
                            onaction.call(GlassDone(phase));
                        }
                    } else if let Some(from) = said.strip_prefix("turn:") {
                        onturn.call(GlassSweepFrom::from_key(from).unwrap_or_default());
                        // (the glass takes the new page's picture once this reaches the button, in the same render)
                        turns += 1;
                    } else if let Some(from) = said.strip_prefix("end:") {
                        phase.set(GlassPhase::Idle);
                        if from == "center"
                            && let Some(onsettled) = onsettled
                        {
                            onsettled.call(());
                        }
                    }
                },
            }
        }
    }
}
