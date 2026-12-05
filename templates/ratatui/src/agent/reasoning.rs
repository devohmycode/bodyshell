//! The reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded (`▾`), its
//! text under it, in muted text.

use std::time::Duration;

use ratatui::text::Span;

use super::{Ctx, Row, gap, selected};
use crate::i18n::{tr, tr_with};
use crate::text::wrap;

/// The reasoning's rows, `indent` columns in. `took` is how long it lasted, once it ended; `fold` its number among
/// the blocks that fold, once it folds.
pub fn rows(text: &str, started: Duration, took: Option<Duration>, open: bool, indent: u16, fold: Option<usize>, ctx: &Ctx) -> Vec<Row> {
    let t = ctx.t;
    let Some(took) = took else {
        let secs = ctx.now.saturating_sub(started).as_secs();
        let label = format!("{}{} {secs} s", tr("Thinking"), t.sym.ellipsis);
        return vec![Row::new(vec![gap(indent), Span::styled(label, t.muted())])];
    };
    let secs = took.as_secs_f64().round() as u64;
    let mark = if open { t.sym.dropdown } else { t.sym.pointer };
    let label = format!("{mark} {}", tr_with("Thought for {seconds} s", &[("seconds", &secs)]));
    let mut head = Row::new(vec![gap(indent), Span::styled(label, t.muted())]);
    head.fold = fold;
    if fold.is_some() && fold == ctx.selected {
        head = selected(head, indent as usize, ctx.width, t);
    }
    let mut rows = vec![head];
    if open {
        for line in wrap(text, ctx.width.saturating_sub(indent + 2) as usize) {
            rows.push(Row::new(vec![gap(indent + 2), Span::styled(line, t.muted())]));
        }
    }
    rows
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::testing::{ascii, ctx, text, unicode};

    const TEXT: &str = "The field is read in two places, and one test names it.";

    #[test]
    fn it_counts_the_seconds_while_the_model_thinks() {
        let t = unicode();
        let rows = rows(TEXT, Duration::from_secs(7), None, false, 2, None, &ctx(&t, 40));
        assert_eq!(text(&rows, 40), ["  Thinking… 3 s"]);
        let t = ascii();
        assert_eq!(text(&super::rows(TEXT, Duration::from_secs(7), None, false, 2, None, &ctx(&t, 40)), 40), ["  Thinking... 3 s"]);
    }

    #[test]
    fn it_folds_once_ended_and_unfolds_to_its_text() {
        let t = unicode();
        let took = Some(Duration::from_millis(4000));
        let folded = rows(TEXT, Duration::ZERO, took, false, 2, Some(0), &ctx(&t, 40));
        assert_eq!(text(&folded, 40), ["  ▸ Thought for 4 s"]);
        assert_eq!(folded[0].fold, Some(0));
        let open = rows(TEXT, Duration::ZERO, took, true, 2, Some(0), &ctx(&t, 40));
        assert_eq!(text(&open, 40), ["  ▾ Thought for 4 s", "    The field is read in two places, and", "    one test names it."]);
        let t = ascii();
        let open = super::rows(TEXT, Duration::ZERO, took, true, 2, Some(0), &ctx(&t, 40));
        assert_eq!(text(&open, 40)[0], "  v Thought for 4 s");
        let folded = super::rows(TEXT, Duration::ZERO, took, false, 2, Some(0), &ctx(&t, 40));
        assert_eq!(text(&folded, 40)[0], "  > Thought for 4 s");
    }

    #[test]
    fn the_focused_block_stands_out() {
        let t = unicode();
        let mut c = ctx(&t, 40);
        c.selected = Some(0);
        let rows = rows(TEXT, Duration::ZERO, Some(Duration::from_secs(4)), false, 2, Some(0), &c);
        assert_eq!(rows[0].line.spans[1].style, t.muted().patch(t.selected(true)));
    }
}
