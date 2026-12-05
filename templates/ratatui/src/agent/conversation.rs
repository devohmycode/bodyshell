//! The conversation: the turns one under the other, a blank row between two, in a view that scrolls. The view follows
//! the latest line while the reader is at the bottom; scrolling up lets go, a `↓ new` mark shows in its bottom right
//! corner when something arrives, and End (or scrolling back to the bottom) follows again.

use ratatui::buffer::Buffer;
use ratatui::layout::Rect;
use ratatui::style::Modifier;
use ratatui::text::Line;
use ratatui::widgets::Widget;

use super::events::Conversation;
use super::{Ctx, Row, message};
use crate::i18n::tr;
use crate::theme::Theme;

/// Every row of the conversation.
pub fn rows(conversation: &Conversation, ctx: &Ctx) -> Vec<Row> {
    let mut fold = 0;
    let mut rows = Vec::new();
    for (i, turn) in conversation.turns.iter().enumerate() {
        if i > 0 {
            rows.push(Row::default());
        }
        rows.extend(message::rows(turn, &mut fold, ctx));
    }
    rows
}

/// Which rows are in view.
#[derive(Clone, Debug)]
pub struct View {
    /// The first row in view.
    pub scroll: usize,
    /// Whether the view follows the latest line.
    pub follow: bool,
    /// Whether something arrived below the view since it let go.
    pub unseen: bool,
    /// The rows in view and in all, at the last draw.
    height: usize,
    total: usize,
}

impl Default for View {
    fn default() -> Self {
        Self { scroll: 0, follow: true, unseen: false, height: 1, total: 0 }
    }
}

impl View {
    fn max(&self) -> usize {
        self.total.saturating_sub(self.height)
    }

    /// Something arrived.
    pub fn arrived(&mut self) {
        if !self.follow {
            self.unseen = true;
        }
    }

    /// Back to the latest line, which the view follows again.
    pub fn end(&mut self) {
        self.follow = true;
        self.unseen = false;
    }

    /// Moves the view by `rows`, up when negative: up lets go of the latest line, back at the bottom follows it.
    pub fn scroll_by(&mut self, rows: isize) {
        if self.max() == 0 {
            return;
        }
        let from = if self.follow { self.max() } else { self.scroll };
        self.scroll = from.saturating_add_signed(rows).min(self.max());
        self.follow = false;
        if self.scroll == self.max() {
            self.end();
        }
    }

    /// PgUp and PgDn: a view's height less a row.
    pub fn page(&mut self, down: bool) {
        let rows = self.height.saturating_sub(1).max(1) as isize;
        self.scroll_by(if down { rows } else { -rows });
    }

    /// Brings a row into view (the focused block).
    pub fn show(&mut self, row: usize) {
        let first = if self.follow { self.max() } else { self.scroll };
        if row < first {
            self.scroll = row;
            self.follow = false;
        } else if row >= first + self.height {
            self.scroll = (row + 1).saturating_sub(self.height);
            self.follow = false;
        }
        if !self.follow && self.scroll >= self.max() {
            self.end();
        }
    }

    /// Draws the rows in view, after bringing the row `reveal` into view, and the `↓ new` mark when something
    /// arrived below them.
    pub fn render(&mut self, area: Rect, buf: &mut Buffer, rows: &[Row], t: &Theme, reveal: Option<usize>) {
        self.height = area.height as usize;
        self.total = rows.len();
        if let Some(row) = reveal {
            self.show(row);
        }
        self.scroll = if self.follow { self.max() } else { self.scroll.min(self.max()) };
        for (i, row) in rows.iter().skip(self.scroll).take(self.height).enumerate() {
            row.line.clone().render(Rect::new(area.x, area.y + i as u16, area.width, 1), buf);
        }
        if self.unseen && !self.follow && area.height > 0 {
            let mark = format!(" {} {} ", t.sym.below, tr("new"));
            Line::styled(mark, t.accent().add_modifier(Modifier::BOLD)).right_aligned().render(Rect { y: area.bottom() - 1, height: 1, ..area }, buf);
        }
    }
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::*;
    use crate::agent::events::{Event, Who};
    use crate::agent::testing::{ascii, ctx, unicode};
    use crate::components::testing::rows as buffer_rows;

    fn conversation(messages: usize) -> Conversation {
        let mut c = Conversation::new("demo-model", 200_000);
        for i in 0..messages {
            c.apply(Event::Message { who: Who::You, text: format!("Question {i}") }, Duration::ZERO);
            c.apply(Event::Message { who: Who::Assistant, text: format!("Answer {i}") }, Duration::ZERO);
            c.apply(Event::Done, Duration::ZERO);
        }
        c
    }

    fn draw(view: &mut View, c: &Conversation, t: &Theme) -> Vec<String> {
        let rows = rows(c, &ctx(t, 30));
        let mut buf = Buffer::empty(Rect::new(0, 0, 30, 5));
        view.render(buf.area, &mut buf, &rows, t, None);
        buffer_rows(&buf).into_iter().map(|r| r.trim_end().to_string()).collect()
    }

    #[test]
    fn turns_are_one_under_the_other_with_a_blank_row_between() {
        let t = unicode();
        let lines: Vec<String> = rows(&conversation(1), &ctx(&t, 30)).iter().map(|r| r.line.to_string()).collect();
        assert_eq!(lines, ["You", "  Question 0", "", "Assistant", "  Answer 0"]);
    }

    #[test]
    fn the_view_follows_lets_go_shows_what_is_new_and_follows_again() {
        let t = unicode();
        let mut view = View::default();
        let c = conversation(2);
        assert_eq!(draw(&mut view, &c, &t)[4], "  Answer 1", "it follows the latest line");
        view.scroll_by(-3);
        assert!(!view.follow, "scrolling up lets go");
        view.arrived();
        let lines = draw(&mut view, &conversation(3), &t);
        assert!(lines[4].ends_with("↓ new"), "{lines:#?}");
        assert_eq!(lines[0], "Assistant");
        view.end();
        assert_eq!(draw(&mut view, &conversation(3), &t)[4], "  Answer 2", "End follows again");
        assert!(!view.unseen);
        // scrolling back to the bottom follows too
        view.page(false);
        view.page(true);
        view.page(true);
        assert!(view.follow);
        let t = ascii();
        view.scroll_by(-2);
        view.arrived();
        assert!(draw(&mut view, &conversation(3), &t)[4].ends_with("v new"));
    }

    #[test]
    fn a_focused_row_is_brought_into_view() {
        let t = unicode();
        let mut view = View::default();
        let c = conversation(3);
        draw(&mut view, &c, &t);
        view.show(1);
        assert_eq!((view.scroll, view.follow), (1, false));
        assert_eq!(draw(&mut view, &c, &t)[0], "  Question 0");
    }
}
