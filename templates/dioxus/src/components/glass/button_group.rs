//! A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and
//! an icon opens into its word while pointed at or focused. Bodies are of inverse, surface or clear glass; clear glass
//! turns its text light over a dark picture. One tab stop for the toolbar; the arrows, Home and End move between its
//! items. Values from the liquid-glass kit.

use dioxus::prelude::*;

use super::super::{Icon, IconName, use_id};
use super::{Options, js_string, use_part};

/// The glass of a body: inverse takes the text colour, surface the panel's, clear the stage's tint.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum GlassMaterial {
    Inverse,
    #[default]
    Surface,
    Clear,
}

impl GlassMaterial {
    fn key(self) -> &'static str {
        match self {
            GlassMaterial::Inverse => "inverse",
            GlassMaterial::Surface => "surface",
            GlassMaterial::Clear => "clear",
        }
    }
}

/// The toolbar an item is in, by its element's id.
#[derive(Clone, PartialEq)]
struct Toolbar(String);

#[component]
pub fn GlassButtonGroup(
    /// What the toolbar is called for a screen reader.
    #[props(into)]
    label: String,
    #[props(into, default)] class: String,
    children: Element,
) -> Element {
    let id = use_id("glass-group");
    use_context_provider(|| Toolbar(id.clone()));
    let mounted = use_part("group", &id, Options::new().build());
    rsx! {
        div {
            id: "{id}",
            role: "toolbar",
            aria_label: "{label}",
            class: "glass-group {class}",
            "data-slot": "glass-button-group",
            "data-glass-skip": "",
            onmounted: mounted,
            {children}
        }
    }
}

#[component]
pub fn GlassButtonGroupBody(
    /// The body's glass: inverse (the text colour), surface (the panel's, default) or clear.
    #[props(default)]
    material: GlassMaterial,
    #[props(into, default)] class: String,
    children: Element,
) -> Element {
    rsx! {
        div { class: "glass-group__body {class}", "data-glass-body": "", "data-material": material.key(), {children} }
    }
}

#[component]
pub fn GlassButtonGroupItem(
    /// The item's icon.
    icon: IconName,
    /// Its name, and the word it opens into when `reveal` is set.
    #[props(into)]
    label: String,
    /// Opens into its word while pointed at or focused from the keyboard.
    #[props(default)]
    reveal: bool,
    /// Stays open while the stage is wide enough.
    #[props(default)]
    keep: bool,
    #[props(into, default)] class: String,
    onclick: Option<EventHandler<MouseEvent>>,
) -> Element {
    let toolbar = try_use_context::<Toolbar>();
    // a new word (another language) is measured again
    use_effect(use_reactive!(|label| {
        let _ = &label;
        if let Some(Toolbar(id)) = &toolbar {
            document::eval(&format!("window.Glass && Glass.set({}, {{}});", js_string(id)));
        }
    }));
    rsx! {
        button {
            r#type: "button",
            class: "glass-group__item {class}",
            aria_label: "{label}",
            "data-glass-item": "",
            "data-reveal": if reveal { Some("") } else { None },
            "data-keep": if keep { Some("") } else { None },
            onclick: move |e| {
                if let Some(onclick) = onclick {
                    onclick.call(e);
                }
            },
            Icon { name: icon, size: 16 }
            if reveal {
                span { class: "glass-group__word", "data-glass-word": "", "aria-hidden": "true",
                    span { class: "glass-group__text", "{label}" }
                }
            }
        }
    }
}
