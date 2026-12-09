//! A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass. The
//! press throws the button down; the menu comes down from above and settles, and folds back into the button when it
//! closes. From the keys it opens and closes at once: arrows, Home, End, a letter, Enter or Space to choose, Escape
//! to close. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).

use dioxus::prelude::*;

use super::super::{Icon, IconName, use_id};
use super::{Options, use_part};

/// An entry of a [`GlassDropdownMenu`] or a [`super::GlassMenu`]: an item, built with [`GlassMenuItem::action`] then
/// [`GlassMenuItem::icon`], [`GlassMenuItem::danger`], [`GlassMenuItem::disabled`] or (a GlassMenu's)
/// [`GlassMenuItem::submenu`]; or a [`GlassMenuItem::Separator`].
#[derive(Clone, PartialEq, Debug)]
pub enum GlassMenuItem {
    /// An item: its id, given back when it is chosen, its label, an icon before it, whether it shows in the danger
    /// colour, whether it can be chosen, and the items of its submenu (they open beside it).
    Item { id: String, label: String, icon: Option<IconName>, danger: bool, disabled: bool, items: Vec<GlassMenuItem> },
    /// A line between items.
    Separator,
}

impl GlassMenuItem {
    pub fn action(id: impl Into<String>, label: impl Into<String>) -> Self {
        GlassMenuItem::Item { id: id.into(), label: label.into(), icon: None, danger: false, disabled: false, items: Vec::new() }
    }

    /// An icon before the label.
    pub fn icon(mut self, name: IconName) -> Self {
        if let GlassMenuItem::Item { icon, .. } = &mut self {
            *icon = Some(name);
        }
        self
    }

    /// Shown in the danger colour.
    pub fn danger(mut self) -> Self {
        if let GlassMenuItem::Item { danger, .. } = &mut self {
            *danger = true;
        }
        self
    }

    #[allow(dead_code)]
    pub fn disabled(mut self) -> Self {
        if let GlassMenuItem::Item { disabled, .. } = &mut self {
            *disabled = true;
        }
        self
    }

    /// The items of a submenu that opens beside this one (a GlassMenu holds one).
    pub fn submenu(mut self, entries: Vec<GlassMenuItem>) -> Self {
        if let GlassMenuItem::Item { items, .. } = &mut self {
            *items = entries;
        }
        self
    }
}

/// One row of a menu or its submenu: a separator, or an item whose click (unless it opens a submenu or is disabled)
/// gives its id to `onselect`. `row_id` names the row a submenu opens from.
#[component]
pub(super) fn GlassMenuRow(entry: GlassMenuItem, row_id: Option<String>, onselect: EventHandler<String>) -> Element {
    match entry {
        GlassMenuItem::Separator => rsx! {
            div { class: "glass-menu__separator", role: "separator" }
        },
        GlassMenuItem::Item { id, label, icon, danger, disabled, items } => {
            let parent = !items.is_empty();
            rsx! {
                div {
                    id: row_id,
                    class: if danger { "glass-menu__item glass-menu__item--danger" } else { "glass-menu__item" },
                    role: "menuitem",
                    tabindex: "-1",
                    aria_disabled: if disabled { "true" },
                    aria_haspopup: if parent { "menu" },
                    aria_expanded: if parent { "false" },
                    onclick: move |_| {
                        if !disabled && !parent {
                            onselect.call(id.clone());
                        }
                    },
                    if let Some(icon) = icon {
                        Icon { name: icon, size: 16 }
                    }
                    "{label}"
                    if parent {
                        span { class: "glass-menu__more",
                            Icon { name: IconName::ChevronRight, size: 16 }
                        }
                    }
                }
            }
        }
    }
}

#[component]
pub fn GlassDropdownMenu(
    /// What the glass button shows: its label (a GlassSwap comes back letter by letter) and an icon.
    trigger: Element,
    /// The button's accessible name, when what it shows is not text.
    #[props(into)]
    trigger_label: Option<String>,
    /// The menu's accessible name.
    #[props(into)]
    label: String,
    items: Vec<GlassMenuItem>,
    #[props(into, default)] class: String,
    /// The id of the item chosen.
    onselect: EventHandler<String>,
) -> Element {
    let id = use_id("glass-dropdown-menu");
    let mounted = use_part("dropdown", &id, Options::new().build());
    rsx! {
        div { id: "{id}", class: "glass-morph {class}", "data-slot": "glass-dropdown-menu", "data-glass-skip": "", onmounted: mounted,
            span { class: "glass-morph__wrap", "data-glass-wrap": "",
                button {
                    r#type: "button",
                    class: "glass-trigger glass-trigger--wide",
                    "data-glass-trigger": "",
                    aria_haspopup: "menu",
                    aria_expanded: "false",
                    aria_controls: "{id}-menu",
                    aria_label: trigger_label,
                    {trigger}
                }
            }
            span { class: "glass-shadow", "data-glass-shadow": "", "aria-hidden": "true" }
            div { id: "{id}-menu", class: "glass-morph__panel glass-morph__panel--menu", "data-glass-panel": "", hidden: true,
                div { class: "glass-menu__list", "data-glass-list": "", role: "menu", aria_label: "{label}",
                    for (index , entry) in items.into_iter().enumerate() {
                        GlassMenuRow { key: "{index}", entry, onselect }
                    }
                }
            }
        }
    }
}
