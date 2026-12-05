//! A message: one turn, the speaker's name on its own line (`You` in the accent colour, `Assistant` in bold), then its
//! blocks in the order they came, indented by two columns.

use ratatui::text::Span;

use super::events::{Block, State, Turn, Who};
use super::{Ctx, Row, gap, plan, reasoning, streaming, tool_call};
use crate::i18n::tr;
use crate::text::wrap;

/// The turn's rows. `fold` counts the blocks that fold before this turn, and is moved past this turn's.
pub fn rows(turn: &Turn, fold: &mut usize, ctx: &Ctx) -> Vec<Row> {
    let t = ctx.t;
    let who = match turn.who {
        Who::You => Span::styled(tr("You"), t.accent()),
        Who::Assistant => Span::styled(tr("Assistant"), t.bold()),
    };
    let mut rows = vec![Row::new(vec![who])];
    for block in &turn.blocks {
        let number = block.foldable().then(|| {
            *fold += 1;
            *fold - 1
        });
        match block {
            Block::Text { text, streaming } => rows.extend(streaming::rows(text, *streaming, 2, ctx)),
            Block::Reasoning { text, started, took, open } => rows.extend(reasoning::rows(text, *started, *took, *open, 2, number, ctx)),
            Block::Plan(tasks) => rows.extend(plan::rows(tasks, 2, ctx)),
            Block::Tool(call) => rows.extend(tool_call::rows(call, 2, number, ctx)),
            Block::Error(message) => {
                for (i, line) in wrap(message, ctx.width.saturating_sub(4) as usize).into_iter().enumerate() {
                    let mark = if i == 0 { plan::mark(State::Failed, t) } else { Span::raw(" ") };
                    rows.push(Row::new(vec![gap(2), mark, Span::raw(" "), Span::styled(line, t.danger())]));
                }
            }
        }
    }
    rows
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::*;
    use crate::agent::events::Task;
    use crate::agent::testing::{ascii, ctx, text, unicode};

    fn turn() -> Turn {
        Turn {
            who: Who::Assistant,
            blocks: vec![
                Block::Reasoning { text: "Two places.".into(), started: Duration::ZERO, took: Some(Duration::from_secs(4)), open: false },
                Block::Text { text: "I'll rename the module.".into(), streaming: false },
                Block::Plan(vec![Task { title: "Read the module".into(), state: State::Done }]),
                Block::Error("The model is not reachable.".into()),
            ],
        }
    }

    #[test]
    fn a_turn_names_who_speaks_then_its_blocks_in_order() {
        let t = unicode();
        let mut fold = 0;
        let rows = rows(&turn(), &mut fold, &ctx(&t, 40));
        assert_eq!(
            text(&rows, 40),
            ["Assistant", "  ▸ Thought for 4 s", "  I'll rename the module.", "  Plan 1/1", "    ✓ Read the module", "  ✗ The model is not reachable."]
        );
        assert_eq!(fold, 1, "the reasoning folds");
        assert_eq!(rows[1].fold, Some(0));
        let you = Turn { who: Who::You, blocks: vec![Block::Text { text: "Rename it.".into(), streaming: false }] };
        let rows = super::rows(&you, &mut fold, &ctx(&t, 40));
        assert_eq!(text(&rows, 40), ["You", "  Rename it."]);
        assert_eq!(rows[0].line.spans[0].style, t.accent());
        let t = ascii();
        let lines = text(&super::rows(&turn(), &mut 0, &ctx(&t, 40)), 40);
        assert_eq!(
            (lines[1].as_str(), lines[4].as_str(), lines[5].as_str()),
            ("  > Thought for 4 s", "    + Read the module", "  x The model is not reachable.")
        );
    }
}
