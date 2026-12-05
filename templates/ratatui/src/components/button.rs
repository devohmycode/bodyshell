//! A button, `[ Restore the defaults ]`: Enter or Space presses it (see [`super::is_press`]).

use ratatui::text::{Line, Span};

use crate::theme::Theme;

/// The button's line, in the selected style when it has the focus.
pub fn button(label: &str, focused: bool, t: &Theme) -> Line<'static> {
    let style = if focused { t.selected(true) } else { t.text() };
    Line::from(Span::styled(format!("[ {label} ]"), style))
}

#[cfg(test)]
mod tests {
    use ratatui::widgets::Widget;

    use super::*;
    use crate::components::testing::{render, theme};

    #[test]
    fn a_button_is_drawn_between_brackets_and_stands_out_with_the_focus() {
        let t = theme();
        let rows = render(16, 1, |a, b| button("Restore", true, &t).render(a, b));
        assert_eq!(rows[0], "[ Restore ]     ");
        assert_eq!(button("Restore", true, &t).spans[0].style, t.selected(true));
        assert_eq!(button("Restore", false, &t).spans[0].style, t.text());
    }
}
