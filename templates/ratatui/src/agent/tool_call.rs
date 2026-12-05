//! A tool call: one line with its state mark, the tool's name, a summary of its arguments, and its duration on the
//! right (after the note of its approval, `allowed once`). Unfolded, its arguments and its result: a text of twelve
//! lines at most (then `… 8 more lines`), a diff or code. While it waits for an answer, it is drawn as its approval.

use ratatui::text::Span;

use super::events::{Answer, Code, Diff, Output, State, ToolCall};
use super::{Ctx, Row, approval, code_block, diff, fit, gap, plan, seconds, selected};
use crate::i18n::{tr, tr_with};
use crate::text::width;

/// The most lines of a result an unfolded call shows.
pub const MAX_LINES: usize = 12;

/// The note an answered approval leaves on the call's line.
pub fn note(answer: Answer) -> &'static str {
    match answer {
        Answer::Once => tr("allowed once"),
        Answer::Always => tr("always allowed"),
        Answer::Deny => tr("denied"),
    }
}

/// The call's rows, `indent` columns in; `fold` is its number among the blocks that fold, when it folds.
pub fn rows(call: &ToolCall, indent: u16, fold: Option<usize>, ctx: &Ctx) -> Vec<Row> {
    if let Some(question) = &call.approval {
        return approval::rows(&call.name, question, indent, ctx);
    }
    let t = ctx.t;
    // on the right: the note of its approval and its duration (the time so far while it runs)
    let time = match (call.state, call.duration) {
        (State::Waiting | State::Cancelled, _) => None,
        (_, Some(d)) => Some(seconds(d)),
        (State::Running, None) => Some(seconds(ctx.now.saturating_sub(call.started))),
        (_, None) => None,
    };
    let right: Vec<String> = call.answer.map(|a| note(a).to_string()).into_iter().chain(time).collect();
    let right = right.join(&format!(" {} ", t.sym.dot));
    let right_w = width(&right);
    // on the left: mark, name, summary, and the counts of a diff
    let room = (ctx.width.saturating_sub(indent) as usize).saturating_sub(2 + if right_w > 0 { right_w + 1 } else { 0 });
    let mut pieces = vec![(call.name.clone(), t.text())];
    if !call.summary.is_empty() {
        pieces.push((format!("  {}", call.summary), t.text()));
    }
    let mut spans = vec![gap(indent), plan::mark(call.state, t), Span::raw(" ")];
    spans.extend(fit(pieces, room, t));
    if let Some(Output::Diff(d)) = &call.output {
        let counts = diff::counts(d, t);
        let counts_w: usize = counts.iter().map(|s| s.width()).sum();
        let used: usize = spans.iter().map(|s| s.width()).sum();
        if used + 2 + counts_w + right_w < ctx.width as usize {
            spans.push(Span::raw("  "));
            spans.extend(counts);
        }
    }
    let used: usize = spans.iter().map(|s| s.width()).sum();
    if right_w > 0 {
        spans.push(Span::raw(" ".repeat((ctx.width as usize).saturating_sub(used + right_w))));
        spans.push(Span::styled(right, t.muted()));
    }
    let mut head = Row::new(spans);
    head.fold = fold;
    if fold.is_some() && fold == ctx.selected {
        head = selected(head, indent as usize, ctx.width, t);
    }
    let mut rows = vec![head];
    if !call.open {
        return rows;
    }
    let inner = indent + 4;
    let room = ctx.width.saturating_sub(inner) as usize;
    for line in call.args.lines() {
        let mut spans = vec![gap(inner)];
        spans.extend(fit(vec![(line.to_string(), t.muted())], room, t));
        rows.push(Row::new(spans));
    }
    let more = match &call.output {
        Some(Output::Text(text)) => {
            let lines: Vec<&str> = text.lines().collect();
            for line in lines.iter().take(MAX_LINES) {
                let mut spans = vec![gap(inner)];
                spans.extend(fit(vec![(line.to_string(), t.text())], room, t));
                rows.push(Row::new(spans));
            }
            lines.len().saturating_sub(MAX_LINES)
        }
        Some(Output::Diff(d)) => {
            let shown = Diff { path: d.path.clone(), lines: d.lines.iter().take(MAX_LINES).cloned().collect() };
            rows.extend(diff::rows(&shown, inner, false, ctx));
            d.lines.len().saturating_sub(MAX_LINES)
        }
        Some(Output::Code(code)) => {
            let shown = Code { language: code.language.clone(), lines: code.lines.iter().take(MAX_LINES).cloned().collect() };
            rows.extend(code_block::rows(&shown, inner, false, ctx));
            code.lines.len().saturating_sub(MAX_LINES)
        }
        None => 0,
    };
    if more > 0 {
        let label = if more == 1 { tr("1 more line").to_string() } else { tr_with("{count} more lines", &[("count", &more)]) };
        rows.push(Row::new(vec![gap(inner), Span::styled(format!("{} {label}", t.sym.ellipsis), t.muted())]));
    }
    rows
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::*;
    use crate::agent::events::{Approval, Change, DiffLine, Risk};
    use crate::agent::testing::{ascii, ctx, text, unicode};

    fn call(name: &str, summary: &str) -> ToolCall {
        ToolCall {
            id: "t1".into(),
            name: name.into(),
            summary: summary.into(),
            args: String::new(),
            state: State::Done,
            started: Duration::from_secs(8),
            duration: Some(Duration::from_millis(200)),
            output: None,
            approval: None,
            answer: None,
            open: false,
        }
    }

    #[test]
    fn the_line_has_the_mark_the_tool_its_summary_and_its_duration_on_the_right() {
        let t = unicode();
        let c = call("read_file", "src/settings.rs");
        assert_eq!(text(&rows(&c, 2, None, &ctx(&t, 56)), 56), ["  ✓ read_file  src/settings.rs                     0.2 s"]);
        let t = ascii();
        assert_eq!(text(&super::rows(&c, 2, None, &ctx(&t, 56)), 56), ["  + read_file  src/settings.rs                     0.2 s"]);
        // running: the time so far
        let running = ToolCall { state: State::Running, duration: None, ..c.clone() };
        assert_eq!(text(&super::rows(&running, 2, None, &ctx(&t, 56)), 56)[0], "  * read_file  src/settings.rs                     2.0 s");
    }

    #[test]
    fn an_answered_call_keeps_a_note_and_a_diff_its_counts() {
        let t = unicode();
        let line = |change, number, text: &str| DiffLine { change, number, text: text.into() };
        let d = Diff { path: "src/settings.rs".into(), lines: vec![line(Change::Removed, 13, "a"), line(Change::Added, 13, "b")] };
        let c = ToolCall {
            answer: Some(Answer::Once),
            output: Some(Output::Diff(d)),
            duration: Some(Duration::from_millis(100)),
            ..call("edit_file", "src/settings.rs")
        };
        assert_eq!(
            text(&rows(&c, 2, Some(1), &ctx(&t, 90)), 90),
            ["  ✓ edit_file  src/settings.rs  +1 -1                                 allowed once · 0.1 s"]
        );
        let open = ToolCall { open: true, ..c };
        let lines = text(&rows(&open, 2, Some(1), &ctx(&t, 90)), 90);
        assert_eq!(&lines[1..], ["      src/settings.rs", "      13 - a", "      13 + b"]);
        let t = ascii();
        assert!(text(&super::rows(&open, 2, Some(1), &ctx(&t, 90)), 90)[0].ends_with("allowed once - 0.1 s"));
    }

    #[test]
    fn an_unfolded_text_result_stops_at_twelve_lines() {
        let t = unicode();
        let result: String = (1..=20).map(|i| format!("line {i}\n")).collect();
        let c = ToolCall { args: "path: src/settings.rs".into(), output: Some(Output::Text(result)), open: true, ..call("read_file", "src/settings.rs") };
        let lines = text(&rows(&c, 2, Some(0), &ctx(&t, 56)), 56);
        assert_eq!(lines[1], "      path: src/settings.rs");
        assert_eq!(lines[2], "      line 1");
        assert_eq!(lines[13], "      line 12");
        assert_eq!(lines[14], "      … 8 more lines");
        assert_eq!(lines.len(), 15);
        let t = ascii();
        assert_eq!(text(&super::rows(&c, 2, Some(0), &ctx(&t, 56)), 56)[14], "      ... 8 more lines");
    }

    #[test]
    fn an_unfolded_code_result_shows_numbered_lines_and_stops_at_twelve_too() {
        let t = unicode();
        let code = Code { language: "rust".into(), lines: (1..=13).map(|i| format!("// line {i}")).collect() };
        let c = ToolCall { output: Some(Output::Code(code)), open: true, ..call("read_file", "src/settings.rs") };
        let lines = text(&rows(&c, 2, Some(0), &ctx(&t, 56)), 56);
        assert_eq!((lines[1].as_str(), lines[2].as_str()), ("      rust", "       1  // line 1"));
        assert_eq!(lines.last().map(String::as_str), Some("      … 1 more line"));
    }

    #[test]
    fn a_call_that_waits_for_an_answer_is_drawn_as_its_approval() {
        let t = unicode();
        let c = ToolCall {
            state: State::Waiting,
            duration: None,
            approval: Some(Approval { touches: "src/settings.rs".into(), risk: Risk::Low }),
            ..call("edit_file", "src/settings.rs")
        };
        assert!(text(&rows(&c, 2, None, &ctx(&t, 56)), 56)[0].starts_with("  ┌ Allow edit_file? "));
    }
}
