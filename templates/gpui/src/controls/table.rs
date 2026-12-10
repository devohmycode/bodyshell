//! The table: rows and columns under a header that stays in sight.

use gpui_kit::component::table::{DataTable, TableDelegate, TableState};
use gpui_kit::*;

/// Rows and columns under a header that stays in sight while they scroll: a press on a sortable column's header sorts
/// by it, a press or the arrows select a row, a double press opens it. gpui-component's `DataTable`, its rows and cells
/// given by the delegate `D` (the gallery's `FilesTable` is one), its colours by the palette.
pub fn table<D: TableDelegate>(state: &Entity<TableState<D>>, name: impl Into<SharedString>) -> AnyElement {
    DataTable::new(state).accessibility_label(name).stripe(false).bordered(true).into_any_element()
}
