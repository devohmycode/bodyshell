//! A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII): Enter or Space ticks and unticks it.

use ratatui::crossterm::event::KeyEvent;
use ratatui::text::{Line, Span};

use super::is_press;
use crate::theme::Theme;

#[derive(Clone, Debug, Default)]
pub struct Checkbox {
    pub checked: bool,
}

impl Checkbox {
    /// Ticks or unticks the box; returns whether the key was one of the box's.
    pub fn handle(&mut self, key: &KeyEvent) -> bool {
        if is_press(key) {
            self.checked = !self.checked;
        }
        is_press(key)
    }

    pub fn line(&self, label: &str, focused: bool, t: &Theme) -> Line<'static> {
        let (mark, mark_style) = if self.checked { (t.sym.check_on, t.accent()) } else { (t.sym.check_off, t.text()) };
        let label_style = if focused { t.focus() } else { t.text() };
        Line::from(vec![Span::styled(mark, mark_style), Span::raw(" "), Span::styled(label.to_string(), label_style)])
    }
}

#[cfg(test)]
mod tests {
    use ratatui::crossterm::event::KeyCode;
    use ratatui::widgets::Widget;

    use super::*;
    use crate::components::testing::{key, render, theme};
    use crate::theme::ColorDepth;

    #[test]
    fn space_ticks_the_box() {
        let t = theme();
        let mut c = Checkbox::default();
        assert_eq!(render(12, 1, |a, b| c.line("Summary", true, &t).render(a, b))[0], "[ ] Summary ");
        assert!(c.handle(&key(KeyCode::Char(' '))));
        assert_eq!(render(12, 1, |a, b| c.line("Summary", true, &t).render(a, b))[0], "[✓] Summary ");
        let ascii = Theme::new(true, ColorDepth::TrueColor, true);
        assert_eq!(render(12, 1, |a, b| c.line("Summary", true, &ascii).render(a, b))[0], "[x] Summary ");
        assert!(c.handle(&key(KeyCode::Enter)));
        assert!(!c.checked);
        assert!(!c.handle(&key(KeyCode::Down)));
    }
}
