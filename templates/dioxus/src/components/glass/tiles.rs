//! An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. One spring per tile (stiffness 300,
//! damping 20) drives its panel's height, its margins and its corners: an open tile stands 10 px clear of its
//! neighbours, rounded all round, and the neighbours round the corners facing it. Up to eight tiles. Values from the
//! liquid-glass kit (glass-accordion.tsx, its tiles).

use dioxus::prelude::*;

use super::super::{Icon, IconName, use_id};
use super::{Options, use_part};

/// One tile of a [`GlassAccordionTiles`]: its question and its answer.
#[derive(Clone, PartialEq)]
pub struct GlassAccordionTile {
    pub value: String,
    pub title: String,
    pub content: Element,
}

#[component]
pub fn GlassAccordionTiles(
    items: Vec<GlassAccordionTile>,
    /// The open tile's value, if any.
    value: Option<String>,
    #[props(into, default)] class: String,
    /// The tile opened (its value), or none once closed.
    onchange: EventHandler<Option<String>>,
) -> Element {
    let id = use_id("glass-tiles");
    let index = value.as_ref().and_then(|value| items.iter().position(|item| &item.value == value));
    let mounted = use_part("tiles", &id, Options::new().num("index", index.map_or(-1.0, |i| i as f64)).build());
    // Open at first or not; the glass opens and closes the tiles from then on.
    let first = use_hook(|| index);
    let values: Vec<String> = items.iter().map(|item| item.value.clone()).collect();
    rsx! {
        div { id: "{id}", class: "glass-tiles {class}", "data-slot": "glass-accordion-tiles", "data-glass-skip": "", onmounted: mounted,
            for (i , item) in items.into_iter().enumerate() {
                div { key: "{i}", class: "glass-tiles__tile", "data-glass-tile": "", "data-open": if first == Some(i) { "" },
                    h3 { class: "glass-tiles__heading",
                        button {
                            r#type: "button",
                            id: "{id}-q{i}",
                            class: "glass-tiles__question",
                            aria_expanded: "{first == Some(i)}",
                            aria_controls: "{id}-p{i}",
                            "{item.title}"
                            Icon { name: IconName::ChevronDown, size: 16 }
                        }
                    }
                    div {
                        id: "{id}-p{i}",
                        class: "glass-tiles__panel",
                        role: "region",
                        aria_labelledby: "{id}-q{i}",
                        "inert": if first != Some(i) { "true" },
                        div { class: "glass-tiles__content", {item.content} }
                    }
                }
            }
            // (the tile a click opens: the glass says its place here, -1 once closed)
            input {
                id: "{id}-value",
                r#type: "hidden",
                oninput: move |e| onchange.call(e.value().parse::<usize>().ok().and_then(|i| values.get(i).cloned())),
            }
        }
    }
}
