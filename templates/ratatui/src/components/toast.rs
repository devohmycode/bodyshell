//! A notification: a toast at the bottom right of the content that goes away by itself after three seconds.

use std::time::{Duration, Instant};

use ratatui::buffer::Buffer;
use ratatui::layout::Rect;
use ratatui::text::Line;
use ratatui::widgets::{Block, Clear, Padding, Paragraph, Widget};

use crate::text::{width, wrap};
use crate::theme::Theme;

/// What the notification tells.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    /// Something was done.
    Success,
    /// Something failed.
    Danger,
}

#[derive(Clone, Debug)]
pub struct Toast {
    pub text: String,
    pub kind: Kind,
    shown: Instant,
}

impl Toast {
    /// How long a toast stays.
    pub const LIFE: Duration = Duration::from_secs(3);

    pub fn new(text: impl Into<String>, kind: Kind, now: Instant) -> Self {
        Self { text: text.into(), kind, shown: now }
    }

    /// Whether it has gone away at `now`.
    pub fn expired(&self, now: Instant) -> bool {
        now.saturating_duration_since(self.shown) >= Self::LIFE
    }

    /// Draws it at the bottom right of `area`.
    pub fn render(&self, area: Rect, buf: &mut Buffer, t: &Theme) {
        let max = area.width.saturating_sub(2).min(48);
        let lines = wrap(&self.text, max.saturating_sub(4) as usize);
        let w = (lines.iter().map(|l| width(l)).max().unwrap_or(0) as u16 + 4).min(max);
        let h = (lines.len() as u16 + 2).min(area.height);
        let place = Rect::new(area.right().saturating_sub(w + 1), area.bottom().saturating_sub(h), w, h);
        let border = match self.kind {
            Kind::Success => t.success(),
            Kind::Danger => t.danger(),
        };
        Clear.render(place, buf);
        let block = Block::bordered().border_set(t.sym.border).border_style(border).style(t.surface()).padding(Padding::horizontal(1));
        Paragraph::new(lines.into_iter().map(Line::raw).collect::<Vec<_>>()).block(block).render(place, buf);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::components::testing::{render, theme};

    #[test]
    fn the_toast_sits_at_the_bottom_right_and_goes_away_by_itself() {
        let t = theme();
        let now = Instant::now();
        let toast = Toast::new("Saved", Kind::Success, now);
        let rows = render(20, 5, |a, b| toast.render(a, b, &t));
        assert_eq!(&rows[2..], ["          ┌───────┐ ", "          │ Saved │ ", "          └───────┘ "]);
        assert!(!toast.expired(now + Duration::from_millis(2900)));
        assert!(toast.expired(now + Toast::LIFE));
    }
}
