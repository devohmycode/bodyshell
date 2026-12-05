//! The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is
//! empty. One row, growing to five as lines are added (Ctrl+J, or Alt+Enter where the terminal reports it); ↑ in an
//! empty composer brings back the last message sent. While the agent answers, the page gives it a notice to show
//! instead (`Waiting for your answer…`).

use ratatui::buffer::Buffer;
use ratatui::crossterm::event::{KeyCode, KeyEvent, KeyModifiers};
use ratatui::layout::Rect;
use ratatui::style::Modifier;
use ratatui::text::{Line, Span};
use ratatui::widgets::Widget;

use crate::text::width;
use crate::theme::Theme;

/// The most rows the composer grows to.
pub const MAX_ROWS: usize = 5;

#[derive(Clone, Debug, Default)]
pub struct Composer {
    pub text: String,
    /// The cursor, in characters from the start.
    cursor: usize,
    /// The last message sent, for ↑.
    last: Option<String>,
}

impl Composer {
    /// Edits the text: letters, Backspace, Delete, ← →, Home, End. Returns whether the key was one of the field's.
    pub fn handle(&mut self, key: &KeyEvent) -> bool {
        let len = self.text.chars().count();
        match key.code {
            KeyCode::Char(c) if !key.modifiers.intersects(KeyModifiers::CONTROL | KeyModifiers::ALT) => self.insert(c),
            KeyCode::Backspace if self.cursor > 0 => {
                self.cursor -= 1;
                let at = self.byte(self.cursor);
                self.text.remove(at);
            }
            KeyCode::Delete if self.cursor < len => {
                let at = self.byte(self.cursor);
                self.text.remove(at);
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

    /// Adds a line at the cursor.
    pub fn new_line(&mut self) {
        self.insert('\n');
    }

    fn insert(&mut self, c: char) {
        let at = self.byte(self.cursor);
        self.text.insert(at, c);
        self.cursor += 1;
    }

    fn byte(&self, chars: usize) -> usize {
        self.text.char_indices().nth(chars).map_or(self.text.len(), |(i, _)| i)
    }

    pub fn is_empty(&self) -> bool {
        self.text.is_empty()
    }

    /// The message to send: the text, which the composer forgets and keeps for ↑.
    pub fn take(&mut self) -> String {
        let text = std::mem::take(&mut self.text);
        self.cursor = 0;
        self.last = Some(text.clone());
        text
    }

    /// ↑ in an empty composer: the last message sent comes back.
    pub fn recall(&mut self) {
        if let Some(last) = &self.last {
            self.text = last.clone();
            self.cursor = self.text.chars().count();
        }
    }

    /// The text cut into rows `room` columns wide, and the row and column of the cursor.
    fn layout(&self, room: usize) -> (Vec<String>, (usize, usize)) {
        let room = room.max(1);
        let mut rows = vec![String::new()];
        let mut at = (0, 0);
        for (i, c) in self.text.chars().enumerate() {
            if i == self.cursor {
                at = (rows.len() - 1, width(rows.last().expect("a row")));
            }
            let row = rows.last_mut().expect("a row");
            if c == '\n' {
                rows.push(String::new());
            } else if width(row) + width(c.encode_utf8(&mut [0; 4])) > room {
                rows.push(c.to_string());
            } else {
                row.push(c);
            }
        }
        if self.cursor >= self.text.chars().count() {
            at = (rows.len() - 1, width(rows.last().expect("a row")));
            // a full row puts the cursor at the start of the next one
            if at.1 >= room {
                rows.push(String::new());
                at = (rows.len() - 1, 0);
            }
        }
        (rows, at)
    }

    /// The rows it takes in an area `width` columns wide: one, growing to five.
    pub fn height(&self, width: u16) -> u16 {
        self.layout(width.saturating_sub(2) as usize).0.len().clamp(1, MAX_ROWS) as u16
    }

    /// Draws the field. `notice` stands in its place while it takes no text; `placeholder` shows while it is empty.
    pub fn render(&self, area: Rect, buf: &mut Buffer, t: &Theme, focused: bool, notice: Option<&str>, placeholder: &str) {
        let prompt = Span::styled("> ", if focused { t.accent() } else { t.muted() });
        if let Some(notice) = notice {
            Line::from(vec![prompt, Span::styled(notice.to_string(), t.muted())]).render(Rect { height: 1, ..area }, buf);
            return;
        }
        let cursor = t.text().add_modifier(Modifier::REVERSED);
        if self.text.is_empty() {
            let mut chars = placeholder.chars();
            let line = match (focused, chars.next()) {
                (true, Some(first)) => Line::from(vec![prompt, Span::styled(first.to_string(), cursor), Span::styled(chars.as_str().to_string(), t.muted())]),
                _ => Line::from(vec![prompt, Span::styled(placeholder.to_string(), t.muted())]),
            };
            line.render(Rect { height: 1, ..area }, buf);
            return;
        }
        let (rows, (row, col)) = self.layout(area.width.saturating_sub(2) as usize);
        let shown = (area.height as usize).clamp(1, MAX_ROWS);
        let first = (row + 1).saturating_sub(shown);
        for (i, text) in rows.iter().enumerate().skip(first).take(shown) {
            let lead = if i == 0 { prompt.clone() } else { Span::raw("  ") };
            let mut spans = vec![lead];
            if focused && i == row {
                let before: String = text.chars().take(col).collect();
                let under: String = text.chars().nth(col).map_or(" ".to_string(), |c| c.to_string());
                let after: String = text.chars().skip(col + 1).collect();
                spans.extend([Span::styled(before, t.text()), Span::styled(under, cursor), Span::styled(after, t.text())]);
            } else {
                spans.push(Span::styled(text.clone(), t.text()));
            }
            Line::from(spans).render(Rect::new(area.x, area.y + (i - first) as u16, area.width, 1), buf);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::testing::{ascii, unicode};
    use crate::components::testing::{key, render};

    fn typed(text: &str) -> Composer {
        let mut c = Composer::default();
        for ch in text.chars() {
            c.handle(&key(KeyCode::Char(ch)));
        }
        c
    }

    #[test]
    fn the_prompt_and_the_placeholder_show_while_it_is_empty() {
        let t = unicode();
        let c = Composer::default();
        assert_eq!(render(30, 1, |a, b| c.render(a, b, &t, false, None, "Write a message"))[0], "> Write a message             ");
        assert_eq!(render(30, 1, |a, b| c.render(a, b, &t, true, Some("Waiting for your answer…"), "Write"))[0], "> Waiting for your answer…    ");
        let t = ascii();
        let rows = render(30, 1, |a, b| c.render(a, b, &t, true, Some("Waiting for your answer..."), "Write"));
        assert!(rows[0].is_ascii());
    }

    #[test]
    fn letters_q_digits_and_question_marks_are_text_and_lines_grow_the_field() {
        let t = unicode();
        let mut c = typed("q?1");
        assert_eq!(c.text, "q?1");
        c.new_line();
        c.handle(&key(KeyCode::Char('b')));
        assert_eq!(c.height(30), 2);
        let rows = render(12, 2, |a, b| c.render(a, b, &t, true, None, ""));
        assert_eq!(rows, ["> q?1       ", "  b         "]);
        for _ in 0..8 {
            c.new_line();
        }
        assert_eq!(c.height(30), 5, "it grows to five rows, no more");
        let t = ascii();
        assert!(render(12, 5, |a, b| c.render(a, b, &t, true, None, "")).iter().all(|r| r.is_ascii()));
    }

    #[test]
    fn a_long_line_wraps_and_the_cursor_follows() {
        let mut c = typed("abcdefghij");
        assert_eq!(c.height(8), 2, "six columns a row after the prompt");
        c.handle(&key(KeyCode::Home));
        c.handle(&key(KeyCode::Delete));
        c.handle(&key(KeyCode::End));
        c.handle(&key(KeyCode::Backspace));
        assert_eq!(c.text, "bcdefghi");
    }

    #[test]
    fn up_brings_back_the_last_message_sent() {
        let mut c = typed("Rename it.");
        assert_eq!(c.take(), "Rename it.");
        assert!(c.is_empty());
        c.recall();
        assert_eq!(c.text, "Rename it.");
        assert!(!c.handle(&KeyEvent::new(KeyCode::Char('j'), KeyModifiers::CONTROL)), "Ctrl+J is the page's: it adds a line");
    }
}
