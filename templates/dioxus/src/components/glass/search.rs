//! A search field of liquid glass on a GlassStage. Left empty under the pointer or the focus for 2 s, it lets its
//! layers out of its end as a chain of droplets (press one to search only there); typing melts them back and the
//! field grows down into its results. Up and down move through the results, Enter opens one, Escape clears the text,
//! then the layer. Values from the liquid-glass kit (glass-search.tsx, BUD in engine.ts).

use std::cell::RefCell;
use std::rc::Rc;

use dioxus::prelude::*;

use super::super::{Icon, IconName, use_id};
use super::{Options, use_part};

/// Something a [`GlassSearchLayer`] holds: its label and a line under it.
#[derive(Clone, PartialEq, Debug)]
pub struct GlassSearchItem {
    pub label: String,
    pub description: Option<String>,
}

impl GlassSearchItem {
    pub fn new(label: impl Into<String>) -> Self {
        Self { label: label.into(), description: None }
    }

    /// The same item with a line under its label.
    pub fn with(self, description: impl Into<String>) -> Self {
        Self { description: Some(description.into()), ..self }
    }
}

/// A place to search in: its name and icon (on its droplet, its chip and its results), and what it holds.
#[derive(Clone, PartialEq, Debug)]
pub struct GlassSearchLayer {
    pub value: String,
    pub label: String,
    pub icon: IconName,
    pub items: Vec<GlassSearchItem>,
}

/// A result: an item and the layer it is in.
#[derive(Clone, PartialEq, Debug)]
struct Row {
    item: GlassSearchItem,
    layer: usize,
    rank: u8,
}

/// What the field shows: its results, and the layers they come from when there are several (its chips).
#[derive(Clone, PartialEq, Debug, Default)]
struct Found {
    rows: Vec<Row>,
    chips: Vec<usize>,
}

/// Text without its accents and case, to compare (the accents of the Latin alphabets the app writes).
fn fold(text: &str) -> String {
    text.to_lowercase()
        .chars()
        .map(|c| match c {
            'à' | 'á' | 'â' | 'ã' | 'ä' | 'å' => 'a',
            'ç' => 'c',
            'è' | 'é' | 'ê' | 'ë' => 'e',
            'ì' | 'í' | 'î' | 'ï' | 'ı' => 'i',
            'ñ' => 'n',
            'ò' | 'ó' | 'ô' | 'õ' | 'ö' => 'o',
            'ù' | 'ú' | 'û' | 'ü' => 'u',
            'ý' | 'ÿ' => 'y',
            c => c,
        })
        .collect()
}

/// The results for `query` in every layer, or only in `chosen`: the items that start with it first, then those with a
/// word that does, then those that hold it; three at most (six in one layer).
fn search(layers: &[GlassSearchLayer], chosen: Option<usize>, query: &str) -> Found {
    let text = fold(query.trim());
    let mut rows = Vec::new();
    for (index, layer) in layers.iter().enumerate() {
        if chosen.is_some_and(|chosen| chosen != index) {
            continue;
        }
        for item in &layer.items {
            let f = fold(&item.label);
            let rank = if text.is_empty() {
                u8::from(chosen.is_some())
            } else if f.starts_with(&text) {
                5
            } else if f.split_whitespace().any(|word| word.starts_with(&text)) {
                4
            } else if f.contains(&text) {
                3
            } else {
                0
            };
            if rank > 0 {
                rows.push(Row { item: item.clone(), layer: index, rank });
            }
        }
    }
    rows.sort_by(|a, b| b.rank.cmp(&a.rank));
    let mut answered: Vec<usize> = Vec::new();
    for row in &rows {
        if !answered.contains(&row.layer) {
            answered.push(row.layer);
        }
    }
    rows.truncate(if chosen.is_some() { 6 } else { 3 });
    Found { rows, chips: if chosen.is_none() && answered.len() >= 2 { answered } else { Vec::new() } }
}

#[component]
pub fn GlassSearch(
    layers: Vec<GlassSearchLayer>,
    /// The field's accessible name.
    #[props(into)]
    label: String,
    #[props(into, default)] placeholder: String,
    /// The results' accessible name.
    #[props(into)]
    results_label: String,
    /// What shows when nothing matches.
    #[props(into)]
    empty_text: String,
    #[props(into, default)] class: String,
    /// A result was opened (Enter, or a press on it): the item, and the value of its layer.
    onrun: EventHandler<(GlassSearchItem, String)>,
) -> Element {
    let id = use_id("glass-search");
    let mut query = use_signal(String::new);
    let mut layer = use_signal(|| None::<usize>);
    let mut hi = use_signal(|| 0usize);
    let chosen = layer().filter(|&index| index < layers.len());
    let open = !query().trim().is_empty() || chosen.is_some();
    // Closing, the field keeps showing what it showed while it shrinks.
    let kept = use_hook(|| Rc::new(RefCell::new(None::<Found>)));
    let shown = {
        let mut kept = kept.borrow_mut();
        if open || kept.is_none() {
            *kept = Some(search(&layers, chosen, &query()));
        }
        kept.clone().unwrap_or_default()
    };
    let count = shown.rows.len();
    let options = Options::new()
        .flag("empty", query().is_empty())
        .flag("layered", chosen.is_some())
        .flag("open", open)
        .num("layers", layers.len().min(4) as f64)
        .build();
    let mounted = use_part("search", &id, options);
    let field = format!("{id}-field");
    // A layer chosen (a droplet, a chip) or let go: the text goes, the focus comes back to the field.
    let pick = use_callback(move |next: Option<usize>| {
        layer.set(next);
        query.set(String::new());
        hi.set(0);
        document::eval(&format!("document.getElementById({})?.focus();", super::js_string(&field)));
    });
    let run = {
        let rows = shown.rows.clone();
        let values: Vec<String> = layers.iter().map(|layer| layer.value.clone()).collect();
        use_callback(move |index: usize| {
            let Some(row) = rows.get(index) else { return };
            query.set(String::new());
            layer.set(None);
            hi.set(0);
            onrun.call((row.item.clone(), values[row.layer].clone()));
        })
    };
    let on_key = move |e: KeyboardEvent| match e.key() {
        Key::ArrowDown | Key::ArrowUp => {
            if count > 0 {
                e.prevent_default();
                let step = if e.key() == Key::ArrowDown { 1 } else { count - 1 };
                hi.set((hi() + step) % count);
            }
        }
        Key::Enter => {
            e.prevent_default();
            run.call(hi());
        }
        Key::Escape => {
            e.prevent_default();
            if !query().is_empty() {
                query.set(String::new());
            } else if layer().is_some() {
                pick.call(None);
            }
        }
        Key::Backspace if query().is_empty() && layer().is_some() => pick.call(None),
        _ => {}
    };
    rsx! {
        div { id: "{id}", class: "glass-search {class}", "data-slot": "glass-search", "data-glass-skip": "", onmounted: mounted,
            div { class: "glass-search__host", "data-glass-host": "",
                div { class: "glass-search__row", "data-glass-row": "",
                    Icon { name: IconName::Search, size: 18 }
                    if let Some(index) = chosen {
                        span { class: "glass-search__chip",
                            Icon { name: layers[index].icon, size: 14 }
                            "{layers[index].label}"
                        }
                    }
                    input {
                        id: "{id}-field",
                        class: "glass-search__input",
                        r#type: "text",
                        value: "{query}",
                        placeholder: "{placeholder}",
                        aria_label: "{label}",
                        role: "combobox",
                        aria_expanded: "{open}",
                        aria_controls: "{id}-list",
                        aria_autocomplete: "list",
                        aria_activedescendant: if open && count > 0 { "{id}-o{hi}" },
                        autocomplete: "off",
                        enterkeyhint: "search",
                        oninput: move |e| {
                            query.set(e.value());
                            hi.set(0);
                        },
                        onkeydown: on_key,
                    }
                }
                div { "aria-hidden": "{!open}", "inert": if !open { "true" },
                    div { "data-glass-body": "",
                        div { class: "glass-search__line" }
                        if !shown.chips.is_empty() {
                            div { class: "glass-search__chips",
                                for index in shown.chips.iter().copied() {
                                    button {
                                        key: "{layers[index].value}",
                                        r#type: "button",
                                        class: "glass-search__chip glass-search__chip--button",
                                        "data-glass-chip": "",
                                        onclick: move |_| pick.call(Some(index)),
                                        Icon { name: layers[index].icon, size: 14 }
                                        "{layers[index].label}"
                                    }
                                }
                            }
                        }
                        div {
                            id: "{id}-list",
                            class: "glass-search__list",
                            role: "listbox",
                            aria_label: "{results_label}",
                            hidden: count == 0,
                            for (index , row) in shown.rows.iter().enumerate() {
                                div {
                                    key: "{index}",
                                    id: "{id}-o{index}",
                                    class: "glass-search__option",
                                    role: "option",
                                    aria_selected: "{index == hi()}",
                                    onclick: move |_| run.call(index),
                                    span { class: "glass-search__icon",
                                        Icon { name: layers[row.layer].icon, size: 20 }
                                    }
                                    span { class: "glass-search__text",
                                        span { class: "glass-search__name", "{row.item.label}" }
                                        if let Some(description) = &row.item.description {
                                            span { class: "glass-search__description", "{description}" }
                                        }
                                    }
                                    if chosen.is_none() {
                                        span { class: "glass-search__layer", "{layers[row.layer].label}" }
                                    }
                                }
                            }
                        }
                        if count == 0 {
                            p { class: "glass-search__empty", "{empty_text}" }
                        }
                    }
                }
            }
            // One droplet per layer (four at most), kept by its place.
            div { class: "glass-search__drops", "data-glass-drops": "",
                for (index , entry) in layers.iter().take(4).enumerate() {
                    button {
                        key: "{index}",
                        r#type: "button",
                        class: "glass-search__drop",
                        aria_label: "{entry.label}",
                        title: "{entry.label}",
                        "aria-hidden": "true",
                        tabindex: "-1",
                        style: "opacity: 0",
                        onclick: move |_| pick.call(Some(index)),
                        Icon { name: entry.icon, size: 20 }
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn layers() -> Vec<GlassSearchLayer> {
        let layer = |value: &str, items: &[&str]| GlassSearchLayer {
            value: value.into(),
            label: value.into(),
            icon: IconName::Search,
            items: items.iter().map(|label| GlassSearchItem::new(*label)).collect(),
        };
        vec![layer("apps", &["Notes", "Maps", "Photos"]), layer("people", &["Inès Moreau", "Tomás Ruiz"]), layer("actions", &["New note"])]
    }

    #[test]
    fn results_come_by_rank_from_every_layer() {
        let found = search(&layers(), None, "no");
        let labels: Vec<&str> = found.rows.iter().map(|row| row.item.label.as_str()).collect();
        // "Notes" starts with it; "New note" has a word that does
        assert_eq!(labels, ["Notes", "New note"]);
        assert_eq!(found.chips, [0, 2]);
    }

    #[test]
    fn accents_and_case_do_not_count() {
        assert_eq!(fold("Inès Tomás"), "ines tomas");
        assert_eq!(search(&layers(), None, "INES").rows[0].item.label, "Inès Moreau");
    }

    #[test]
    fn a_layer_shows_what_it_holds() {
        let found = search(&layers(), Some(0), "");
        assert_eq!(found.rows.len(), 3);
        assert!(found.chips.is_empty());
        assert!(search(&layers(), None, "").rows.is_empty());
    }
}
