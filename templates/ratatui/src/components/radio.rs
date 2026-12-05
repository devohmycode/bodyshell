//! Radio buttons on one row, `( ) System   (•) Dark   ( ) Light`: ← → choose the option before or after, Enter and
//! Space the next one.

use ratatui::crossterm::event::{KeyCode, KeyEvent};
use ratatui::style::Modifier;
use ratatui::text::{Line, Span};

use super::is_press;
use crate::text::width;
use crate::theme::Theme;

/// The row of options, `gap` columns apart, and the columns where each starts and ends (for the mouse).
pub fn radio(options: &[&str], selected: usize, focused: bool, t: &Theme, gap: u16) -> (Line<'static>, Vec<(u16, u16)>) {
    let mut spans = Vec::new();
    let mut places = Vec::new();
    let mut x = 0u16;
    for (i, option) in options.iter().enumerate() {
        if i > 0 {
            spans.push(Span::raw(" ".repeat(gap as usize)));
            x += gap;
        }
        let chosen = i == selected;
        let mark = if chosen { t.sym.radio_on } else { t.sym.radio_off };
        let style = match (chosen, focused) {
            (true, true) => t.accent().add_modifier(Modifier::BOLD),
            (true, false) => t.accent(),
            (false, _) => t.text(),
        };
        let text = format!("{mark} {option}");
        let w = width(&text) as u16;
        places.push((x, x + w));
        x += w;
        spans.push(Span::styled(text, style));
    }
    (Line::from(spans), places)
}

/// The option a key chooses, if it chooses one.
pub fn handle(key: &KeyEvent, selected: usize, len: usize) -> Option<usize> {
    match key.code {
        KeyCode::Left | KeyCode::Char('h') => Some(selected.saturating_sub(1)),
        KeyCode::Right | KeyCode::Char('l') => Some((selected + 1).min(len.saturating_sub(1))),
        _ if is_press(key) => Some((selected + 1) % len.max(1)),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use ratatui::widgets::Widget;

    use super::*;
    use crate::components::testing::{key, render, theme};
    use crate::theme::ColorDepth;

    #[test]
    fn the_chosen_option_is_marked_and_the_arrows_change_it() {
        let t = theme();
        let rows = render(36, 1, |a, b| radio(&["System", "Dark", "Light"], 1, true, &t, 3).0.render(a, b));
        assert_eq!(rows[0], "( ) System   (•) Dark   ( ) Light   ");
        assert_eq!(handle(&key(KeyCode::Right), 1, 3), Some(2));
        assert_eq!(handle(&key(KeyCode::Right), 2, 3), Some(2));
        assert_eq!(handle(&key(KeyCode::Left), 1, 3), Some(0));
        assert_eq!(handle(&key(KeyCode::Enter), 2, 3), Some(0));
        assert_eq!(handle(&key(KeyCode::Up), 1, 3), None);
    }

    #[test]
    fn ascii_marks_the_option_with_a_star_and_each_place_is_known() {
        let t = Theme::new(true, ColorDepth::TrueColor, true);
        let (line, places) = radio(&["Unicode", "ASCII"], 0, false, &t, 3);
        let rows = render(22, 1, |a, b| line.render(a, b));
        assert_eq!(rows[0], "(*) Unicode   ( ) ASCI");
        assert_eq!(places, [(0, 11), (14, 23)]);
    }
}
