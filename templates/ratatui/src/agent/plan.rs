//! The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark. The marks are the
//! same for a tool call: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII).

use ratatui::text::Span;

use super::events::{State, Task};
use super::{Ctx, Row, fit, gap};
use crate::i18n::tr_with;
use crate::theme::Theme;

/// The mark of a state, in its colour.
pub fn mark(state: State, t: &Theme) -> Span<'static> {
    let (i, style) = match state {
        State::Waiting => (0, t.muted()),
        State::Running => (1, t.accent()),
        State::Done => (2, t.success()),
        State::Failed => (3, t.danger()),
        State::Cancelled => (4, t.muted()),
    };
    Span::styled(t.sym.states[i], style)
}

/// The plan's rows, `indent` columns in; its tasks two columns further.
pub fn rows(tasks: &[Task], indent: u16, ctx: &Ctx) -> Vec<Row> {
    let t = ctx.t;
    let done = tasks.iter().filter(|task| task.state == State::Done).count();
    let count = tr_with("Plan {done}/{total}", &[("done", &done), ("total", &tasks.len())]);
    let mut rows = vec![Row::new(vec![gap(indent), Span::styled(count, t.text())])];
    let room = ctx.width.saturating_sub(indent + 4) as usize;
    for task in tasks {
        let mut spans = vec![gap(indent + 2), mark(task.state, t), Span::raw(" ")];
        spans.extend(fit(vec![(task.title.clone(), t.text())], room, t));
        rows.push(Row::new(spans));
    }
    rows
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::testing::{ascii, ctx, text, unicode};

    fn tasks() -> Vec<Task> {
        let task = |title: &str, state| Task { title: title.into(), state };
        vec![
            task("Read the module", State::Done),
            task("Rename it", State::Running),
            task("Run the tests", State::Waiting),
            task("Ship", State::Failed),
            task("Celebrate", State::Cancelled),
        ]
    }

    #[test]
    fn the_plan_counts_its_tasks_and_marks_each_one() {
        let t = unicode();
        let rows = text(&rows(&tasks(), 2, &ctx(&t, 40)), 40);
        assert_eq!(rows, ["  Plan 1/5", "    ✓ Read the module", "    ● Rename it", "    ○ Run the tests", "    ✗ Ship", "    – Celebrate"]);
        let t = ascii();
        let rows = text(&super::rows(&tasks(), 2, &ctx(&t, 40)), 40);
        assert_eq!(rows, ["  Plan 1/5", "    + Read the module", "    * Rename it", "    o Run the tests", "    x Ship", "    - Celebrate"]);
    }

    #[test]
    fn each_state_has_its_colour() {
        let t = unicode();
        assert_eq!(mark(State::Done, &t).style, t.success());
        assert_eq!(mark(State::Running, &t).style, t.accent());
        assert_eq!(mark(State::Failed, &t).style, t.danger());
        assert_eq!(mark(State::Waiting, &t).style, t.muted());
    }
}
