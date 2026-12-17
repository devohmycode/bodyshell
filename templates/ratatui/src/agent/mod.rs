//! The Agent page's model and components (module `agents`): the conversation as plain data and the pure function
//! that applies an event to it (`events.rs`), the demo that plays a sample exchange (`demo.rs`), and the eleven
//! components the page is drawn with, one per file. No component calls a model: each one draws the state it is given.
//!
//! To plug a real agent in, implement [`Source`] (take a message, give the events that arrived, take the answer to
//! an approval, stop) and give it to the page in place of `demo::Demo` (`pages::agent::AgentPage::new`).
//!
//! Each component's `mod` line below sits in a block of its own, so that the component can be installed alone
//! (`create-bodyshell add`); the conversation's data (`events.rs`) and what the components draw with, in this file,
//! come with each of them.

pub mod events;

// The components, one file each, and the demo.
// @bodyshell:if component:approval
pub mod approval;
// @bodyshell:end
// @bodyshell:if component:code-block
pub mod code_block;
// @bodyshell:end
// @bodyshell:if component:composer
pub mod composer;
// @bodyshell:end
// @bodyshell:if component:conversation
pub mod conversation;
// @bodyshell:end
// @bodyshell:if component:agent-demo
pub mod demo;
// @bodyshell:end
// @bodyshell:if component:diff
pub mod diff;
// @bodyshell:end
// @bodyshell:if component:message
pub mod message;
// @bodyshell:end
// @bodyshell:if component:plan
pub mod plan;
// @bodyshell:end
// @bodyshell:if component:reasoning
pub mod reasoning;
// @bodyshell:end
// @bodyshell:if component:status-line
pub mod status_line;
// @bodyshell:end
// @bodyshell:if component:streaming
pub mod streaming;
// @bodyshell:end
// @bodyshell:if component:tool-call
pub mod tool_call;
// @bodyshell:end

use std::time::Duration;

use ratatui::style::Style;
use ratatui::text::{Line, Span};

use crate::i18n::{self, Lang};
use crate::text::{truncate, width};
use crate::theme::Theme;
use events::{Answer, Event};

/// Where the page's events come from: the demo, or a real agent. Times are the page's clock (`AgentPage::clock`).
pub trait Source {
    /// A message was sent: answer it.
    fn send(&mut self, text: &str, at: Duration);
    /// The events that arrived by `at`, in order, each with the time it happened.
    fn poll(&mut self, at: Duration) -> Vec<(Duration, Event)>;
    /// The person answered the approval of the tool call `id`.
    fn answer(&mut self, id: &str, answer: Answer, at: Duration);
    /// Esc: stop the answer in progress.
    fn stop(&mut self);
    /// Only a demo may inject failures or replay a script.
    fn demo_action(&mut self, _at: Duration, _resume: bool) -> bool {
        false
    }
    /// Whether an answer is in progress (the page then wakes up more often).
    fn busy(&self) -> bool;
}

/// One row of the conversation as drawn.
#[derive(Clone, Debug, Default)]
pub struct Row {
    pub line: Line<'static>,
    /// The foldable block this row is the head of, by its number in the conversation.
    pub fold: Option<usize>,
    /// The approval's choices on this row: first column, column after the last, and the choice's number.
    pub choices: Vec<(u16, u16, usize)>,
}

impl Row {
    pub fn new(spans: Vec<Span<'static>>) -> Self {
        Self { line: Line::from(spans), ..Self::default() }
    }
}

/// What the components draw with: the theme, the conversation's width, the page's clock (for the times that run),
/// the foldable block that has the focus and the approval's focused choice.
#[derive(Clone, Copy, Debug)]
pub struct Ctx<'a> {
    pub t: &'a Theme,
    pub width: u16,
    pub now: Duration,
    pub selected: Option<usize>,
    pub choice: Option<usize>,
}

/// `n` columns of space.
pub fn gap(n: u16) -> Span<'static> {
    Span::raw(" ".repeat(n as usize))
}

/// Pieces of a line that cannot wrap, cut at `room` columns: the piece that does not fit ends with an ellipsis and
/// the ones after it are dropped.
pub fn fit(pieces: Vec<(String, Style)>, room: usize, t: &Theme) -> Vec<Span<'static>> {
    let mut spans = Vec::new();
    let mut used = 0;
    for (text, style) in pieces {
        let w = width(&text);
        if used + w <= room {
            used += w;
            spans.push(Span::styled(text, style));
            continue;
        }
        let cut = truncate(&text, room.saturating_sub(used), t.sym.ellipsis);
        spans.push(Span::styled(cut, style));
        break;
    }
    spans
}

/// A row drawn as the focused block: in the selected style from column `from` to the edge of `width`.
pub fn selected(row: Row, from: usize, width: u16, t: &Theme) -> Row {
    let mut spans = row.line.spans;
    let used: usize = spans.iter().map(|s| s.width()).sum();
    spans.push(Span::raw(" ".repeat((width as usize).saturating_sub(used))));
    let style = t.selected(true);
    let mut col = 0;
    for span in &mut spans {
        if col >= from {
            span.style = span.style.patch(style);
        }
        col += span.width();
    }
    Row { line: Line::from(spans), ..row }
}

/// A number with `digits` decimals, with the decimal separator of the interface's language.
pub fn decimal(value: f64, digits: usize) -> String {
    let text = format!("{value:.digits$}");
    if i18n::lang() == Lang::Fr { text.replace('.', ",") } else { text }
}

/// A duration in seconds with one decimal: `0.2 s` (`0,2 s` in French).
pub fn seconds(d: Duration) -> String {
    format!("{} s", decimal(d.as_secs_f64(), 1))
}

/// A count of tokens, short: `950`, `12.4k`, `200k`, `1.5M`.
pub fn tokens(n: u64) -> String {
    let (value, unit) = match n {
        1_000_000.. => (n as f64 / 1e6, "M"),
        1_000.. => (n as f64 / 1e3, "k"),
        _ => return n.to_string(),
    };
    let text = decimal(value, 1);
    let text = text.strip_suffix(".0").or_else(|| text.strip_suffix(",0")).unwrap_or(&text);
    format!("{text}{unit}")
}

#[cfg(test)]
pub mod testing {
    use std::time::Duration;

    use ratatui::buffer::Buffer;
    use ratatui::layout::Rect;
    use ratatui::widgets::Widget;

    use super::{Ctx, Row};
    use crate::components::testing::rows as buffer_rows;
    use crate::theme::{ColorDepth, Theme};

    pub fn unicode() -> Theme {
        Theme::new(true, ColorDepth::TrueColor, false)
    }

    pub fn ascii() -> Theme {
        Theme::new(true, ColorDepth::TrueColor, true)
    }

    /// The context of a conversation `width` columns wide, nothing focused, at second 10 of the page's clock.
    pub fn ctx(t: &Theme, width: u16) -> Ctx<'_> {
        Ctx { t, width, now: Duration::from_secs(10), selected: None, choice: None }
    }

    /// Rows as text, each `width` columns wide.
    pub fn text(rows: &[Row], width: u16) -> Vec<String> {
        let mut buf = Buffer::empty(Rect::new(0, 0, width, rows.len().max(1) as u16));
        for (i, row) in rows.iter().enumerate() {
            row.line.clone().render(Rect::new(0, i as u16, width, 1), &mut buf);
        }
        buffer_rows(&buf).into_iter().map(|r| r.trim_end().to_string()).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn numbers_are_short_and_take_the_language_s_separator() {
        assert_eq!(tokens(950), "950");
        assert_eq!(tokens(12_400), "12.4k");
        assert_eq!(tokens(200_000), "200k");
        assert_eq!(tokens(1_500_000), "1.5M");
        assert_eq!(seconds(Duration::from_millis(3400)), "3.4 s");
        i18n::set(Lang::Fr);
        assert_eq!(tokens(12_400), "12,4k");
        assert_eq!(tokens(200_000), "200k");
        assert_eq!(seconds(Duration::from_millis(200)), "0,2 s");
        i18n::set(Lang::En);
    }

    #[test]
    fn a_line_that_cannot_wrap_is_cut_with_an_ellipsis() {
        let t = testing::unicode();
        let spans = fit(vec![("read_file".into(), Style::new()), ("  src/settings.rs".into(), Style::new())], 16, &t);
        assert_eq!(spans.iter().map(|s| s.content.to_string()).collect::<String>(), "read_file  src/…");
    }
}
