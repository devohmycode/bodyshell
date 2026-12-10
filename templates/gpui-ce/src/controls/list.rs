//! The list: items in a framed column, one or several selected. The arrows, Page Up and Page Down, Home and End move
//! the cursor and select there (Shift extends the run, Ctrl moves without selecting, Ctrl+Space adds or removes, Ctrl+A
//! selects all); typing the first letters jumps to the next item that starts with them. Enter or a double click opens
//! the item. The selection wears the accent, the cursor a ring while the list has the focus. The list is one stop of
//! the Tab key; what is selected stays with the caller ([`Selection`]).

use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use super::keys::{step, type_ahead, typed};
use super::{focus_of, scroll_of};
use crate::theme::{self, Palette};

/// One item: its words, an optional icon before them and an optional detail at the end.
#[derive(Clone)]
pub struct ListRow {
    pub label: SharedString,
    pub icon: Option<L>,
    pub detail: Option<SharedString>,
}

impl ListRow {
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self { label: label.into(), icon: None, detail: None }
    }

    pub fn icon(mut self, icon: L) -> Self {
        self.icon = Some(icon);
        self
    }

    pub fn detail(mut self, detail: impl Into<SharedString>) -> Self {
        self.detail = Some(detail.into());
        self
    }
}

/// Which items of a list are selected (in order), where the keyboard's cursor is, and where a Shift run starts.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Selection {
    pub selected: Vec<usize>,
    pub cursor: usize,
    anchor: usize,
}

impl Selection {
    /// One item selected, the cursor on it.
    pub fn single(i: usize) -> Self {
        Self { selected: vec![i], cursor: i, anchor: i }
    }

    pub fn is_selected(&self, i: usize) -> bool {
        self.selected.contains(&i)
    }

    fn select_run(&mut self, to: usize) {
        let (a, b) = if self.anchor <= to { (self.anchor, to) } else { (to, self.anchor) };
        self.selected = (a..=b).collect();
        self.cursor = to;
    }

    /// A click on item `i`: alone, it selects the item; with Ctrl it adds or removes it, with Shift it selects the run
    /// from the last item clicked (both only where several may be selected). Pure.
    pub fn click(&mut self, i: usize, ctrl: bool, shift: bool, multi: bool) {
        if multi && shift {
            self.select_run(i);
            return;
        }
        if multi && ctrl {
            match self.selected.iter().position(|s| *s == i) {
                Some(at) => {
                    self.selected.remove(at);
                }
                None => {
                    self.selected.push(i);
                    self.selected.sort_unstable();
                }
            }
        } else {
            self.selected = vec![i];
        }
        self.cursor = i;
        self.anchor = i;
    }

    /// A key on a list of `len` items, `page` of them in sight. Whether the key was the list's. Pure.
    pub fn key(&mut self, key: &str, ctrl: bool, shift: bool, len: usize, multi: bool, page: usize) -> bool {
        if len == 0 {
            return false;
        }
        if key == "a" && ctrl {
            if multi {
                self.selected = (0..len).collect();
            }
            return multi;
        }
        if key == "space" {
            if multi && ctrl {
                self.click(self.cursor.min(len - 1), true, false, true);
            } else {
                self.click(self.cursor.min(len - 1), false, false, multi);
            }
            return true;
        }
        let Some(to) = step(self.cursor, len, key, false, page) else { return false };
        if multi && shift {
            self.select_run(to);
        } else if multi && ctrl {
            self.cursor = to;
        } else {
            self.click(to, false, false, multi);
        }
        true
    }
}

/// The list. `change` gets the new selection after a click or a key, `open` the item opened (Enter, a double click).
#[allow(clippy::too_many_arguments)]
pub fn list(
    id: &'static str,
    p: &Palette,
    rows: &[ListRow],
    selection: &Selection,
    multi: bool,
    change: impl Fn(Selection, &mut Window, &mut App) + 'static,
    open: impl Fn(usize, &mut Window, &mut App) + 'static,
    window: &Window,
    cx: &mut App,
) -> AnyElement {
    let focus = focus_of(id, cx);
    let scroll = scroll_of(id, cx);
    let focused = focus.is_focused(window);
    let (change, open) = (Rc::new(change), Rc::new(open));
    let labels: Rc<Vec<SharedString>> = Rc::new(rows.iter().map(|r| r.label.clone()).collect());
    let len = rows.len();
    let (wash, hover, ring, cursor_ring) = (p.accent.opacity(0.18), p.hover, focus_ring(p), p.selection_border);
    let keys = {
        let (selection, change, open, labels, scroll) = (selection.clone(), change.clone(), open.clone(), labels.clone(), scroll.clone());
        move |ev: &KeyDownEvent, window: &mut Window, cx: &mut App| {
            let k = &ev.keystroke;
            if k.key == "enter" && !k.modifiers.modified() {
                if len > 0 {
                    open(selection.cursor.min(len - 1), window, cx);
                }
                cx.stop_propagation();
                return;
            }
            let mut next = selection.clone();
            let used = next.key(k.key.as_str(), k.modifiers.control || k.modifiers.platform, k.modifiers.shift, len, multi, 6);
            let used = used
                || match k.key_char.as_deref().filter(|c| !k.modifiers.control && !k.modifiers.alt && c.chars().all(|c| !c.is_control()) && k.key != "space") {
                    Some(c) => {
                        let query = typed(c, cx);
                        match type_ahead(&labels, selection.cursor, &query) {
                            Some(i) => {
                                next.click(i, false, false, false);
                                true
                            }
                            None => false,
                        }
                    }
                    None => false,
                };
            if used {
                scroll.scroll_to_item(next.cursor);
                change(next, window, cx);
                cx.stop_propagation();
            }
        }
    };
    v_flex()
        .id(id)
        .track_focus(&focus)
        .tab_index(0)
        .role(Role::ListBox)
        .w_full()
        .max_h(px(220.))
        .overflow_y_scroll()
        .track_scroll(&scroll)
        .p_1()
        .gap(px(2.))
        .rounded(theme::radius_sm())
        .rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .border_1()
        .border_color(p.field_edge)
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(keys)
        .children(rows.iter().enumerate().map(|(i, row)| {
            let on = selection.is_selected(i);
            let here = focused && i == selection.cursor;
            let (selection, change, open) = (selection.clone(), change.clone(), open.clone());
            h_flex()
                .id((id, i))
                .role(Role::ListBoxOption)
                .aria_selected(on)
                .aria_label(row.label.clone())
                .aria_position_in_set(i + 1)
                .aria_size_of_set(len)
                .flex_shrink_0()
                .h(theme::row_h())
                .px_2()
                .gap_2()
                .rounded(px(5.))
                .text_sm()
                .cursor_pointer()
                .border_1()
                .border_color(if here { cursor_ring } else { transparent_black() })
                .when(on, |d| d.bg(wash))
                .when(!on, |d| d.hover(move |s| s.bg(hover)))
                .when(here, |d| d.aria_active_descendant())
                .children(row.icon.map(|icon| Icon::new(icon).size(px(15.)).flex_shrink_0().text_color(if on { p.accent } else { p.text_secondary })))
                .child(div().flex_1().min_w_0().truncate().child(row.label.clone()))
                .children(row.detail.clone().map(|d| div().text_xs().text_color(p.text_secondary).whitespace_nowrap().child(d)))
                .on_click(move |ev: &ClickEvent, window, cx| {
                    if ev.click_count() >= 2 {
                        open(i, window, cx);
                        return;
                    }
                    let m = ev.modifiers();
                    let mut next = selection.clone();
                    next.click(i, m.control || m.platform, m.shift, multi);
                    change(next, window, cx);
                })
        }))
        .into_any_element()
}

#[cfg(test)]
mod tests {
    use super::Selection;

    #[test]
    fn a_click_selects_one_ctrl_adds_shift_selects_a_run() {
        let mut s = Selection::single(1);
        s.click(3, true, false, true);
        assert_eq!(s.selected, [1, 3]);
        s.click(1, true, false, true);
        assert_eq!(s.selected, [3], "Ctrl on a selected item takes it away");
        s.click(6, false, true, true);
        assert_eq!(s.selected, [1, 2, 3, 4, 5, 6], "Shift selects from the last item clicked");
        s.click(2, false, false, true);
        assert_eq!(s.selected, [2]);
        let mut one = Selection::single(0);
        one.click(4, true, true, false);
        assert_eq!(one.selected, [4], "a list of one choice ignores Ctrl and Shift");
    }

    #[test]
    fn the_keys_move_and_select_within_the_list() {
        let mut s = Selection::single(0);
        assert!(s.key("down", false, false, 5, true, 3));
        assert_eq!((s.selected.clone(), s.cursor), (vec![1], 1));
        assert!(s.key("end", false, true, 5, true, 3));
        assert_eq!(s.selected, [1, 2, 3, 4], "Shift+End extends the run");
        assert!(s.key("home", true, false, 5, true, 3));
        assert_eq!((s.selected.clone(), s.cursor), (vec![1, 2, 3, 4], 0), "Ctrl moves the cursor alone");
        assert!(s.key("space", true, false, 5, true, 3));
        assert_eq!(s.selected, [0, 1, 2, 3, 4]);
        assert!(s.key("pagedown", false, false, 5, true, 3));
        assert_eq!(s.selected, [3]);
        assert!(s.key("up", false, false, 5, false, 3));
        assert_eq!(s.selected, [2]);
        assert!(!s.key("x", false, false, 5, true, 3));
        assert!(!Selection::default().key("down", false, false, 0, true, 3), "an empty list takes no key");
    }

    #[test]
    fn ctrl_a_selects_all_only_where_several_may_be() {
        let mut s = Selection::single(2);
        assert!(s.key("a", true, false, 4, true, 3));
        assert_eq!(s.selected, [0, 1, 2, 3]);
        let mut one = Selection::single(2);
        assert!(!one.key("a", true, false, 4, false, 3));
        assert_eq!(one.selected, [2]);
    }
}
