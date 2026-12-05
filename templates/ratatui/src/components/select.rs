//! A dropdown list, `[ English              ▾ ]`: ← → choose the value before or after, Enter opens the list under it,
//! where ↑ ↓ move, Enter chooses and Esc closes.

use ratatui::buffer::Buffer;
use ratatui::crossterm::event::{KeyCode, KeyEvent};
use ratatui::layout::Rect;
use ratatui::text::{Line, Span};
use ratatui::widgets::Widget;

use super::{is_down, is_press, is_up};
use crate::text::{pad, truncate};
use crate::theme::Theme;

/// What a key did to the list.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Outcome {
    /// Not a key of the list.
    Ignored,
    /// Used: the list opened, closed or moved.
    Used,
    /// A value was chosen.
    Chosen(usize),
}

#[derive(Clone, Debug, Default)]
pub struct Select {
    /// Whether the list of values is open under the box.
    pub open: bool,
    /// The value under the pointer while the list is open.
    pub cursor: usize,
}

impl Select {
    /// The rows it takes: the box, and the values while the list is open.
    pub fn height(&self, len: usize) -> u16 {
        1 + if self.open { len as u16 } else { 0 }
    }

    pub fn handle(&mut self, key: &KeyEvent, selected: usize, len: usize) -> Outcome {
        let last = len.saturating_sub(1);
        if !self.open {
            return match key.code {
                KeyCode::Left | KeyCode::Char('h') => Outcome::Chosen(selected.saturating_sub(1)),
                KeyCode::Right | KeyCode::Char('l') => Outcome::Chosen((selected + 1).min(last)),
                _ if is_press(key) => {
                    self.open = true;
                    self.cursor = selected;
                    Outcome::Used
                }
                _ => Outcome::Ignored,
            };
        }
        match key.code {
            _ if is_up(key) => self.cursor = self.cursor.saturating_sub(1),
            _ if is_down(key) => self.cursor = (self.cursor + 1).min(last),
            _ if is_press(key) => {
                self.open = false;
                return Outcome::Chosen(self.cursor);
            }
            KeyCode::Esc => self.open = false,
            KeyCode::Left | KeyCode::Right => {}
            KeyCode::Tab | KeyCode::BackTab => {
                // the focus leaves: the list closes behind it
                self.open = false;
                return Outcome::Ignored;
            }
            _ => return Outcome::Ignored,
        }
        Outcome::Used
    }

    /// Draws the box `box_width` columns wide showing `shown`, and the values under it while the list is open.
    #[allow(clippy::too_many_arguments)]
    pub fn render(&self, area: Rect, buf: &mut Buffer, t: &Theme, focused: bool, options: &[String], shown: &str, box_width: u16) {
        let inner = box_width.saturating_sub(6) as usize;
        let style = if focused { t.focus() } else { t.text() };
        let text = pad(&truncate(shown, inner, t.sym.ellipsis), inner);
        let line = Line::from(Span::styled(format!("[ {text} {} ]", t.sym.dropdown), style));
        line.render(Rect { height: 1, ..area }, buf);
        if !self.open {
            return;
        }
        for (i, option) in options.iter().enumerate() {
            let y = area.y + 1 + i as u16;
            if y >= area.bottom() {
                break;
            }
            let here = i == self.cursor;
            let mark = if here { t.sym.pointer } else { " " };
            let row = pad(&format!("  {mark} {}", truncate(option, inner, t.sym.ellipsis)), box_width as usize);
            let style = if here { t.selected(true) } else { t.surface() };
            Line::from(Span::styled(row, style)).render(Rect::new(area.x, y, box_width.min(area.width), 1), buf);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::components::testing::{key, render, theme};

    fn options() -> Vec<String> {
        vec!["System".into(), "English".into(), "Français".into()]
    }

    #[test]
    fn the_box_shows_the_value_and_opens_on_enter() {
        let t = theme();
        let mut s = Select::default();
        let rows = render(26, 4, |a, b| s.render(a, b, &t, true, &options(), "English", 26));
        assert_eq!(rows[0], "[ English              ▾ ]");
        assert_eq!(rows[1].trim(), "");
        assert_eq!(s.handle(&key(KeyCode::Enter), 1, 3), Outcome::Used);
        assert!(s.open);
        let rows = render(26, 4, |a, b| s.render(a, b, &t, true, &options(), "English", 26));
        assert_eq!(rows[2], "  ▸ English               ");
        assert_eq!(s.height(3), 4);
    }

    #[test]
    fn the_keys_choose_a_value() {
        let mut s = Select::default();
        assert_eq!(s.handle(&key(KeyCode::Right), 1, 3), Outcome::Chosen(2));
        assert_eq!(s.handle(&key(KeyCode::Left), 0, 3), Outcome::Chosen(0));
        assert_eq!(s.handle(&key(KeyCode::Up), 1, 3), Outcome::Ignored);
        s.handle(&key(KeyCode::Enter), 1, 3);
        assert_eq!(s.handle(&key(KeyCode::Down), 1, 3), Outcome::Used);
        assert_eq!(s.handle(&key(KeyCode::Enter), 1, 3), Outcome::Chosen(2));
        assert!(!s.open);
        s.handle(&key(KeyCode::Enter), 1, 3);
        assert_eq!(s.handle(&key(KeyCode::Esc), 1, 3), Outcome::Used);
        assert!(!s.open);
    }
}
