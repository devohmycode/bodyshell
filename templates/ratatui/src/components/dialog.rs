//! A confirmation dialog in the middle of the screen: ← → or Tab choose a button, Enter presses it, Esc cancels. A
//! dialog that deletes something starts on "Cancel".

use ratatui::buffer::Buffer;
use ratatui::crossterm::event::{KeyCode, KeyEvent};
use ratatui::layout::Rect;
use ratatui::text::{Line, Span};
use ratatui::widgets::{Block, Clear, Padding, Paragraph, Widget};

use super::is_press;
use crate::text::{width, wrap};
use crate::theme::Theme;

/// The button a dialog closed with.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Answer {
    Confirm,
    Cancel,
}

#[derive(Clone, Debug)]
pub struct Dialog {
    pub title: String,
    pub message: String,
    pub confirm: String,
    pub cancel: String,
    /// The confirmation deletes or loses something: drawn in the danger colour, and not chosen at first.
    pub danger: bool,
    /// 0 for the confirmation, 1 for "Cancel".
    pub selected: usize,
}

impl Dialog {
    pub fn new(title: &str, message: &str, confirm: &str, cancel: &str, danger: bool) -> Self {
        Self { title: title.into(), message: message.into(), confirm: confirm.into(), cancel: cancel.into(), danger, selected: usize::from(danger) }
    }

    /// The answer a key gives, if it closes the dialog.
    pub fn handle(&mut self, key: &KeyEvent) -> Option<Answer> {
        match key.code {
            KeyCode::Esc => Some(Answer::Cancel),
            KeyCode::Left | KeyCode::Right | KeyCode::Tab | KeyCode::BackTab | KeyCode::Char('h') | KeyCode::Char('l') => {
                self.selected = 1 - self.selected;
                None
            }
            _ if is_press(key) => Some(self.answer(self.selected)),
            _ => None,
        }
    }

    /// The answer of a button: 0, the confirmation, or 1, "Cancel".
    pub fn answer(&self, button: usize) -> Answer {
        if button == 0 { Answer::Confirm } else { Answer::Cancel }
    }

    /// Draws the dialog over `screen`; returns where its two buttons are, for the mouse.
    pub fn render(&self, screen: Rect, buf: &mut Buffer, t: &Theme) -> [Rect; 2] {
        let w = screen.width.saturating_sub(4).min(56);
        let lines = wrap(&self.message, w.saturating_sub(4) as usize);
        let h = (lines.len() as u16 + 6).min(screen.height);
        let area = Rect::new(screen.x + (screen.width - w) / 2, screen.y + (screen.height - h) / 2, w, h);
        Clear.render(area, buf);
        let block = Block::bordered()
            .border_set(t.sym.border)
            .border_style(t.border(true))
            .style(t.surface())
            .padding(Padding::new(1, 1, 1, 0))
            .title(Line::styled(format!(" {} ", self.title), t.bold()));
        let inner = block.inner(area);
        block.render(area, buf);
        let mut text: Vec<Line> = lines.into_iter().map(|l| Line::styled(l, t.text())).collect();
        text.push(Line::raw(""));
        let labels = [format!("[ {} ]", self.confirm), format!("[ {} ]", self.cancel)];
        let styles = [
            if self.selected == 0 {
                t.selected(true)
            } else if self.danger {
                t.danger()
            } else {
                t.text()
            },
            if self.selected == 1 { t.selected(true) } else { t.text() },
        ];
        let total = width(&labels[0]) + 2 + width(&labels[1]);
        let left = (inner.width as usize).saturating_sub(total) / 2;
        text.push(Line::from(vec![
            Span::raw(" ".repeat(left)),
            Span::styled(labels[0].clone(), styles[0]),
            Span::raw("  "),
            Span::styled(labels[1].clone(), styles[1]),
        ]));
        let buttons_y = inner.y + text.len() as u16 - 1;
        Paragraph::new(text).render(inner, buf);
        let x0 = inner.x + left as u16;
        let x1 = x0 + width(&labels[0]) as u16 + 2;
        [Rect::new(x0, buttons_y, width(&labels[0]) as u16, 1), Rect::new(x1, buttons_y, width(&labels[1]) as u16, 1)]
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::components::testing::{key, render, theme};

    #[test]
    fn the_dialog_asks_and_the_keys_answer() {
        let t = theme();
        let mut d = Dialog::new("Delete the draft?", "The draft will be gone for good.", "Delete", "Cancel", true);
        let mut buttons = [Rect::default(); 2];
        let rows = render(60, 12, |a, b| buttons = d.render(a, b, &t));
        assert!(rows[2].contains("┌ Delete the draft? ─"), "{rows:#?}");
        assert!(rows[4].contains("The draft will be gone for good."));
        assert!(rows[6].contains("[ Delete ]  [ Cancel ]"));
        assert_eq!(buttons[0].y, 6);
        assert_eq!(rows[6].chars().skip(buttons[1].x as usize).take(10).collect::<String>(), "[ Cancel ]");
        assert_eq!(d.handle(&key(KeyCode::Enter)), Some(Answer::Cancel), "a dialog that deletes starts on Cancel");
        assert_eq!(d.handle(&key(KeyCode::Left)), None);
        assert_eq!(d.handle(&key(KeyCode::Enter)), Some(Answer::Confirm));
        assert_eq!(d.handle(&key(KeyCode::Esc)), Some(Answer::Cancel));
        assert_eq!(Dialog::new("Restore?", "", "Restore", "Cancel", false).selected, 0);
    }
}
