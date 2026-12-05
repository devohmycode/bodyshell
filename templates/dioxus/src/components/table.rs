//! A table of rows under a header that stays in sight while the rows scroll. A sortable column sorts from its header
//! button (again to turn the order round); a click chooses a row, a double click opens it. Tab reaches the table, then
//! the up and down arrows, Home, End, Page Up and Page Down move the chosen row, and Enter opens it. The chosen row is
//! announced through `aria-activedescendant`. The rows stay in the caller's order: the table only shows them sorted.

use std::cmp::Ordering;

use dioxus::prelude::*;

use super::keys::step;
use super::{Icon, IconName, use_id};

/// A column: its header, whether its header sorts it, and whether its cells are numbers (aligned right and sorted as
/// numbers).
#[derive(Clone, PartialEq, Debug)]
pub struct Column {
    pub label: String,
    pub sortable: bool,
    pub numeric: bool,
}

impl Column {
    pub fn new(label: impl Into<String>) -> Self {
        Column { label: label.into(), sortable: true, numeric: false }
    }

    /// Cells that are numbers: aligned right, sorted as numbers.
    pub fn numeric(mut self) -> Self {
        self.numeric = true;
        self
    }

    /// A column its header does not sort.
    pub fn fixed(mut self) -> Self {
        self.sortable = false;
        self
    }
}

/// The order after a click on the header of `column`: by that column, ascending, or the other way round when it
/// already sorts the table. `sort` is `(column, ascending)`. Pure.
pub fn next_sort(sort: Option<(usize, bool)>, column: usize) -> Option<(usize, bool)> {
    match sort {
        Some((c, ascending)) if c == column => Some((column, !ascending)),
        _ => Some((column, true)),
    }
}

/// A cell read as a number: its digits, sign and decimal point (`"1 204"`, `"3.5 MB"`).
fn number(cell: &str) -> Option<f64> {
    let kept: String = cell.chars().filter(|c| c.is_ascii_digit() || *c == '.' || *c == '-').collect();
    kept.parse().ok()
}

/// The rows' indexes in the order shown. Pure.
pub fn sorted_rows(rows: &[Vec<String>], columns: &[Column], sort: Option<(usize, bool)>) -> Vec<usize> {
    let mut order: Vec<usize> = (0..rows.len()).collect();
    let Some((column, ascending)) = sort else { return order };
    let numeric = columns.get(column).is_some_and(|c| c.numeric);
    let cell = |row: usize| rows[row].get(column).map(String::as_str).unwrap_or("");
    order.sort_by(|&a, &b| {
        let by = if numeric {
            number(cell(a)).partial_cmp(&number(cell(b))).unwrap_or(Ordering::Equal)
        } else {
            cell(a).to_lowercase().cmp(&cell(b).to_lowercase())
        };
        if ascending { by } else { by.reverse() }
    });
    order
}

/// `selected` is the chosen row (its index in `rows`); `sort` is `(column, ascending)`. `height` is the most the
/// table takes, in pixels, before its rows scroll.
#[component]
pub fn Table(
    #[props(into)] label: String,
    columns: Vec<Column>,
    rows: Vec<Vec<String>>,
    sort: Option<(usize, bool)>,
    selected: Option<usize>,
    #[props(default = 260)] height: u32,
    onsort: EventHandler<usize>,
    onselect: EventHandler<usize>,
    onopen: Option<EventHandler<usize>>,
) -> Element {
    let id = use_id("table");
    let order = sorted_rows(&rows, &columns, sort);
    let count = order.len();
    let at = selected.and_then(|row| order.iter().position(|&r| r == row));

    // the chosen row stays in sight as it moves
    let row_id = id.clone();
    use_effect(use_reactive!(|selected| {
        if let Some(row) = selected {
            document::eval(&format!("document.getElementById('{row_id}-row-{row}')?.scrollIntoView({{ block: 'nearest' }});"));
        }
    }));

    let keys_order = order.clone();
    rsx! {
        div { class: "table-wrap", style: "max-height: {height}px;",
            table {
                class: "table",
                role: "grid",
                tabindex: "0",
                aria_label: "{label}",
                aria_readonly: "true",
                aria_rowcount: "{count + 1}",
                aria_activedescendant: selected.map(|row| format!("{id}-row-{row}")),
                onkeydown: move |e| {
                    let key = e.key();
                    if key == Key::Enter {
                        if let (Some(onopen), Some(row)) = (onopen, selected) {
                            e.prevent_default();
                            onopen.call(row);
                        }
                        return;
                    }
                    let next = match at {
                        Some(at) => step(&key, at, count, false),
                        // (with no row chosen, the first key that moves chooses the first or the last row)
                        None if matches!(key, Key::End) => count.checked_sub(1),
                        None => step(&key, 0, count, false).map(|_| 0),
                    };
                    if let Some(next) = next {
                        e.prevent_default();
                        onselect.call(keys_order[next]);
                    }
                },
                thead {
                    tr {
                        for (c , column) in columns.iter().enumerate() {
                            th {
                                key: "{c}",
                                scope: "col",
                                class: if column.numeric { "table__head table__head--numeric" } else { "table__head" },
                                aria_sort: match sort {
                                    Some((s, true)) if s == c => Some("ascending"),
                                    Some((s, false)) if s == c => Some("descending"),
                                    _ if column.sortable => Some("none"),
                                    _ => None,
                                },
                                if column.sortable {
                                    button {
                                        r#type: "button",
                                        class: "table__sort",
                                        onclick: move |_| onsort.call(c),
                                        span { "{column.label}" }
                                        Icon {
                                            name: match sort {
                                                Some((s, true)) if s == c => IconName::ArrowUp,
                                                Some((s, false)) if s == c => IconName::ArrowDown,
                                                _ => IconName::ArrowUpDown,
                                            },
                                            size: 14,
                                        }
                                    }
                                } else {
                                    span { class: "table__label", "{column.label}" }
                                }
                            }
                        }
                    }
                }
                tbody {
                    for row in order.iter().copied() {
                        tr {
                            key: "{row}",
                            id: "{id}-row-{row}",
                            class: "table__row",
                            aria_selected: selected == Some(row),
                            onclick: move |_| onselect.call(row),
                            ondoubleclick: move |_| {
                                if let Some(onopen) = onopen {
                                    onopen.call(row);
                                }
                            },
                            for (c , cell) in rows[row].iter().enumerate() {
                                td {
                                    key: "{c}",
                                    class: if columns.get(c).is_some_and(|col| col.numeric) { "table__cell table__cell--numeric" } else { "table__cell" },
                                    "{cell}"
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rows() -> Vec<Vec<String>> {
        [["notes.md", "12"], ["Archive.zip", "1 204"], ["budget.xlsx", "96"]]
            .iter()
            .map(|r| r.iter().map(|c| c.to_string()).collect())
            .collect()
    }

    #[test]
    fn a_column_sorts_as_text_or_as_numbers_either_way() {
        let columns = vec![Column::new("Name"), Column::new("Size").numeric()];
        assert_eq!(sorted_rows(&rows(), &columns, None), [0, 1, 2]);
        assert_eq!(sorted_rows(&rows(), &columns, Some((0, true))), [1, 2, 0]);
        assert_eq!(sorted_rows(&rows(), &columns, Some((0, false))), [0, 2, 1]);
        assert_eq!(sorted_rows(&rows(), &columns, Some((1, true))), [0, 2, 1]);
        assert_eq!(sorted_rows(&rows(), &columns, Some((1, false))), [1, 2, 0]);
    }

    #[test]
    fn a_header_sorts_then_turns_the_order_round() {
        assert_eq!(next_sort(None, 1), Some((1, true)));
        assert_eq!(next_sort(Some((1, true)), 1), Some((1, false)));
        assert_eq!(next_sort(Some((1, false)), 1), Some((1, true)));
        assert_eq!(next_sort(Some((1, false)), 0), Some((0, true)));
    }
}
