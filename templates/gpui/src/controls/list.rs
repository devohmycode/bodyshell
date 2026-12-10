//! The list: rows, one or several selected, that the keys move in.

use std::collections::BTreeSet;
use std::rc::Rc;
use std::time::{Duration, Instant};

use gpui_kit::component::v_flex;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use super::keys::step_key;
use super::{focus_of, scroll_of};
use crate::theme::{self, Palette};

/// What a [`list`] has selected, and its cursor: the row the keys move from. Kept by the caller.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct ListSelection {
    pub selected: BTreeSet<usize>,
    pub cursor: usize,
    /// Where a range chosen with Shift starts.
    anchor: usize,
    /// The letters typed in a row, to go to the row that starts with them.
    typed: String,
    typed_at: Option<Instant>,
}

/// What a key or a press did to a list.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ListOutcome {
    Nothing,
    Changed,
    /// Enter or a double press: open this row.
    Open(usize),
}

/// How long the letters typed in a row keep adding up.
const TYPE_AHEAD: Duration = Duration::from_millis(900);

impl ListSelection {
    /// Only row `i` selected, the cursor on it.
    pub fn single(i: usize) -> Self {
        Self { selected: BTreeSet::from([i]), cursor: i, anchor: i, ..Default::default() }
    }

    fn select_range(&mut self, to: usize) {
        let (a, b) = (self.anchor.min(to), self.anchor.max(to));
        self.selected = (a..=b).collect();
    }

    /// A press on row `i`: alone, it selects only that row; with Ctrl (Cmd on macOS) it adds or takes away the row;
    /// with Shift it selects the rows from the last one pressed.
    pub fn press(&mut self, i: usize, ctrl: bool, shift: bool) {
        self.cursor = i;
        if shift {
            self.select_range(i);
        } else if ctrl {
            if !self.selected.remove(&i) {
                self.selected.insert(i);
            }
            self.anchor = i;
        } else {
            *self = Self::single(i);
        }
    }

    /// A key while the list has the focus: the arrows, Page Up and Down, Home and End move the cursor and select its
    /// row (with Shift, the rows from the anchor; with Ctrl, the cursor moves alone and Space adds its row); Ctrl+A
    /// selects all; Enter opens; letters go to the next row whose text starts with them. `labels` are the rows' texts.
    pub fn key(&mut self, key: &str, typed: Option<&str>, ctrl: bool, shift: bool, labels: &[SharedString], now: Instant) -> ListOutcome {
        let count = labels.len();
        if count == 0 {
            return ListOutcome::Nothing;
        }
        let before = self.clone();
        if let Some(to) = step_key(self.cursor, count, key, false) {
            self.cursor = to;
            if shift {
                self.select_range(to);
            } else if !ctrl {
                *self = Self::single(to);
            }
        } else if key == "enter" {
            return ListOutcome::Open(self.cursor.min(count - 1));
        } else if key == "space" && ctrl {
            self.press(self.cursor, true, false);
        } else if key == "space" {
            *self = Self::single(self.cursor);
        } else if key == "a" && ctrl {
            self.selected = (0..count).collect();
        } else if let Some(text) = typed.filter(|t| !ctrl && t.chars().all(|c| !c.is_control()) && !t.trim().is_empty()) {
            let fresh = self.typed_at.is_none_or(|at| now.duration_since(at) > TYPE_AHEAD);
            if fresh {
                self.typed.clear();
            }
            self.typed.push_str(&text.to_lowercase());
            self.typed_at = Some(now);
            // a first letter looks from the row after the cursor (pressing it again goes on to the next such row);
            // more letters keep the row they already matched when it still does
            let start = if self.typed.chars().count() == 1 { self.cursor + 1 } else { self.cursor };
            let found = (0..count).map(|k| (start + k) % count).find(|&i| labels[i].to_lowercase().starts_with(&self.typed));
            if let Some(i) = found {
                let typed = std::mem::take(&mut self.typed);
                *self = Self { typed, typed_at: self.typed_at, ..Self::single(i) };
            }
        } else {
            return ListOutcome::Nothing;
        }
        // (the letters typed are kept even when no row starts with them: only a move of the cursor or the selection counts)
        if (&self.selected, self.cursor) == (&before.selected, before.cursor) { ListOutcome::Nothing } else { ListOutcome::Changed }
    }
}

/// A list of rows, one or several selected (in the accent, as the navigation pane marks its page). It is one stop for
/// Tab: the keys of [`ListSelection::key`] move in it, a press selects (Ctrl and Shift add), Enter or a double press
/// opens a row. `change` gets the new selection, `open` the row to open.
#[allow(clippy::too_many_arguments)]
pub fn list(
    id: &'static str,
    p: &Palette,
    name: impl Into<SharedString>,
    labels: Vec<SharedString>,
    sel: &ListSelection,
    change: impl Fn(ListSelection, &mut Window, &mut App) + 'static,
    open: impl Fn(usize, &mut Window, &mut App) + 'static,
    window: &Window,
    cx: &mut App,
) -> AnyElement {
    let focus = focus_of(id, cx);
    let scroll = scroll_of(id, cx);
    let focused = focus.is_focused(window);
    let (change, open) = (Rc::new(change), Rc::new(open));
    let labels: Rc<[SharedString]> = labels.into();
    let (hover, selection, ring, cursor_ring) = (p.hover, p.selection, focus_ring(p), p.selection_border);
    let rows = labels.iter().enumerate().map(|(i, label)| {
        let on = sel.selected.contains(&i);
        let at_cursor = i == sel.cursor;
        let (change, open, focus, base) = (change.clone(), open.clone(), focus.clone(), sel.clone());
        div()
            .id((id, i))
            .role(Role::ListBoxOption)
            .aria_label(label.clone())
            .aria_selected(on)
            .when(at_cursor, |d| d.aria_active_descendant())
            .relative()
            .flex_shrink_0()
            .h(theme::ROW_H)
            .px_3()
            .flex()
            .items_center()
            .rounded(theme::RADIUS_SM)
            .border_1()
            .border_color(if at_cursor && focused { cursor_ring } else { transparent_black() })
            .text_sm()
            .cursor_pointer()
            .when(on, |d| d.bg(selection))
            .hover(move |s| s.bg(hover))
            .child(theme::selection_pill(p, on))
            .child(label.clone())
            .on_click(move |e, window, cx| {
                window.focus(&focus, cx);
                if e.click_count() >= 2 {
                    open(i, window, cx);
                    return;
                }
                let mut next = base.clone();
                let m = e.modifiers();
                next.press(i, m.secondary(cx), m.shift);
                change(next, window, cx);
            })
    });
    let rows: Vec<_> = rows.collect();
    let (key_sel, key_labels, key_scroll) = (sel.clone(), labels.clone(), scroll.clone());
    v_flex()
        .id(id)
        .role(Role::ListBox)
        .aria_label(name)
        .track_focus(&focus)
        .track_scroll(&scroll)
        .overflow_y_scroll()
        .w_full()
        .max_h(px(220.))
        .p_1()
        .gap_0p5()
        .rounded(theme::RADIUS)
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.border)
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            let k = &ev.keystroke;
            let mut next = key_sel.clone();
            match next.key(k.key.as_str(), k.key_char.as_deref(), k.modifiers.secondary(cx), k.modifiers.shift, &key_labels, Instant::now()) {
                ListOutcome::Nothing => return,
                ListOutcome::Open(i) => open(i, window, cx),
                ListOutcome::Changed => {
                    key_scroll.scroll_to_item(next.cursor);
                    change(next, window, cx);
                }
            }
            cx.stop_propagation();
        })
        .children(rows)
        .into_any_element()
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{ListOutcome, ListSelection};
    use gpui_kit::SharedString;
    use std::collections::BTreeSet;
    use std::time::{Duration, Instant};

    fn labels() -> Vec<SharedString> {
        ["Apple", "Banana", "Blueberry", "Cherry", "Date"].into_iter().map(SharedString::from).collect()
    }

    #[test]
    fn a_list_moves_selects_and_opens_with_the_keys() {
        let (l, now) = (labels(), Instant::now());
        let mut s = ListSelection::single(0);
        assert_eq!(s.key("down", None, false, false, &l, now), ListOutcome::Changed);
        assert_eq!((s.cursor, s.selected.clone()), (1, BTreeSet::from([1])));
        assert_eq!(s.key("down", None, false, true, &l, now), ListOutcome::Changed, "Shift widens the selection");
        assert_eq!(s.selected, BTreeSet::from([1, 2]));
        s.key("end", None, true, false, &l, now);
        assert_eq!((s.cursor, s.selected.clone()), (4, BTreeSet::from([1, 2])), "Ctrl moves the cursor alone");
        s.key("space", None, true, false, &l, now);
        assert_eq!(s.selected, BTreeSet::from([1, 2, 4]), "Ctrl+Space adds the cursor's row");
        assert_eq!(s.key("enter", None, false, false, &l, now), ListOutcome::Open(4));
        s.key("a", Some("a"), true, false, &l, now);
        assert_eq!(s.selected.len(), 5, "Ctrl+A selects all");
        assert_eq!(s.key("up", None, false, false, &[], now), ListOutcome::Nothing, "an empty list has nothing to move");
    }

    #[test]
    fn typing_goes_to_the_row_that_starts_with_the_letters() {
        let (l, now) = (labels(), Instant::now());
        let mut s = ListSelection::single(0);
        s.key("b", Some("b"), false, false, &l, now);
        assert_eq!(s.cursor, 1);
        s.key("b", Some("b"), false, false, &l, now + Duration::from_secs(2));
        assert_eq!(s.cursor, 2, "the same letter again, later, goes on to the next row with it");
        s.key("c", Some("c"), false, false, &l, now + Duration::from_secs(4));
        s.key("h", Some("h"), false, false, &l, now + Duration::from_millis(4100));
        assert_eq!(s.cursor, 3, "\"ch\" typed in a row stays on Cherry");
        assert_eq!(s.key("z", Some("z"), false, false, &l, now + Duration::from_secs(9)), ListOutcome::Nothing);
    }

    #[test]
    fn a_press_selects_one_row_ctrl_adds_and_shift_takes_a_range() {
        let mut s = ListSelection::single(1);
        s.press(3, false, true);
        assert_eq!(s.selected, BTreeSet::from([1, 2, 3]));
        s.press(0, true, false);
        assert_eq!(s.selected, BTreeSet::from([0, 1, 2, 3]));
        s.press(2, true, false);
        assert_eq!(s.selected, BTreeSet::from([0, 1, 3]));
        s.press(4, false, false);
        assert_eq!(s.selected, BTreeSet::from([4]));
    }
}
