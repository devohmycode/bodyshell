//! Liquid glass: components drawn in WebGL2 over a picture of what lies under them, ported from the Solid template
//! (itself after the liquid-glass kit, see `THIRD_PARTY_NOTICES.md`). A [`GlassStage`] holds what the glass lies
//! over; the glass components inside it draw on one canvas over a picture of the stage (an SVG foreignObject of its
//! markup and the app's style sheets). Without WebGL2, or when the picture cannot be used, the stage says so
//! (`data-glass="css"`) and every component falls back on CSS (`src/styles/glass.css`).
//!
//! The engine and the per-frame motion of each part are JavaScript (`js/`), read into the binary and put in the
//! page's head once, inside one script that defines the global `Glass` ([`HEAD`]). Each component renders its markup
//! in `rsx!`, mounts its part by the id of its element, passes its props again when they change and takes the part
//! off when it goes ([`use_part`]). The value lives in Rust; what the glass decides (a switch dragged across, a tab
//! chosen) comes back as an `input` event on the component's hidden input.

use std::fmt::Display;

use dioxus::prelude::*;

// @bodyshell:if component:glass-accordion
mod accordion;
pub use accordion::{GlassAccordion, GlassAccordionItem};
// @bodyshell:end
// @bodyshell:if component:glass-action-button
mod action_button;
pub use action_button::GlassActionButton;
// @bodyshell:end
// @bodyshell:if component:glass-badge
mod badge;
pub use badge::GlassBadge;
// @bodyshell:end
// @bodyshell:if component:glass-button
mod button;
pub use button::GlassButton;
// @bodyshell:end
// @bodyshell:if component:glass-button-group
mod button_group;
pub use button_group::{GlassButtonGroup, GlassButtonGroupBody, GlassButtonGroupItem, GlassMaterial};
// @bodyshell:end
// @bodyshell:if component:glass-card
mod card;
pub use card::GlassCard;
// @bodyshell:end
// @bodyshell:if component:glass-checkbox
mod checkbox;
pub use checkbox::GlassCheckbox;
// @bodyshell:end
// @bodyshell:if component:glass-dialog
mod dialog;
pub use dialog::GlassDialog;
// @bodyshell:end
// @bodyshell:if component:glass-dropdown-menu
mod dropdown_menu;
pub use dropdown_menu::{GlassDropdownMenu, GlassMenuItem};
// @bodyshell:end
// @bodyshell:if component:glass-input
mod input;
pub use input::GlassInput;
// @bodyshell:end
// @bodyshell:if component:glass-menu
mod menu;
pub use menu::GlassMenu;
// @bodyshell:end
// @bodyshell:if component:glass-popover
mod popover;
pub use popover::GlassPopover;
// @bodyshell:end
// @bodyshell:if component:glass-search
mod search;
pub use search::{GlassSearch, GlassSearchItem, GlassSearchLayer};
// @bodyshell:end
// @bodyshell:if component:glass-select
mod select;
pub use select::{GlassSelect, GlassSelectOption};
// @bodyshell:end
// @bodyshell:if component:glass-slide-to-confirm
mod slide_to_confirm;
pub use slide_to_confirm::GlassSlideToConfirm;
// @bodyshell:end
// @bodyshell:if component:glass-slider
mod slider;
pub use slider::GlassSlider;
// @bodyshell:end
mod stage;
pub use stage::{GlassConfig, GlassStage};
// @bodyshell:if component:glass-swap
mod swap;
pub use swap::GlassSwap;
// @bodyshell:end
// @bodyshell:if component:glass-sweep
mod sweep;
// (the handles' types: for a component that takes one in its props; the Glass page only makes them)
#[allow(unused_imports)] pub use sweep::GlassSweepHandle;
pub use sweep::{GlassSweep, GlassSweepFrom, use_glass_sweep};
// @bodyshell:end
// @bodyshell:if component:glass-switch
mod switch;
pub use switch::GlassSwitch;
// @bodyshell:end
// @bodyshell:if component:glass-tabs
mod tabs;
pub use tabs::{GlassTabs, GlassTabsOption};
// @bodyshell:end
// @bodyshell:if component:glass-accordion-tiles
mod tiles;
pub use tiles::{GlassAccordionTile, GlassAccordionTiles};
// @bodyshell:end
// @bodyshell:if component:glass-toast
mod toast;
#[allow(unused_imports)] pub use toast::GlassToasts;
pub use toast::{GlassToast, GlassToaster, use_glass_toasts};
// @bodyshell:end

/// The glass's script for the page's head: the engine, then each kind of part in a block of its own, inside one
/// function that defines `window.Glass` once.
pub const HEAD: &str = concat!(
    "<script>(() => {\n\"use strict\";\nif (window.Glass) return;\n",
    include_str!("js/lens.js"),
    include_str!("js/motion.js"),
    include_str!("js/press.js"),
    include_str!("js/snapshot.js"),
    include_str!("js/popup.js"),
    include_str!("js/sweep.js"),
    include_str!("js/stage.js"),
    include_str!("js/api.js"),
    // @bodyshell:if component:glass-button
    "{\n", include_str!("js/button.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-action-button
    "{\n", include_str!("js/action.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-button-group
    "{\n", include_str!("js/group.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-slide-to-confirm
    "{\n", include_str!("js/slide.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-tabs
    "{\n", include_str!("js/tabs.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-switch
    "{\n", include_str!("js/switch.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-checkbox
    "{\n", include_str!("js/checkbox.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-slider
    "{\n", include_str!("js/slider.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-card
    "{\n", include_str!("js/card.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-badge
    "{\n", include_str!("js/badge.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-input
    "{\n", include_str!("js/input.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-dialog
    "{\n", include_str!("js/dialog.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-select
    "{\n", include_str!("js/select.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-dropdown-menu || component:glass-popover
    "{\n", include_str!("js/morph.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-menu
    "{\n", include_str!("js/menu.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-search
    "{\n", include_str!("js/search.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-accordion
    "{\n", include_str!("js/accordion.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-accordion-tiles
    "{\n", include_str!("js/tiles.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-toast
    "{\n", include_str!("js/toast.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if component:glass-sweep
    "{\n", include_str!("js/sweeper.js"), "}\n",
    // @bodyshell:end
    // @bodyshell:if gallery
    "{\n", include_str!("../../pages/glass_pair.js"), "}\n",
    // @bodyshell:end
    "window.Glass = Glass;\n})();</script>",
);

/// The glass's style sheet, the CSS fallback included: the page's head puts it after the components' sheets.
pub const STYLE: &str = include_str!("../../styles/glass.css");

/// The look of a stage's glass where a component does not say otherwise (`LENS_PRESETS` in `js/lens.js`).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum LensPreset {
    /// Clear glass that bends and magnifies.
    #[default]
    Clear,
    /// Frosted glass that blurs what lies under it.
    Frosted,
    /// Thick glass that bends and magnifies more.
    Thick,
}

impl LensPreset {
    pub const ALL: [LensPreset; 3] = [LensPreset::Clear, LensPreset::Frosted, LensPreset::Thick];

    /// Its name in the script.
    pub fn key(self) -> &'static str {
        match self {
            LensPreset::Clear => "clear",
            LensPreset::Frosted => "frosted",
            LensPreset::Thick => "thick",
        }
    }

    /// Its settings, as `js/lens.js` gives them.
    pub fn settings(self) -> LensSettings {
        match self {
            LensPreset::Clear => LensSettings { bend: 22.0, mag: 0.18, disp: 0.45, frost: 0.0, tint: 0.14, bevel: 18.0 },
            LensPreset::Frosted => LensSettings { bend: 12.0, mag: 0.06, disp: 0.15, frost: 7.0, tint: 0.34, bevel: 14.0 },
            LensPreset::Thick => LensSettings { bend: 34.0, mag: 0.34, disp: 0.8, frost: 0.0, tint: 0.06, bevel: 30.0 },
        }
    }
}

/// The settings of a lens.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct LensSettings {
    /// How far the rim bends the picture, in pixels.
    pub bend: f64,
    /// How much the middle magnifies (0.18: 1.18 times).
    pub mag: f64,
    /// How far the colours split at the rim, 0 to 1.
    pub disp: f64,
    /// The frost's blur radius in pixels; 0 for clear glass.
    pub frost: f64,
    /// How much of the glass's tint covers the picture, 0 to 1.
    pub tint: f64,
    /// The width of the bevel, in pixels.
    pub bevel: f64,
}

impl Default for LensSettings {
    fn default() -> Self {
        LensPreset::Clear.settings()
    }
}

impl LensSettings {
    /// The settings as the script takes them.
    fn object(&self) -> String {
        Options::new()
            .num("bend", self.bend)
            .num("mag", self.mag)
            .num("disp", self.disp)
            .num("frost", self.frost)
            .num("tint", self.tint)
            .num("bevel", self.bevel)
            .build()
    }
}

/// The tempo of a label change ([`GlassSwap`]): the default one, or quick (250 ms instead of about 400).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum SwapTempo {
    #[default]
    Default,
    Quick,
}

impl SwapTempo {
    fn key(self) -> &'static str {
        match self {
            SwapTempo::Default => "default",
            SwapTempo::Quick => "quick",
        }
    }
}

/// What the glass inside a [`GlassConfig`] does unless it says otherwise.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub struct GlassSettings {
    /// The look of the stages' lens (clear by default).
    pub preset: Option<LensPreset>,
    /// Settings that replace the preset's, for the stages that do not choose a preset of their own.
    pub lens: Option<LensSettings>,
    /// Whether a held glass follows the pointer a little and swings back when let go (on by default).
    pub pull: Option<bool>,
    /// The tempo of label changes.
    pub tempo: Option<SwapTempo>,
}

/// The settings of the nearest [`GlassConfig`] around (none: every default). The component that reads them is
/// drawn again when they change.
pub fn use_glass_settings() -> GlassSettings {
    try_use_context::<Signal<GlassSettings>>().map(|settings| settings()).unwrap_or_default()
}

/// Where an action of a glass control is: waiting, running, or just done.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum GlassPhase {
    #[default]
    Idle,
    Pending,
    Success,
}

impl GlassPhase {
    fn key(self) -> &'static str {
        match self {
            GlassPhase::Idle => "idle",
            GlassPhase::Pending => "pending",
            GlassPhase::Success => "success",
        }
    }
}

/// Handed to the action of a [`GlassActionButton`] or a [`GlassSlideToConfirm`]: call [`GlassDone::succeed`] once
/// the action is done, or [`GlassDone::fail`] to put the control back as it was.
#[derive(Clone, Copy)]
pub struct GlassDone(Signal<GlassPhase>);

impl GlassDone {
    /// The action is done: the control says so.
    pub fn succeed(self) {
        self.settle(GlassPhase::Success);
    }

    /// The action failed: the control goes back to idle.
    // (the Glass page's simulated actions always succeed)
    #[allow(dead_code)]
    pub fn fail(self) {
        self.settle(GlassPhase::Idle);
    }

    fn settle(self, to: GlassPhase) {
        // (the control may be gone by the time the action ends)
        let mut phase = self.0;
        if let Ok(mut now) = phase.try_write() {
            if *now == GlassPhase::Pending {
                *now = to;
            }
        }
    }
}

/// The options of a part, written as the object the script takes: `{"checked":true,"color":"…"}`.
#[derive(Default)]
pub(crate) struct Options(Vec<String>);

impl Options {
    pub(crate) fn new() -> Self {
        Self::default()
    }

    fn put(mut self, key: &str, value: impl Display) -> Self {
        self.0.push(format!("{}:{value}", js_string(key)));
        self
    }

    pub(crate) fn num(self, key: &str, value: impl Into<f64>) -> Self {
        let value = value.into();
        if value.is_finite() { self.put(key, value) } else { self }
    }

    pub(crate) fn flag(self, key: &str, value: bool) -> Self {
        self.put(key, value)
    }

    pub(crate) fn text(self, key: &str, value: &str) -> Self {
        let value = js_string(value);
        self.put(key, value)
    }

    /// An object already written as the script takes it.
    fn object(self, key: &str, value: String) -> Self {
        self.put(key, value)
    }

    pub(crate) fn build(&self) -> String {
        format!("{{{}}}", self.0.join(","))
    }
}

/// A text as a JavaScript string literal, between double quotes.
pub(crate) fn js_string(text: &str) -> String {
    let mut out = String::with_capacity(text.len() + 2);
    out.push('"');
    for c in text.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '<' => out.push_str("\\u003c"),
            '\u{2028}' => out.push_str("\\u2028"),
            '\u{2029}' => out.push_str("\\u2029"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

/// Mounts a part of `kind` on the element `id` once it is on the page, passes it `options` again whenever they
/// change, and takes it off when the component goes. Returns the element's `onmounted` handler.
pub(crate) fn use_part(kind: &'static str, id: &str, options: String) -> impl FnMut(MountedEvent) + 'static {
    // (kept from the start: the component's drop may come after its scope can no longer find the document)
    let page = use_hook(document::document);
    let owner = id.to_string();
    use_effect(use_reactive!(|options| {
        document::eval(&format!("window.Glass && Glass.set({}, {options});", js_string(&owner)));
    }));
    let owner = id.to_string();
    use_drop(move || {
        page.eval(format!("window.Glass && Glass.unmount({});", js_string(&owner)));
    });
    let owner = id.to_string();
    move |_| {
        document::eval(&format!("window.Glass && Glass.mount({}, {}, {options});", js_string(kind), js_string(&owner)));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn texts_are_written_as_script_strings() {
        assert_eq!(js_string("Slide to send"), "\"Slide to send\"");
        assert_eq!(js_string("a \"b\" \\ c\nd"), "\"a \\\"b\\\" \\\\ c\\nd\"");
        assert_eq!(js_string("</script>"), "\"\\u003c/script>\"");
        assert_eq!(js_string("d\u{1}"), "\"d\\u0001\"");
    }

    #[test]
    fn options_are_an_object() {
        let options = Options::new().flag("checked", true).num("tint", 0.82).num("nothing", f64::NAN).text("color", "hsl(var(--accent))").build();
        assert_eq!(options, "{\"checked\":true,\"tint\":0.82,\"color\":\"hsl(var(--accent))\"}");
        assert_eq!(Options::new().build(), "{}");
        assert!(LensPreset::Thick.settings().object().starts_with("{\"bend\":34,\"mag\":0.34,"));
    }

    #[test]
    fn the_presets_are_the_scripts() {
        let lens = include_str!("js/lens.js");
        for preset in LensPreset::ALL {
            let s = preset.settings();
            let line = format!(
                "{}: {{ bend: {}, mag: {}, disp: {}, frost: {}, tint: {}, bevel: {} }},",
                preset.key(),
                s.bend,
                s.mag,
                s.disp,
                s.frost,
                s.tint,
                s.bevel
            );
            assert!(lens.contains(&line), "js/lens.js has no {line}");
        }
    }

    #[test]
    fn the_script_is_whole() {
        assert!(HEAD.starts_with("<script>") && HEAD.ends_with("</script>"));
        // (a closing tag inside would end the script early; the template's name never reaches an app)
        assert_eq!(HEAD.matches("</script").count(), 1);
        assert!(!HEAD.to_lowercase().contains(concat!("body", "shell")));
        for kind in [
            "stage", "button", "action", "group", "slide", "tabs", "switch", "checkbox", "slider", "card", "badge", "input", "dialog", "select",
            "dropdown", "popover", "menu", "search", "accordion", "tiles", "toaster", "sweep",
        ] {
            assert!(HEAD.contains(&format!("define(\"{kind}\"")), "no part {kind}");
        }
    }
}
