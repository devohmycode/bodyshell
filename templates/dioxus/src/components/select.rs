//! A drop-down list to choose one value from, as the ARIA select-only combobox. Tab reaches the box; Enter, Space,
//! Alt+Down and the arrows open the list; in it the arrows, Home, End, Page Up, Page Down and the first letters of an
//! item move the highlight, Enter or Space chooses, and Escape closes it without changing the value. A click outside
//! closes it too. The box keeps the focus: the highlighted item is announced through `aria-activedescendant`.

use std::time::Instant;

use dioxus::prelude::*;

use super::keys::{TypeAhead, find, step, typed};
use super::{Icon, IconName, use_id};

/// `options` are `(value, label)`; `selected` is the chosen value.
#[component]
pub fn Select(
    #[props(into)] label: String,
    options: Vec<(String, String)>,
    #[props(into)] selected: String,
    /// A note under the box.
    #[props(into, default)]
    hint: String,
    #[props(default)] disabled: bool,
    onchange: EventHandler<String>,
) -> Element {
    let id = use_id("select");
    let mut open = use_signal(|| false);
    let mut active = use_signal(|| 0usize);
    let mut search = use_signal(TypeAhead::default);
    let values: Vec<String> = options.iter().map(|(v, _)| v.clone()).collect();
    let labels: Vec<String> = options.iter().map(|(_, l)| l.clone()).collect();
    let count = options.len();
    let chosen = values.iter().position(|v| *v == selected);
    let shown = chosen.map(|i| labels[i].clone()).unwrap_or_default();

    // the highlighted item stays in sight as it moves
    let list_id = id.clone();
    use_effect(move || {
        if open() {
            document::eval(&format!("document.getElementById('{list_id}-option-{}')?.scrollIntoView({{ block: 'nearest' }});", active()));
        }
    });

    let choose = {
        let values = values.clone();
        move |i: usize| {
            open.set(false);
            if let Some(value) = values.get(i)
                && Some(i) != chosen
            {
                onchange.call(value.clone());
            }
        }
    };
    let mut choose_key = choose.clone();
    let labels_key = labels.clone();
    let onkeydown = move |e: KeyboardEvent| {
        let key = e.key();
        let alt = e.modifiers().alt();
        if !open() {
            let start = match key {
                Key::Enter | Key::ArrowDown | Key::ArrowUp => Some(chosen.unwrap_or(0)),
                Key::Character(ref c) if c == " " => Some(chosen.unwrap_or(0)),
                Key::Home => Some(0),
                Key::End => Some(count.saturating_sub(1)),
                _ => typed(&e).and_then(|c| {
                    let query = search.write().push(c, Instant::now());
                    find(&labels_key, chosen.unwrap_or(0), &query, |_| false)
                }),
            };
            if let Some(start) = start
                && count > 0
            {
                e.prevent_default();
                active.set(start);
                open.set(true);
            }
            return;
        }
        match key {
            Key::Escape => {
                e.prevent_default();
                e.stop_propagation();
                open.set(false);
            }
            Key::ArrowUp if alt => {
                e.prevent_default();
                choose_key(active());
            }
            Key::Enter => {
                e.prevent_default();
                choose_key(active());
            }
            Key::Character(ref c) if c == " " => {
                e.prevent_default();
                choose_key(active());
            }
            // (Tab chooses the highlighted item and goes on)
            Key::Tab => choose_key(active()),
            ref other => {
                if let Some(next) = step(other, active(), count, false) {
                    e.prevent_default();
                    active.set(next);
                } else if let Some(c) = typed(&e) {
                    e.prevent_default();
                    let query = search.write().push(c, Instant::now());
                    if let Some(found) = find(&labels_key, active(), &query, |_| false) {
                        active.set(found);
                    }
                }
            }
        }
    };

    let is_open = open();
    rsx! {
        div { class: "field",
            label { class: "field__label", id: "{id}-label", r#for: "{id}", "{label}" }
            div { class: "select",
                button {
                    id: "{id}",
                    r#type: "button",
                    class: "field__box select__box",
                    role: "combobox",
                    disabled,
                    aria_haspopup: "listbox",
                    aria_expanded: is_open,
                    aria_controls: "{id}-list",
                    aria_activedescendant: if is_open { Some(format!("{id}-option-{}", active())) } else { None },
                    aria_describedby: if hint.is_empty() { None } else { Some(format!("{id}-hint")) },
                    onclick: move |_| {
                        if !open() {
                            active.set(chosen.unwrap_or(0));
                        }
                        open.toggle();
                    },
                    onkeydown,
                    span { class: "select__value", "{shown}" }
                    Icon { name: IconName::ChevronDown, size: 16 }
                }
                if is_open {
                    div { class: "popup-scrim", onclick: move |_| open.set(false) }
                    ul {
                        id: "{id}-list",
                        class: "popup select__list",
                        role: "listbox",
                        aria_labelledby: "{id}-label",
                        // (a click on an item leaves the focus on the box)
                        onmousedown: move |e| e.prevent_default(),
                        for (i , text) in labels.iter().enumerate() {
                            li {
                                key: "{i}",
                                id: "{id}-option-{i}",
                                class: if i == active() { "popup__item popup__item--active" } else { "popup__item" },
                                role: "option",
                                aria_selected: Some(i) == chosen,
                                onmouseenter: move |_| active.set(i),
                                onclick: {
                                    let mut choose = choose.clone();
                                    move |_| choose(i)
                                },
                                span { class: "popup__mark",
                                    if Some(i) == chosen {
                                        Icon { name: IconName::Check, size: 14 }
                                    }
                                }
                                span { class: "popup__label", "{text}" }
                            }
                        }
                    }
                }
            }
            if !hint.is_empty() {
                span { id: "{id}-hint", class: "field__hint", "{hint}" }
            }
        }
    }
}
