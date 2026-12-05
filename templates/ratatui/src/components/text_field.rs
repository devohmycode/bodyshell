//! A one-line text field in a box: letters are typed in (q and ? too, while it has the focus), ← → Home End move the
//! cursor, Backspace and Delete erase.

use ratatui::buffer::Buffer;
use ratatui::crossterm::event::{KeyCode, KeyEvent, KeyModifiers};
use ratatui::layout::Rect;
use ratatui::style::Modifier;
use ratatui::text::{Line, Span};
use ratatui::widgets::{Block, Paragraph, Widget};

use crate::theme::Theme;

#[derive(Clone, Debug, Default)]
pub struct TextField {
    pub value: String,
    /// The cursor, in characters from the start.
    cursor: usize,
}

impl TextField {
    /// Edits the text; returns whether the key was one of the field's.
    pub fn handle(&mut self, key: &KeyEvent) -> bool {
        let len = self.value.chars().count();
        match key.code {
            KeyCode::Char(c) if !key.modifiers.intersects(KeyModifiers::CONTROL | KeyModifiers::ALT) => {
                let at = self.byte(self.cursor);
                self.value.insert(at, c);
                self.cursor += 1;
            }
            KeyCode::Backspace if self.cursor > 0 => {
                self.cursor -= 1;
                let at = self.byte(self.cursor);
                self.value.remove(at);
            }
            KeyCode::Delete if self.cursor < len => {
                let at = self.byte(self.cursor);
                self.value.remove(at);
            }
            KeyCode::Backspace | KeyCode::Delete => {}
            KeyCode::Left => self.cursor = self.cursor.saturating_sub(1),
            KeyCode::Right => self.cursor = (self.cursor + 1).min(len),
            KeyCode::Home => self.cursor = 0,
            KeyCode::End => self.cursor = len,
            _ => return false,
        }
        true
    }

    /// Empties the field.
    pub fn clear(&mut self) {
        self.value.clear();
        self.cursor = 0;
    }

    fn byte(&self, chars: usize) -> usize {
        self.value.char_indices().nth(chars).map_or(self.value.len(), |(i, _)| i)
    }

    /// Draws the box, three rows high; the cursor is a cell in reverse video while the field has the focus.
    pub fn render(&self, area: Rect, buf: &mut Buffer, t: &Theme, focused: bool, title: &str, placeholder: &str) {
        let block = Block::bordered().border_set(t.sym.border).border_style(t.border(focused)).title(Line::styled(format!(" {title} "), t.bold()));
        let inner = block.inner(area);
        block.render(area, buf);
        let cursor = t.text().add_modifier(Modifier::REVERSED);
        let line = if self.value.is_empty() {
            let mut chars = placeholder.chars();
            match (focused, chars.next()) {
                (true, Some(first)) => Line::from(vec![Span::styled(first.to_string(), cursor), Span::styled(chars.as_str().to_string(), t.muted())]),
                _ => Line::styled(placeholder.to_string(), t.muted()),
            }
        } else {
            // the text scrolls so that the cursor stays in the box
            let chars: Vec<char> = self.value.chars().collect();
            let room = inner.width.saturating_sub(1) as usize;
            let start = self.cursor.saturating_sub(room);
            let before: String = chars[start..self.cursor].iter().collect();
            let under = chars.get(self.cursor).map_or(" ".to_string(), |c| c.to_string());
            let after: String = chars.get(self.cursor + 1..).map(|r| r.iter().collect()).unwrap_or_default();
            let under_style = if focused { cursor } else { t.text() };
            Line::from(vec![Span::styled(before, t.text()), Span::styled(under, under_style), Span::styled(after, t.text())])
        };
        Paragraph::new(line).render(inner, buf);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::components::testing::{key, render, theme};

    fn typed(text: &str) -> TextField {
        let mut f = TextField::default();
        for c in text.chars() {
            f.handle(&key(KeyCode::Char(c)));
        }
        f
    }

    #[test]
    fn letters_are_typed_and_erased_where_the_cursor_is() {
        let mut f = typed("Aa");
        assert_eq!(f.value, "Aa");
        f.handle(&key(KeyCode::Left));
        f.handle(&key(KeyCode::Char('d')));
        assert_eq!(f.value, "Ada");
        f.handle(&key(KeyCode::End));
        f.handle(&key(KeyCode::Backspace));
        assert_eq!(f.value, "Ad");
        f.handle(&key(KeyCode::Home));
        f.handle(&key(KeyCode::Delete));
        assert_eq!(f.value, "d");
        assert!(f.handle(&key(KeyCode::Char('q'))), "q is typed into the field");
        assert!(!f.handle(&key(KeyCode::Tab)));
        assert!(!f.handle(&KeyEvent::new(KeyCode::Char('c'), KeyModifiers::CONTROL)));
        f.clear();
        assert_eq!(f.value, "");
    }

    #[test]
    fn the_box_shows_the_text_with_its_cursor_or_the_placeholder() {
        let t = theme();
        let f = typed("Ada");
        let rows = render(16, 3, |a, b| f.render(a, b, &t, true, "Name", "Type a name"));
        assert_eq!(rows, ["┌ Name ────────┐", "│Ada           │", "└──────────────┘"]);
        let mut buf = Buffer::empty(Rect::new(0, 0, 16, 3));
        f.render(buf.area, &mut buf, &t, true, "Name", "Type a name");
        assert!(buf[(4, 1)].modifier.contains(Modifier::REVERSED), "the cursor follows the text");
        let empty = TextField::default();
        let rows = render(16, 3, |a, b| empty.render(a, b, &t, false, "Name", "Type a name"));
        assert_eq!(rows[1], "│Type a name   │");
    }
}
