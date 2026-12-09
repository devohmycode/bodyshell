//! A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first,
//! and runs back when it closes. One entry may hold a submenu: a card of the same glass beside its row, opened by
//! pointing at it, Enter, Space or the right arrow (the left arrow and Escape close it). From the keys the menu opens
//! and closes at once. Values from the liquid-glass kit (glass-menu.tsx and glass-popup.tsx).

use dioxus::prelude::*;

use super::super::{Icon, IconName, use_id};
use super::dropdown_menu::GlassMenuRow;
use super::{GlassMenuItem, Options, use_part};

#[component]
pub fn GlassMenu(
    /// What the round glass button shows.
    icon: IconName,
    /// The button's and the menu's accessible name.
    #[props(into)]
    label: String,
    /// Its entries; one item may hold a submenu ([`GlassMenuItem::submenu`]).
    items: Vec<GlassMenuItem>,
    #[props(into, default)] class: String,
    /// The id of the item chosen, in the menu or its submenu.
    onselect: EventHandler<String>,
) -> Element {
    let id = use_id("glass-menu");
    let mounted = use_part("menu", &id, Options::new().build());
    let sub = items.iter().find_map(|entry| match entry {
        GlassMenuItem::Item { items, .. } if !items.is_empty() => Some(items.clone()),
        _ => None,
    });
    rsx! {
        div { id: "{id}", class: "glass-morph {class}", "data-slot": "glass-menu", "data-glass-skip": "", onmounted: mounted,
            span { class: "glass-morph__wrap", "data-glass-wrap": "",
                button {
                    r#type: "button",
                    class: "glass-trigger glass-trigger--round",
                    "data-glass-trigger": "",
                    aria_label: "{label}",
                    aria_haspopup: "menu",
                    aria_expanded: "false",
                    aria_controls: "{id}-menu",
                    span { class: "glass-menu__icon", "data-glass-label": "",
                        Icon { name: icon, size: 16 }
                    }
                }
            }
            span { class: "glass-shadow", "data-glass-shadow": "", "aria-hidden": "true" }
            div { id: "{id}-menu", class: "glass-menu__panel", "data-glass-panel": "", hidden: true,
                div { class: "glass-menu__list", "data-glass-list": "", role: "menu", aria_label: "{label}",
                    for (index , entry) in items.into_iter().enumerate() {
                        GlassMenuRow {
                            key: "{index}",
                            row_id: if matches!(&entry, GlassMenuItem::Item { items, .. } if !items.is_empty()) { Some(format!("{id}-parent")) } else { None },
                            entry,
                            onselect,
                        }
                    }
                }
                if let Some(entries) = sub {
                    div { class: "glass-menu__sub", "data-glass-sub": "", role: "menu", aria_labelledby: "{id}-parent", hidden: true,
                        div { class: "glass-menu__list",
                            for (index , entry) in entries.into_iter().enumerate() {
                                GlassMenuRow { key: "{index}", entry, onselect }
                            }
                        }
                    }
                }
            }
        }
    }
}
