//! The keys that move a choice among items: shared by the radio group, the tabs and the list.

/// Where a key moves a choice among `count` items: the arrows by one (left and up back, right and down on), Home and
/// End to the ends, Page Up and Page Down by ten. With `wrap`, an arrow at an end goes round to the other. Pure.
pub(super) fn step_key(current: usize, count: usize, key: &str, wrap: bool) -> Option<usize> {
    let last = count.checked_sub(1)?;
    let current = current.min(last);
    Some(match key {
        "left" | "up" if wrap && current == 0 => last,
        "right" | "down" if wrap && current == last => 0,
        "left" | "up" => current.saturating_sub(1),
        "right" | "down" => (current + 1).min(last),
        "pageup" => current.saturating_sub(10),
        "pagedown" => (current + 10).min(last),
        "home" => 0,
        "end" => last,
        _ => return None,
    })
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::step_key;

    #[test]
    fn the_arrows_move_a_choice_and_wrap_only_when_asked() {
        assert_eq!(step_key(0, 3, "right", true), Some(1));
        assert_eq!(step_key(2, 3, "right", true), Some(0), "tabs and radios go round");
        assert_eq!(step_key(0, 3, "left", true), Some(2));
        assert_eq!(step_key(2, 3, "down", false), Some(2), "a list stops at its end");
        assert_eq!(step_key(1, 30, "pagedown", false), Some(11));
        assert_eq!(step_key(5, 30, "end", false), Some(29));
        assert_eq!(step_key(5, 30, "home", false), Some(0));
        assert_eq!(step_key(0, 0, "down", false), None);
        assert_eq!(step_key(0, 3, "x", false), None);
    }
}
