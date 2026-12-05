//! What the keys of a list of choices do, shared by the select, the menu and the table: moving the active item, and
//! finding one by the first letters typed. Pure, so the tests drive them.

use std::time::{Duration, Instant};

use dioxus::prelude::*;

/// Letters typed within this time of each other make one search.
const PAUSE: Duration = Duration::from_millis(700);

/// How far Page Up and Page Down move in a list.
pub const PAGE: usize = 8;

/// Where the arrows, Home, End, Page Up and Page Down move the active item of a list of `count`, or `None` for a key
/// they do not use. `wrap` goes round from the last item to the first, as in a menu.
pub fn step(key: &Key, active: usize, count: usize, wrap: bool) -> Option<usize> {
    if count == 0 {
        return None;
    }
    let last = count - 1;
    match key {
        Key::ArrowDown if wrap => Some(if active >= last { 0 } else { active + 1 }),
        Key::ArrowUp if wrap => Some(if active == 0 { last } else { active - 1 }),
        Key::ArrowDown => Some((active + 1).min(last)),
        Key::ArrowUp => Some(active.saturating_sub(1)),
        Key::Home => Some(0),
        Key::End => Some(last),
        Key::PageDown => Some((active + PAGE).min(last)),
        Key::PageUp => Some(active.saturating_sub(PAGE)),
        _ => None,
    }
}

/// The letter a key types, when it types one without Ctrl, Alt or the system key (the first letters search a list).
pub fn typed(event: &KeyboardEvent) -> Option<char> {
    let modifiers = event.modifiers();
    if modifiers.ctrl() || modifiers.alt() || modifiers.meta() {
        return None;
    }
    match event.key() {
        Key::Character(text) => {
            let mut chars = text.chars();
            match (chars.next(), chars.next()) {
                (Some(c), None) if !c.is_control() => Some(c),
                _ => None,
            }
        }
        _ => None,
    }
}

/// The letters typed so far: each one typed soon after the last adds to the search, a pause starts a new one.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct TypeAhead {
    typed: String,
    at: Option<Instant>,
}

impl TypeAhead {
    /// Adds a letter typed at `now` and gives the search so far.
    pub fn push(&mut self, c: char, now: Instant) -> String {
        if self.at.is_none_or(|at| now.duration_since(at) > PAUSE) {
            self.typed.clear();
        }
        self.typed.extend(c.to_lowercase());
        self.at = Some(now);
        self.typed.clone()
    }
}

/// The item a search finds among `labels`: the first, from `active` on and going round, whose label starts with
/// `query` (case ignored). The same letter typed again (`"bbb"`) moves on to the next item that starts with it.
/// `skip` names the items a search passes over (separators).
pub fn find(labels: &[String], active: usize, query: &str, skip: impl Fn(usize) -> bool) -> Option<usize> {
    let count = labels.len();
    if count == 0 || query.is_empty() {
        return None;
    }
    let mut chars = query.chars();
    let first = chars.next()?;
    let repeated = chars.all(|c| c == first);
    let (needle, start) = if repeated { (first.to_string(), active + 1) } else { (query.to_string(), active) };
    (0..count)
        .map(|offset| (start + offset) % count)
        .find(|&i| !skip(i) && labels[i].to_lowercase().starts_with(&needle))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn labels(words: &[&str]) -> Vec<String> {
        words.iter().map(|w| w.to_string()).collect()
    }

    #[test]
    fn the_keys_move_within_a_list_or_round_a_menu() {
        assert_eq!(step(&Key::ArrowDown, 0, 3, false), Some(1));
        assert_eq!(step(&Key::ArrowDown, 2, 3, false), Some(2));
        assert_eq!(step(&Key::ArrowDown, 2, 3, true), Some(0));
        assert_eq!(step(&Key::ArrowUp, 0, 3, true), Some(2));
        assert_eq!(step(&Key::ArrowUp, 0, 3, false), Some(0));
        assert_eq!(step(&Key::End, 0, 3, false), Some(2));
        assert_eq!(step(&Key::Home, 2, 3, false), Some(0));
        assert_eq!(step(&Key::PageDown, 1, 20, false), Some(1 + PAGE));
        assert_eq!(step(&Key::PageUp, 3, 20, false), Some(0));
        assert_eq!(step(&Key::Enter, 1, 3, false), None);
        assert_eq!(step(&Key::ArrowDown, 0, 0, false), None);
    }

    #[test]
    fn the_first_letters_find_an_item() {
        let items = labels(&["Banana", "blueberry", "Cherry", "Bilberry"]);
        assert_eq!(find(&items, 0, "c", |_| false), Some(2));
        assert_eq!(find(&items, 0, "bl", |_| false), Some(1));
        // the same letter again goes on to the next item that starts with it, round to the first
        assert_eq!(find(&items, 0, "b", |_| false), Some(1));
        assert_eq!(find(&items, 1, "bb", |_| false), Some(3));
        assert_eq!(find(&items, 3, "bbb", |_| false), Some(0));
        assert_eq!(find(&items, 0, "z", |_| false), None);
        assert_eq!(find(&items, 0, "c", |i| i == 2), None);
    }

    #[test]
    fn a_pause_starts_a_new_search() {
        let mut search = TypeAhead::default();
        let now = Instant::now();
        assert_eq!(search.push('B', now), "b");
        assert_eq!(search.push('l', now + Duration::from_millis(200)), "bl");
        assert_eq!(search.push('c', now + Duration::from_secs(2)), "c");
    }
}
