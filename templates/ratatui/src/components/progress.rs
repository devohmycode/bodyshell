//! A progress bar, `████████░░░░░░░░  50%` (`########--------` in ASCII): ← → change it by a tenth, Enter fills it
//! little by little, or stops it.

use std::time::{Duration, Instant};

use ratatui::crossterm::event::{KeyCode, KeyEvent};
use ratatui::style::Modifier;
use ratatui::text::{Line, Span};

use super::is_press;
use crate::theme::Theme;

/// How often a running bar grows, by 2 %.
const STEP: Duration = Duration::from_millis(100);

#[derive(Clone, Debug, Default)]
pub struct Progress {
    /// From 0 to 100.
    pub percent: u16,
    /// Since when the bar fills by itself, if it does.
    running: Option<Instant>,
}

impl Progress {
    /// Changes or starts the bar; returns whether the key was one of the bar's.
    pub fn handle(&mut self, key: &KeyEvent, now: Instant) -> bool {
        match key.code {
            KeyCode::Left | KeyCode::Char('h') => self.percent = self.percent.saturating_sub(10),
            KeyCode::Right | KeyCode::Char('l') => self.percent = (self.percent + 10).min(100),
            _ if is_press(key) => {
                if self.running.is_some() {
                    self.running = None;
                } else {
                    if self.percent >= 100 {
                        self.percent = 0;
                    }
                    self.running = Some(now);
                }
            }
            _ => return false,
        }
        true
    }

    /// Whether the bar fills by itself.
    pub fn running(&self) -> bool {
        self.running.is_some()
    }

    /// Grows a running bar by 2 % for each tenth of a second gone by; it stops when full.
    pub fn tick(&mut self, now: Instant) {
        let Some(since) = self.running else { return };
        let steps = (now.saturating_duration_since(since).as_millis() / STEP.as_millis()) as u16;
        if steps == 0 {
            return;
        }
        self.percent = (self.percent + steps * 2).min(100);
        self.running = if self.percent >= 100 { None } else { Some(since + STEP * steps as u32) };
    }

    /// The bar, `width` columns wide with its percentage.
    pub fn line(&self, width: u16, focused: bool, t: &Theme) -> Line<'static> {
        let cells = width.saturating_sub(6) as usize;
        let full = cells * self.percent as usize / 100;
        let bar_style = if focused { t.accent().add_modifier(Modifier::BOLD) } else { t.accent() };
        Line::from(vec![
            Span::styled(t.sym.bar_full.repeat(full), bar_style),
            Span::styled(t.sym.bar_empty.repeat(cells - full), t.muted()),
            Span::styled(format!(" {:>3}%", self.percent), t.text()),
        ])
    }
}

#[cfg(test)]
mod tests {
    use ratatui::widgets::Widget;

    use super::*;
    use crate::components::testing::{key, render, theme};
    use crate::theme::ColorDepth;

    #[test]
    fn the_arrows_change_the_bar_and_enter_fills_it_over_time() {
        let t = theme();
        let now = Instant::now();
        let mut p = Progress::default();
        assert!(p.handle(&key(KeyCode::Right), now));
        assert!(p.handle(&key(KeyCode::Right), now));
        assert_eq!(render(16, 1, |a, b| p.line(16, true, &t).render(a, b))[0], "██░░░░░░░░  20% ");
        let ascii = Theme::new(true, ColorDepth::TrueColor, true);
        assert_eq!(render(16, 1, |a, b| p.line(16, false, &ascii).render(a, b))[0], "##--------  20% ");
        assert!(p.handle(&key(KeyCode::Enter), now));
        assert!(p.running());
        p.tick(now + Duration::from_millis(250));
        assert_eq!(p.percent, 24);
        p.tick(now + Duration::from_secs(10));
        assert_eq!((p.percent, p.running()), (100, false), "a full bar stops");
        assert!(!p.handle(&key(KeyCode::Up), now));
    }
}
