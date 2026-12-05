//! A row of tabs: ← → (h l) open the tab before or after; the open one stands out, the others are muted.

use ratatui::buffer::Buffer;
use ratatui::crossterm::event::{KeyCode, KeyEvent};
use ratatui::layout::Rect;
use ratatui::style::Modifier;
use ratatui::text::Line;
use ratatui::widgets::{Tabs, Widget};

use crate::text::width;
use crate::theme::Theme;

#[derive(Clone, Debug)]
pub struct TabBar {
    pub selected: usize,
    pub len: usize,
}

impl TabBar {
    pub fn new(len: usize) -> Self {
        Self { selected: 0, len }
    }

    /// Opens the tab before or after, round; returns whether the key was one of the bar's.
    pub fn handle(&mut self, key: &KeyEvent) -> bool {
        let len = self.len.max(1);
        match key.code {
            KeyCode::Left | KeyCode::Char('h') => self.selected = (self.selected + len - 1) % len,
            KeyCode::Right | KeyCode::Char('l') => self.selected = (self.selected + 1) % len,
            _ => return false,
        }
        true
    }

    /// Where each tab is on the bar (for the mouse): each one is " title ", with a divider after it.
    pub fn places(titles: &[String]) -> Vec<(Rect, usize)> {
        let mut start = 0;
        titles
            .iter()
            .enumerate()
            .map(|(i, title)| {
                let w = width(title) as u16 + 2;
                let place = (Rect::new(start, 0, w, 1), i);
                start += w + 1;
                place
            })
            .collect()
    }

    pub fn render(&self, area: Rect, buf: &mut Buffer, t: &Theme, focused: bool, titles: &[String]) {
        let highlight = if focused { t.selected(true) } else { t.accent().add_modifier(Modifier::BOLD) };
        Tabs::new(titles.iter().map(|s| Line::raw(s.clone())))
            .select(self.selected)
            .style(t.muted())
            .highlight_style(highlight)
            .divider(t.sym.divider)
            .render(area, buf);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::components::testing::{key, render, theme};

    #[test]
    fn the_arrows_open_the_next_tab_round() {
        let t = theme();
        let titles = ["General", "Display"].map(String::from).to_vec();
        let mut tabs = TabBar::new(2);
        assert_eq!(render(20, 1, |a, b| tabs.render(a, b, &t, true, &titles))[0], " General │ Display  ");
        let mut buf = Buffer::empty(Rect::new(0, 0, 20, 1));
        tabs.render(buf.area, &mut buf, &t, true, &titles);
        assert_eq!(buf[(2, 0)].bg, t.p.accent, "the open tab stands out");
        assert_eq!(buf[(12, 0)].fg, t.p.text_muted, "the others are muted");
        assert!(tabs.handle(&key(KeyCode::Right)));
        assert_eq!(tabs.selected, 1);
        assert!(tabs.handle(&key(KeyCode::Right)));
        assert_eq!(tabs.selected, 0);
        assert!(tabs.handle(&key(KeyCode::Left)));
        assert_eq!(tabs.selected, 1);
        assert!(!tabs.handle(&key(KeyCode::Down)));
        assert_eq!(TabBar::places(&titles), [(Rect::new(0, 0, 9, 1), 0), (Rect::new(10, 0, 9, 1), 1)]);
    }
}
