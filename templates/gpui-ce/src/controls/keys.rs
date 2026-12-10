//! The keys of the controls that move a cursor among items (the radio group, the tabs, the drop-down list and menu,
//! the list, the table): the arrows, Page Up and Page Down, Home and End, and the first letters of an item typed.

use std::time::{Duration, Instant};

use gpui_kit::*;

use super::ui;

/// Where a key moves a cursor among `len` items in a row or a column: the arrows by one, Page Up and Page Down by
/// `page`, Home and End to the ends. With `wrap`, an arrow past an end comes round to the other (a tab row, a radio
/// group). None for another key, or with no item. Pure.
pub(super) fn step(at: usize, len: usize, key: &str, wrap: bool, page: usize) -> Option<usize> {
    let last = len.checked_sub(1)?;
    let at = at.min(last);
    Some(match key {
        "left" | "up" if at == 0 => {
            if wrap {
                last
            } else {
                0
            }
        }
        "left" | "up" => at - 1,
        "right" | "down" if at == last => {
            if wrap {
                0
            } else {
                last
            }
        }
        "right" | "down" => at + 1,
        "pageup" => at.saturating_sub(page.max(1)),
        "pagedown" => (at + page.max(1)).min(last),
        "home" => 0,
        "end" => last,
        _ => return None,
    })
}

/// Where a key moves the keyboard in a menu whose rows may be skipped (lines, disabled actions): the arrows to the
/// next row that can be chosen, coming round at the ends; Home and Page Up to the first, End and Page Down to the last.
/// Pure.
pub(super) fn move_in(enabled: &[bool], at: usize, key: &str) -> Option<usize> {
    let first = enabled.iter().position(|e| *e)?;
    let last = enabled.iter().rposition(|e| *e)?;
    match key {
        "home" | "pageup" => Some(first),
        "end" | "pagedown" => Some(last),
        "down" => (at.saturating_add(1)..enabled.len()).find(|&i| enabled[i]).or(Some(first)),
        "up" => (0..at.min(enabled.len())).rev().find(|&i| enabled[i]).or(Some(last)),
        _ => None,
    }
}

/// The item to go to for what was typed: the first from `from` whose words start with it, coming round. One letter, or
/// the same letter again and again, goes to the next item with that letter. Pure.
pub(super) fn type_ahead(labels: &[SharedString], from: usize, typed: &str) -> Option<usize> {
    let len = labels.len();
    let typed = typed.to_lowercase();
    let first = typed.chars().next()?;
    let (query, start) = if typed.chars().all(|c| c == first) { (first.to_string(), from + 1) } else { (typed, from) };
    (0..len).map(|k| (start + k) % len).find(|&i| labels[i].to_lowercase().starts_with(&query))
}

/// What has been typed to find an item: `c` after what came within the last second.
pub(super) fn typed(c: &str, cx: &mut App) -> String {
    let (u, now) = (ui(cx), Instant::now());
    if u.typed_at.is_none_or(|at| now.duration_since(at) > Duration::from_millis(900)) {
        u.typed.clear();
    }
    u.typed.push_str(&c.to_lowercase());
    u.typed_at = Some(now);
    u.typed.clone()
}

/// The item a typed letter finds, for a key that types one (not with Ctrl or Alt, not Space).
pub(super) fn typed_row(k: &Keystroke, labels: &[SharedString], from: usize, cx: &mut App) -> Option<usize> {
    let c = k.key_char.as_deref()?;
    if k.modifiers.control || k.modifiers.alt || k.modifiers.platform || k.key == "space" || c.chars().any(char::is_control) {
        return None;
    }
    let query = typed(c, cx);
    type_ahead(labels, from, &query)
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{move_in, step, type_ahead};
    use gpui_kit::SharedString;

    #[test]
    fn the_keys_step_through_a_row_and_come_round_only_when_asked() {
        assert_eq!(step(0, 4, "down", false, 2), Some(1));
        assert_eq!(step(3, 4, "down", false, 2), Some(3));
        assert_eq!(step(3, 4, "right", true, 2), Some(0));
        assert_eq!(step(0, 4, "left", true, 2), Some(3));
        assert_eq!(step(1, 4, "pagedown", false, 2), Some(3));
        assert_eq!(step(1, 4, "pageup", false, 2), Some(0));
        assert_eq!((step(2, 4, "home", false, 2), step(1, 4, "end", false, 2)), (Some(0), Some(3)));
        assert_eq!(step(9, 4, "up", false, 1), Some(2), "a cursor past the end starts from the last item");
        assert_eq!(step(0, 0, "down", false, 1), None);
        assert_eq!(step(0, 4, "x", false, 1), None);
    }

    #[test]
    fn a_menus_keys_skip_its_lines_and_disabled_rows() {
        let rows = [true, false, false, true, true, false];
        assert_eq!(move_in(&rows, 0, "down"), Some(3));
        assert_eq!(move_in(&rows, 4, "down"), Some(0), "past the last row it comes round");
        assert_eq!(move_in(&rows, 3, "up"), Some(0));
        assert_eq!(move_in(&rows, 0, "up"), Some(4));
        assert_eq!((move_in(&rows, 3, "home"), move_in(&rows, 0, "end")), (Some(0), Some(4)));
        assert_eq!(move_in(&[false, false], 0, "down"), None);
    }

    #[test]
    fn typing_finds_an_item_by_its_first_letters() {
        let labels: Vec<SharedString> = ["Draft", "Deleted", "Published", "draw"].into_iter().map(SharedString::from).collect();
        assert_eq!(type_ahead(&labels, 0, "d"), Some(1), "one letter goes to the next item with it");
        assert_eq!(type_ahead(&labels, 3, "d"), Some(0), "and comes round");
        assert_eq!(type_ahead(&labels, 0, "dd"), Some(1), "the same letter again goes on");
        assert_eq!(type_ahead(&labels, 0, "dra"), Some(0), "several letters start at the item itself");
        assert_eq!(type_ahead(&labels, 1, "draw"), Some(3));
        assert_eq!(type_ahead(&labels, 0, "z"), None);
        assert_eq!(type_ahead(&labels, 0, ""), None);
    }
}
