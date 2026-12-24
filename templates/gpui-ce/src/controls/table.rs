//! The table: rows and columns under a header that stays in sight while the rows scroll. A press on a column's header
//! (or Enter on it) sorts by that column, a second press the other way; the rows are selected with the mouse, or with
//! the arrows, Page Up and Page Down, Home and End while the body has the focus. The rows, the sort and the selected
//! row stay with the caller.

use std::cmp::Ordering;
use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use super::focus::{Reached, tab_stop};
use super::keys::step;
use super::{focus_of, scroll_of};
use crate::theme::{self, Palette};

/// A column: its title, a fixed width (logical px) or the room left, and whether its cells are figures (set at the
/// right, sorted as numbers).
#[derive(Clone)]
pub struct Column {
    pub title: SharedString,
    pub width: Option<f32>,
    pub numeric: bool,
}

impl Column {
    /// A column that takes the room the fixed ones leave.
    pub fn new(title: impl Into<SharedString>) -> Self {
        Self { title: title.into(), width: None, numeric: false }
    }

    pub fn width(mut self, px: f32) -> Self {
        self.width = Some(px);
        self
    }

    pub fn numeric(mut self) -> Self {
        self.numeric = true;
        self
    }
}

/// The column the rows are sorted by, and which way.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Sort {
    pub column: usize,
    pub ascending: bool,
}

impl Sort {
    /// The sort after a press on `column`'s header: the same column turns the other way, another starts ascending. Pure.
    pub fn pressed(current: Option<Sort>, column: usize) -> Sort {
        match current {
            Some(s) if s.column == column => Sort { column, ascending: !s.ascending },
            _ => Sort { column, ascending: true },
        }
    }
}

/// Two cells in the order of their column: as numbers when both read as one, else as words, case ignored. Pure.
fn compare(a: &str, b: &str) -> Ordering {
    let number = |s: &str| s.replace([' ', '\u{202f}', '\u{a0}'], "").replace(',', ".").parse::<f64>().ok();
    match (number(a), number(b)) {
        (Some(x), Some(y)) => x.partial_cmp(&y).unwrap_or(Ordering::Equal),
        _ => a.to_lowercase().cmp(&b.to_lowercase()),
    }
}

/// A cell sized as its column: its fixed width, or the room left; figures at the right.
fn sized<E: Styled>(c: &Column, e: E) -> E {
    let e = match c.width {
        Some(w) => e.w(px(w)).flex_shrink_0(),
        None => e.flex_1().min_w_0(),
    };
    if c.numeric { e.justify_end() } else { e }
}

/// The rows' indices in the order the sort shows them (the rows' own order without one). Pure.
pub fn sorted_order(rows: &[Vec<SharedString>], sort: Option<Sort>) -> Vec<usize> {
    let mut order: Vec<usize> = (0..rows.len()).collect();
    if let Some(s) = sort {
        let cell = |r: usize| rows[r].get(s.column).map(|c| c.as_ref()).unwrap_or("");
        order.sort_by(|a, b| {
            let o = compare(cell(*a), cell(*b));
            if s.ascending { o } else { o.reverse() }
        });
    }
    order
}

/// The table. `sort_by` gets the new sort after a press on a header; `select` the row chosen (its index in `rows`).
#[allow(clippy::too_many_arguments)]
pub fn table(
    id: &'static str,
    p: &Palette,
    columns: &[Column],
    rows: &[Vec<SharedString>],
    sort: Option<Sort>,
    selected: Option<usize>,
    sort_by: impl Fn(Sort, &mut Window, &mut App) + 'static,
    select: impl Fn(usize, &mut Window, &mut App) + 'static,
    window: &Window,
    cx: &mut App,
) -> AnyElement {
    let focus = focus_of(id, cx);
    let scroll = scroll_of(id, cx);
    let focused = focus.is_focused(window);
    let order = sorted_order(rows, sort);
    let (sort_by, select) = (Rc::new(sort_by), Rc::new(select));
    let (wash, hover, ring, head) = (p.accent.opacity(theme::CHOSEN), p.hover, focus_ring(p), p.secondary_bg);
    let header = h_flex()
        .id((id, usize::MAX))
        .role(Role::Row)
        .w_full()
        .flex_shrink_0()
        .px_1()
        .bg(head)
        .border_b_1()
        .border_color(p.divider)
        .children(columns.iter().enumerate().map(|(c, col)| {
            let on = sort.filter(|s| s.column == c);
            let sort_by = sort_by.clone();
            let face = h_flex()
                .id((id, c))
                .role(Role::ColumnHeader)
                .aria_label(col.title.clone())
                .h(px(30.))
                .px_2()
                .gap_1()
                .items_center()
                .rounded(px(5.))
                .border_1()
                .border_color(transparent_black())
                .text_xs()
                .font_weight(FontWeight::MEDIUM)
                .text_color(if on.is_some() { p.text } else { p.text_secondary })
                .cursor_pointer()
                .hover(move |s| s.bg(hover))
                .focus_visible(move |s| s.border_color(ring))
                .child(div().truncate().child(col.title.clone()))
                .children(on.map(|s| Icon::new(if s.ascending { L::ArrowUp } else { L::ArrowDown }).size(px(12.)).flex_shrink_0()))
                .on_click(move |_, window, cx| sort_by(Sort::pressed(sort, c), window, cx));
            tab_stop(sized(col, face))
        }));
    let len = order.len();
    let keys = {
        let (order, select, scroll) = (order.clone(), select.clone(), scroll.clone());
        move |ev: &KeyDownEvent, window: &mut Window, cx: &mut App| {
            if ev.keystroke.modifiers.modified() {
                return;
            }
            let at = selected.and_then(|r| order.iter().position(|o| *o == r)).unwrap_or(0);
            let to = if selected.is_none() && matches!(ev.keystroke.key.as_str(), "down" | "up") { Some(0) } else { step(at, len, ev.keystroke.key.as_str(), false, 6) };
            if let Some(to) = to {
                scroll.scroll_to_item(to);
                select(order[to], window, cx);
                cx.stop_propagation();
            }
        }
    };
    let body = v_flex()
        .id((id, usize::MAX - 1))
        .stop(id, &focus)
        .w_full()
        .max_h(px(200.))
        .overflow_y_scroll()
        .track_scroll(&scroll)
        .p_1()
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(ring))
        .on_key_down(keys)
        .children(order.iter().enumerate().map(|(at, &r)| {
            let on = selected == Some(r);
            let select = select.clone();
            h_flex()
                .id((id, r))
                .role(Role::Row)
                .aria_selected(on)
                .aria_row_index(at + 2)
                .flex_shrink_0()
                .h(theme::row_h())
                .rounded(px(5.))
                .text_sm()
                .cursor_pointer()
                .when(on, |d| d.bg(wash))
                .when(!on, |d| d.hover(move |s| s.bg(hover)))
                .when(on && focused, |d| d.aria_active_descendant())
                .children(columns.iter().enumerate().map(|(c, col)| {
                    let text = rows[r].get(c).cloned().unwrap_or_default();
                    sized(col, h_flex().h_full().px_2().items_center().child(div().truncate().child(text)))
                }))
                .on_click(move |_, window, cx| select(r, window, cx))
        }));
    v_flex()
        .id(id)
        .role(Role::Table)
        .aria_row_count(len + 1)
        .aria_column_count(columns.len())
        .w_full()
        .overflow_hidden()
        .rounded(theme::radius_sm())
        .rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .border_1()
        .border_color(p.field_edge)
        .child(header)
        .child(body)
        .into_any_element()
}

#[cfg(test)]
mod tests {
    use super::{Sort, sorted_order};
    use gpui_kit::SharedString;

    fn rows(cells: &[[&'static str; 2]]) -> Vec<Vec<SharedString>> {
        cells.iter().map(|r| r.iter().map(|c| SharedString::from(*c)).collect()).collect()
    }

    #[test]
    fn a_press_on_a_header_sorts_then_turns_the_other_way() {
        let first = Sort::pressed(None, 1);
        assert_eq!(first, Sort { column: 1, ascending: true });
        assert_eq!(Sort::pressed(Some(first), 1), Sort { column: 1, ascending: false });
        assert_eq!(Sort::pressed(Some(first), 0), Sort { column: 0, ascending: true });
    }

    #[test]
    fn figures_sort_as_numbers_and_words_without_case() {
        let r = rows(&[["beta", "120"], ["Alpha", "9"], ["gamma", "1 040"]]);
        assert_eq!(sorted_order(&r, None), [0, 1, 2]);
        assert_eq!(sorted_order(&r, Some(Sort { column: 0, ascending: true })), [1, 0, 2]);
        assert_eq!(sorted_order(&r, Some(Sort { column: 1, ascending: true })), [1, 0, 2]);
        assert_eq!(sorted_order(&r, Some(Sort { column: 1, ascending: false })), [2, 0, 1]);
    }
}
