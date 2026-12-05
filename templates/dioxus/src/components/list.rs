//! A list to choose one item from (`listbox`). Tab reaches the list; the up and down arrows, Home and End and the
//! first letters of an item move the choice; a click picks an item; Enter or a double click opens it. The chosen item
//! is announced through `aria-activedescendant` and shown in the accent colour.

use std::time::Instant;

use dioxus::prelude::*;

use super::keys::{TypeAhead, find, typed};

/// Where the keys of a list move the choice, or `None` for a key it does not use. Pure.
pub fn next_index(key: &Key, selected: usize, count: usize) -> Option<usize> {
    if count == 0 {
        return None;
    }
    match key {
        Key::ArrowDown => Some((selected + 1).min(count - 1)),
        Key::ArrowUp => Some(selected.saturating_sub(1)),
        Key::Home => Some(0),
        Key::End => Some(count - 1),
        _ => None,
    }
}

/// `id` names the list's items (`{id}-0`, `{id}-1`…) and must be unique in the window. `onopen` gets the item opened
/// with Enter or a double click.
#[component]
pub fn ListBox(
    #[props(into)] id: String,
    #[props(into)] label: String,
    items: Vec<String>,
    selected: usize,
    onselect: EventHandler<usize>,
    onopen: Option<EventHandler<usize>>,
) -> Element {
    let mut search = use_signal(TypeAhead::default);
    let count = items.len();
    let labels = items.clone();
    rsx! {
        ul {
            class: "listbox",
            role: "listbox",
            tabindex: "0",
            aria_label: "{label}",
            aria_activedescendant: "{id}-{selected}",
            onkeydown: move |e| {
                let key = e.key();
                if key == Key::Enter {
                    if let Some(onopen) = onopen {
                        e.prevent_default();
                        onopen.call(selected);
                    }
                } else if let Some(next) = next_index(&key, selected, count) {
                    e.prevent_default();
                    onselect.call(next);
                } else if let Some(c) = typed(&e) {
                    e.prevent_default();
                    let query = search.write().push(c, Instant::now());
                    if let Some(found) = find(&labels, selected, &query, |_| false) {
                        onselect.call(found);
                    }
                }
            },
            for (i , item) in items.into_iter().enumerate() {
                li {
                    key: "{i}",
                    id: "{id}-{i}",
                    class: "listbox__item",
                    role: "option",
                    aria_selected: i == selected,
                    onclick: move |_| onselect.call(i),
                    ondoubleclick: move |_| {
                        if let Some(onopen) = onopen {
                            onopen.call(i);
                        }
                    },
                    "{item}"
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_arrows_move_the_choice_within_the_list() {
        assert_eq!(next_index(&Key::ArrowDown, 0, 3), Some(1));
        assert_eq!(next_index(&Key::ArrowDown, 2, 3), Some(2));
        assert_eq!(next_index(&Key::ArrowUp, 0, 3), Some(0));
        assert_eq!(next_index(&Key::End, 0, 3), Some(2));
        assert_eq!(next_index(&Key::Home, 2, 3), Some(0));
        assert_eq!(next_index(&Key::Enter, 1, 3), None);
        assert_eq!(next_index(&Key::ArrowDown, 0, 0), None);
    }
}
