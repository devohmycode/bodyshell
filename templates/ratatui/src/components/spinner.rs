//! A spinner beside a label, `⠋ Working…` (`| Working...` in ASCII), one frame every tenth of a second while it
//! turns: Enter or Space starts and stops it.

use std::time::{Duration, Instant};

use ratatui::crossterm::event::KeyEvent;
use ratatui::text::{Line, Span};

use super::is_press;
use crate::theme::Theme;

const FRAME: Duration = Duration::from_millis(100);

#[derive(Clone, Debug, Default)]
pub struct Spinner {
    /// Since when it turns, if it does.
    since: Option<Instant>,
}

impl Spinner {
    /// Starts or stops it; returns whether the key was one of the spinner's.
    pub fn handle(&mut self, key: &KeyEvent, now: Instant) -> bool {
        if is_press(key) {
            self.since = if self.since.is_some() { None } else { Some(now) };
        }
        is_press(key)
    }

    pub fn turning(&self) -> bool {
        self.since.is_some()
    }

    /// The frame shown at `now`.
    pub fn frame(&self, now: Instant, t: &Theme) -> &'static str {
        let frames = t.sym.spinner;
        let i = self.since.map_or(0, |s| (now.saturating_duration_since(s).as_millis() / FRAME.as_millis()) as usize);
        frames[i % frames.len()]
    }

    pub fn line(&self, now: Instant, label: &str, focused: bool, t: &Theme) -> Line<'static> {
        let style = if self.turning() { t.accent() } else { t.muted() };
        let label_style = if focused { t.focus() } else { t.text() };
        Line::from(vec![Span::styled(self.frame(now, t), style), Span::raw(" "), Span::styled(label.to_string(), label_style)])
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
    fn the_spinner_turns_one_frame_every_tenth_of_a_second() {
        let t = theme();
        let now = Instant::now();
        let mut s = Spinner::default();
        assert_eq!(render(10, 1, |a, b| s.line(now, "Stopped", false, &t).render(a, b))[0], "⠋ Stopped ");
        assert!(s.handle(&key(KeyCode::Enter), now));
        assert!(s.turning());
        assert_eq!(s.frame(now + Duration::from_millis(250), &t), "⠹");
        let ascii = Theme::new(true, ColorDepth::TrueColor, true);
        assert_eq!(s.frame(now + Duration::from_millis(100), &ascii), "/");
        assert!(s.handle(&key(KeyCode::Char(' ')), now));
        assert!(!s.turning());
        assert!(!s.handle(&key(KeyCode::Left), now));
    }
}
