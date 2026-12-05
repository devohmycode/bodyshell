//! A table in a box, with a header row: ↑ ↓ (k j), Home and End move the selected row.

use ratatui::buffer::Buffer;
use ratatui::crossterm::event::KeyEvent;
use ratatui::layout::{Constraint, Rect};
use ratatui::text::{Line, Text};
use ratatui::widgets::{Block, HighlightSpacing, Row, StatefulWidget, Table, TableState};

use super::move_in;
use crate::theme::Theme;

#[derive(Clone, Debug)]
pub struct DataTable {
    pub selected: usize,
    pub len: usize,
}

impl DataTable {
    pub fn new(len: usize) -> Self {
        Self { selected: 0, len }
    }

    /// Moves the selected row; returns whether the key was one of the table's.
    pub fn handle(&mut self, key: &KeyEvent) -> bool {
        match move_in(key, self.selected, self.len) {
            Some(row) => {
                self.selected = row;
                true
            }
            None => false,
        }
    }

    /// The rows it takes: the header, the rows and the box.
    pub fn height(&self) -> u16 {
        self.len as u16 + 3
    }

    /// Where each row is, under the header, in a box `width` columns wide (for the mouse).
    pub fn rows(&self, width: u16) -> Vec<(Rect, usize)> {
        (0..self.len).map(|i| (Rect::new(1, 2 + i as u16, width.saturating_sub(2), 1), i)).collect()
    }

    #[allow(clippy::too_many_arguments)]
    pub fn render(&self, area: Rect, buf: &mut Buffer, t: &Theme, focused: bool, title: &str, header: &[&str], rows: &[Vec<String>], widths: &[Constraint]) {
        let block = Block::bordered().border_set(t.sym.border).border_style(t.border(focused)).title(Line::styled(format!(" {title} "), t.bold()));
        let header = Row::new(header.iter().map(|h| h.to_string())).style(t.bold());
        let table = Table::new(rows.iter().map(|r| Row::new(r.clone()).style(t.text())), widths.to_vec())
            .header(header)
            .block(block)
            .column_spacing(2)
            .row_highlight_style(t.selected(focused))
            .highlight_symbol(Text::raw(format!("{} ", t.sym.pointer)))
            .highlight_spacing(HighlightSpacing::Always);
        let mut state = TableState::default().with_selected(Some(self.selected));
        StatefulWidget::render(table, area, buf, &mut state);
    }
}

#[cfg(test)]
mod tests {
    use ratatui::crossterm::event::KeyCode;

    use super::*;
    use crate::components::testing::{key, render, theme};

    #[test]
    fn the_header_and_the_selected_row_are_drawn_and_the_keys_move_it() {
        let t = theme();
        let mut table = DataTable::new(2);
        let rows = [vec!["main.rs".to_string(), "120".to_string()], vec!["fr.toml".to_string(), "90".to_string()]];
        let widths = [Constraint::Length(8), Constraint::Length(5)];
        let screen = render(22, 5, |a, b| table.render(a, b, &t, true, "Files", &["File", "Lines"], &rows, &widths));
        assert_eq!(screen[0], "┌ Files ─────────────┐");
        assert_eq!(screen[1], "│  File      Lines   │");
        assert_eq!(screen[2], "│▸ main.rs   120     │");
        assert_eq!(screen[3], "│  fr.toml   90      │");
        assert!(table.handle(&key(KeyCode::Down)));
        assert_eq!(table.selected, 1);
        assert!(table.handle(&key(KeyCode::Up)));
        assert_eq!(table.selected, 0);
        assert!(!table.handle(&key(KeyCode::Enter)));
        assert_eq!(table.height(), 5);
        assert_eq!(table.rows(22)[1], (Rect::new(1, 3, 20, 1), 1));
    }
}
