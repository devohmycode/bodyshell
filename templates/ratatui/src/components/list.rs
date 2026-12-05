//! A selectable list in a box: ↑ ↓ (k j), Home and End move the selected row, which stays in view.

use ratatui::buffer::Buffer;
use ratatui::crossterm::event::KeyEvent;
use ratatui::layout::Rect;
use ratatui::text::Line;
use ratatui::widgets::{Block, HighlightSpacing, List, ListState, StatefulWidget};

use super::move_in;
use crate::theme::Theme;

#[derive(Clone, Debug)]
pub struct SelectList {
    pub selected: usize,
    pub len: usize,
}

impl SelectList {
    pub fn new(len: usize) -> Self {
        Self { selected: 0, len }
    }

    /// Moves the selected row; returns whether the key was one of the list's.
    pub fn handle(&mut self, key: &KeyEvent) -> bool {
        match move_in(key, self.selected, self.len) {
            Some(row) => {
                self.selected = row;
                true
            }
            None => false,
        }
    }

    /// The rows it takes: its items and the box around them.
    pub fn height(&self) -> u16 {
        self.len as u16 + 2
    }

    /// Where each row is, in a box `width` columns wide (for the mouse).
    pub fn rows(&self, width: u16) -> Vec<(Rect, usize)> {
        (0..self.len).map(|i| (Rect::new(1, 1 + i as u16, width.saturating_sub(2), 1), i)).collect()
    }

    pub fn render(&self, area: Rect, buf: &mut Buffer, t: &Theme, focused: bool, title: &str, items: &[String]) {
        let block = Block::bordered().border_set(t.sym.border).border_style(t.border(focused)).title(Line::styled(format!(" {title} "), t.bold()));
        let list = List::new(items.iter().map(|i| Line::styled(i.clone(), t.text())))
            .block(block)
            .highlight_symbol(Line::raw(format!("{} ", t.sym.pointer)))
            .highlight_style(t.selected(focused))
            .highlight_spacing(HighlightSpacing::Always);
        let mut state = ListState::default().with_selected(Some(self.selected));
        StatefulWidget::render(list, area, buf, &mut state);
    }
}

#[cfg(test)]
mod tests {
    use ratatui::crossterm::event::KeyCode;

    use super::*;
    use crate::components::testing::{key, render, theme};

    fn items() -> Vec<String> {
        ["Inbox", "Drafts", "Sent"].map(String::from).to_vec()
    }

    #[test]
    fn the_selected_row_has_the_pointer_and_moves_with_the_keys() {
        let t = theme();
        let mut l = SelectList::new(3);
        let rows = render(14, 5, |a, b| l.render(a, b, &t, true, "Folders", &items()));
        assert_eq!(rows, ["┌ Folders ───┐", "│▸ Inbox     │", "│  Drafts    │", "│  Sent      │", "└────────────┘"]);
        assert!(l.handle(&key(KeyCode::Down)));
        assert!(l.handle(&key(KeyCode::Char('j'))));
        assert!(l.handle(&key(KeyCode::Down)), "the last row stays selected");
        assert_eq!(l.selected, 2);
        assert!(l.handle(&key(KeyCode::Home)));
        assert_eq!(l.selected, 0);
        assert!(!l.handle(&key(KeyCode::Left)));
        let mut buf = Buffer::empty(Rect::new(0, 0, 14, 5));
        l.selected = 1;
        l.render(buf.area, &mut buf, &t, true, "Folders", &items());
        assert_eq!(buf[(3, 2)].bg, t.p.accent, "the focused list's selected row is on the accent");
        assert_eq!(l.rows(14)[2], (Rect::new(1, 3, 12, 1), 2));
    }
}
