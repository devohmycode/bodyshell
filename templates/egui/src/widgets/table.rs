//! A table: rows and columns under a header that stays in sight, sorted by a column, one row selected.

use std::cmp::Ordering;

use eframe::egui::accesskit::SortDirection;
use eframe::egui::{
    self, Align, EventFilter, Key, Layout, RichText, Role, Sense, Shape, Stroke, StrokeKind, Ui, WidgetInfo, vec2,
};
use egui_extras::{Column, TableBuilder};

use crate::theme::{CONTROL_H, Look, RADIUS_SM, ROW_H};

/// How the rows of a table are sorted: by which column, and which way.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Sort {
    pub column: usize,
    pub descending: bool,
}

/// What a table keeps between two frames: its sort, and its selected row (its place in `rows`, whatever the sort).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct TableState {
    pub sort: Option<Sort>,
    pub selected: Option<usize>,
}

/// A table: egui_extras' `TableBuilder`, the columns named in a header that stays in sight while the rows scroll.
/// `name` is what assistive technology calls the table. Returns whether another row was just selected.
///
/// A click on a column's name, or Enter on it, sorts the rows by that column (numbers as numbers), then the other
/// way. A click selects a row; once the rows have the focus (Tab reaches them after the header, as one stop), the
/// arrows, Home and End move the selection.
pub fn table(
    ui: &mut Ui,
    look: &Look,
    name: &str,
    columns: &[&str],
    rows: &[Vec<String>],
    state: &mut TableState,
) -> bool {
    let before = state.selected;
    let mut order: Vec<usize> = (0..rows.len()).collect();
    if let Some(sort) = state.sort {
        order.sort_by(|a, b| {
            let order = compare_cells(&rows[*a][sort.column], &rows[*b][sort.column]);
            if sort.descending { order.reverse() } else { order }
        });
    }
    // the rows are one stop of Tab, which keeps the up and down arrows for the selection
    let rows_id = ui.scope_id().with(("table rows", name));
    let mut scroll_to = None;
    if ui.memory(|m| m.has_focus(rows_id)) && !order.is_empty() {
        let arrows = EventFilter { vertical_arrows: true, ..Default::default() };
        ui.memory_mut(|m| m.set_focus_lock_filter(rows_id, arrows));
        let at = state.selected.and_then(|s| order.iter().position(|row| *row == s));
        let last = order.len() - 1;
        let to = ui.input(|i| {
            if i.key_pressed(Key::ArrowUp) {
                Some(at.map_or(0, |at| at.saturating_sub(1)))
            } else if i.key_pressed(Key::ArrowDown) {
                Some(at.map_or(0, |at| (at + 1).min(last)))
            } else if i.key_pressed(Key::Home) {
                Some(0)
            } else if i.key_pressed(Key::End) {
                Some(last)
            } else {
                None
            }
        });
        if let Some(to) = to {
            state.selected = Some(order[to]);
            scroll_to = Some(to);
        }
    }

    let mut builder = TableBuilder::new(ui)
        .id_salt(name)
        // (rows answer the mouse; the keyboard reaches them as a whole, below)
        .sense(Sense::CLICK)
        .max_scroll_height(220.0)
        // (the keys move the selection a row at a time: the rows follow at once)
        .animate_scrolling(false)
        .cell_layout(Layout::left_to_right(Align::Center))
        .columns(Column::remainder().at_least(72.0), columns.len());
    if let Some(row) = scroll_to {
        builder = builder.scroll_to_row(row, None);
    }
    let mut clicked = false;
    let body = builder
        .header(CONTROL_H, |mut header| {
            for (i, column) in columns.iter().enumerate() {
                header.col(|ui| {
                    let sorted = state.sort.filter(|sort| sort.column == i);
                    let response =
                        ui.add(egui::Button::new(RichText::new(*column).strong()).frame_when_inactive(false));
                    ui.ctx().accesskit_node_builder(response.id, |node| {
                        node.set_role(Role::ColumnHeader);
                        if let Some(sort) = sorted {
                            node.set_sort_direction(if sort.descending {
                                SortDirection::Descending
                            } else {
                                SortDirection::Ascending
                            });
                        }
                    });
                    if let Some(sort) = sorted {
                        // a small triangle: up when the rows go up, down when they go down
                        let (rect, _) = ui.allocate_exact_size(vec2(10.0, 10.0), Sense::hover());
                        let (c, tip) = (rect.center(), if sort.descending { 3.0 } else { -3.0 });
                        let points = vec![c + vec2(-4.0, -tip * 0.7), c + vec2(4.0, -tip * 0.7), c + vec2(0.0, tip)];
                        ui.painter().add(Shape::convex_polygon(points, look.accent.text, Stroke::NONE));
                    }
                    if response.clicked() {
                        state.sort = Some(Sort { column: i, descending: sorted.is_some_and(|sort| !sort.descending) });
                    }
                });
            }
        })
        .body(|body| {
            body.rows(ROW_H, order.len(), |mut row| {
                let index = order[row.index()];
                let selected = state.selected == Some(index);
                row.set_selected(selected);
                for cell in &rows[index] {
                    row.col(|ui| _ = ui.label(cell.as_str()));
                }
                let response = row.response();
                // (a row is named by its first cell)
                let first = rows[index].first().map_or("", String::as_str);
                response.widget_info(|| WidgetInfo::labeled(Role::Row, true, first));
                response.ctx.accesskit_node_builder(response.id, |node| node.set_selected(selected));
                if response.clicked() {
                    state.selected = Some(index);
                    clicked = true;
                }
            });
        });

    let rows_rect = body.inner_rect;
    let rows_response = ui.interact(rows_rect, rows_id, Sense::focusable_noninteractive());
    rows_response.widget_info(|| WidgetInfo::labeled(Role::Grid, ui.is_enabled(), name));
    if clicked {
        rows_response.request_focus();
    }
    if rows_response.has_focus() {
        let ring = Stroke::new(1.5, look.accent.text);
        ui.painter().rect_stroke(rows_rect, RADIUS_SM, ring, StrokeKind::Inside);
    }
    state.selected != before
}

/// Two cells in the order of a sort: as numbers when both are, else as texts, whatever their case.
fn compare_cells(a: &str, b: &str) -> Ordering {
    match (a.trim().parse::<f64>(), b.trim().parse::<f64>()) {
        (Ok(a), Ok(b)) => a.total_cmp(&b),
        _ => a.to_lowercase().cmp(&b.to_lowercase()),
    }
}

#[cfg(test)]
mod tests {
    use eframe::egui::Key;
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    #[test]
    fn the_table_sorts_by_a_column_and_selects_with_the_mouse_and_the_keys() {
        // thirty files, each of a different size from 1 to 30: file 09 is the smallest, file 22 the largest
        let rows: Vec<Vec<String>> = (1..=30).map(|i| vec![format!("file {i:02}"), (i * 7 % 31).to_string()]).collect();
        let mut harness = Harness::builder().with_size(vec2(400.0, 400.0)).build_ui_state(
            |ui, state| _ = table(ui, &look(), "Files", &["Name", "Size"], &rows, state),
            TableState::default(),
        );
        let top =
            |harness: &Harness<'_, TableState>, row: &str| harness.get_by_role_and_label(Role::Row, row).rect().top();
        let click = |harness: &mut Harness<'_, TableState>, role: Role, name: &str| {
            harness.get_by_role_and_label(role, name).click();
            harness.run();
        };
        let press = |harness: &mut Harness<'_, TableState>, key: Key| {
            harness.key_press(key);
            harness.run();
        };
        assert!(top(&harness, "file 01") < top(&harness, "file 02"), "the rows come in their own order");

        // a click on a column's name sorts the rows by it, numbers as numbers; a second click, the other way
        click(&mut harness, Role::ColumnHeader, "Size");
        assert_eq!(harness.state().sort, Some(Sort { column: 1, descending: false }));
        let size = harness.get_by_role_and_label(Role::ColumnHeader, "Size").accesskit_node().sort_direction();
        assert_eq!(size, Some(SortDirection::Ascending));
        assert!(top(&harness, "file 09") < top(&harness, "file 05"), "1 comes before 4");
        click(&mut harness, Role::ColumnHeader, "Size");
        assert_eq!(harness.state().sort, Some(Sort { column: 1, descending: true }));
        assert!(top(&harness, "file 22") < top(&harness, "file 13"), "30 comes before 29");

        // a click selects a row, and gives the rows the focus: the keys move the selection in the order shown
        click(&mut harness, Role::Row, "file 22");
        assert_eq!(harness.state().selected, Some(21));
        assert_eq!(harness.get_by_role_and_label(Role::Row, "file 22").accesskit_node().is_selected(), Some(true));
        assert!(harness.get_by_role_and_label(Role::Grid, "Files").is_focused());
        press(&mut harness, Key::ArrowDown);
        assert_eq!(harness.state().selected, Some(12), "file 13 comes next");
        press(&mut harness, Key::ArrowUp);
        press(&mut harness, Key::ArrowUp);
        assert_eq!(harness.state().selected, Some(21), "the first row stays the first");

        // End goes down to the last row, which scrolls into sight under the header, which stays
        let header = harness.get_by_role_and_label(Role::ColumnHeader, "Name").rect();
        assert!(harness.query_by_role_and_label(Role::Row, "file 09").is_none(), "the last row is out of sight");
        press(&mut harness, Key::End);
        assert_eq!(harness.state().selected, Some(8));
        assert!(harness.query_by_role_and_label(Role::Row, "file 09").is_some());
        assert_eq!(harness.get_by_role_and_label(Role::ColumnHeader, "Name").rect(), header);
        press(&mut harness, Key::Home);
        assert_eq!(harness.state().selected, Some(21));
    }
}
