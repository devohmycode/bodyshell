//! A stage for liquid glass: its children are what the glass lies over, and the glass components inside it draw on
//! one canvas over a picture of them in WebGL2. The glass bends, magnifies and frosts it.
//!
//! The picture is the stage's own markup and the app's style sheets painted as an image (an SVG foreignObject), taken
//! again when the stage changes size, when what lies under the glass changes and when the theme changes. Images and
//! anything loaded from another address are not in it. The glass components mark their own elements
//! `data-glass-skip`: they keep their place in the picture but show nothing there. Without WebGL2, or when the web
//! view refuses the picture as a texture, the stage sets `data-glass="css"` and the components fall back on CSS
//! (`data-glass` is `wait` until the first picture is ready, then `ready`).
//!
//! GlassConfig sets what the stages and labels inside it do unless they say otherwise: the look of the lens, whether
//! held glass follows the pointer, and the tempo of label changes.

use dioxus::prelude::*;

use super::super::use_id;
use super::{GlassSettings, LensPreset, LensSettings, Options, SwapTempo, use_glass_settings, use_part};

#[component]
pub fn GlassConfig(
    /// The look of the stages' lens: clear (default), frosted or thick.
    preset: Option<LensPreset>,
    /// Settings that replace the preset's, for the stages that do not choose a preset of their own.
    lens: Option<LensSettings>,
    /// Whether a held glass follows the pointer a little and swings back when let go (on by default).
    pull: Option<bool>,
    /// The tempo of label changes ([`super::GlassSwap`]).
    tempo: Option<SwapTempo>,
    children: Element,
) -> Element {
    let settings = GlassSettings { preset, lens, pull, tempo };
    let mut shared = use_context_provider(|| Signal::new(settings));
    // the glass inside follows the settings' changes
    use_effect(use_reactive!(|settings| {
        if *shared.peek() != settings {
            shared.set(settings);
        }
    }));
    rsx! {
        {children}
    }
}

#[component]
pub fn GlassStage(
    #[props(into, default)] class: String,
    /// The look of glass the components do not set themselves: clear (default), frosted or thick.
    preset: Option<LensPreset>,
    /// Settings that replace the preset's.
    lens: Option<LensSettings>,
    /// Whether a held glass follows the pointer a little and swings back when let go (on by default).
    pull: Option<bool>,
    children: Element,
) -> Element {
    let id = use_id("glass-stage");
    let config = use_glass_settings();
    let base = preset.or(config.preset).unwrap_or_default();
    // A stage that chooses its own preset leaves the GlassConfig's lens aside.
    let lens = lens.or(if preset.is_none() { config.lens } else { None }).unwrap_or(base.settings());
    let options = Options::new()
        .text("preset", base.key())
        .object("lens", lens.object())
        .flag("pull", pull.or(config.pull).unwrap_or(true))
        .build();
    let mounted = use_part("stage", &id, options);
    rsx! {
        div { id: "{id}", class: "glass-stage {class}", "data-slot": "glass-stage", onmounted: mounted,
            {children}
            canvas { class: "glass-stage__canvas", "aria-hidden": "true", "data-glass-skip": "" }
        }
    }
}
