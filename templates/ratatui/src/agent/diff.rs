//! A change to a file: its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a
//! removed one. The signs carry the meaning, so a diff reads the same without colours. What a tool call unfolds; it
//! also works alone.

use ratatui::text::Span;

use super::events::{Change, Diff};
use super::{Ctx, Row, fit, gap};
use crate::theme::Theme;

/// `+2 -1`: how many lines were added and removed, in their colours.
pub fn counts(diff: &Diff, t: &Theme) -> Vec<Span<'static>> {
    let (added, removed) = diff.counts();
    vec![Span::styled(format!("+{added}"), t.success()), Span::raw(" "), Span::styled(format!("-{removed}"), t.danger())]
}

/// The diff's rows, `indent` columns in. `with_counts` puts `+2 -1` after the path (a tool call shows them on its own
/// line instead).
pub fn rows(diff: &Diff, indent: u16, with_counts: bool, ctx: &Ctx) -> Vec<Row> {
    let t = ctx.t;
    let room = ctx.width.saturating_sub(indent) as usize;
    let mut head = vec![gap(indent)];
    head.extend(fit(vec![(diff.path.clone(), t.text())], room, t));
    if with_counts {
        head.push(Span::raw("  "));
        head.extend(counts(diff, t));
    }
    let mut rows = vec![Row::new(head)];
    let digits = diff.lines.iter().map(|l| l.number.to_string().len()).max().unwrap_or(1);
    for line in &diff.lines {
        let (sign, number_style, style) = match line.change {
            Change::Same => (" ", t.muted(), t.text()),
            Change::Added => ("+", t.success(), t.success()),
            Change::Removed => ("-", t.danger(), t.danger()),
        };
        let prefix = format!("{:>digits$} {sign} ", line.number);
        let code_room = room.saturating_sub(prefix.len());
        let mut spans = vec![gap(indent), Span::styled(prefix, number_style)];
        spans.extend(fit(vec![(line.text.clone(), style)], code_room, t));
        rows.push(Row::new(spans));
    }
    rows
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::events::DiffLine;
    use crate::agent::testing::{ascii, ctx, text, unicode};

    fn diff() -> Diff {
        let line = |change, number, text: &str| DiffLine { change, number, text: text.into() };
        Diff {
            path: "src/settings.rs".into(),
            lines: vec![
                line(Change::Same, 12, "pub struct Settings {"),
                line(Change::Removed, 13, "    pub theme: String,"),
                line(Change::Added, 13, "    pub theme: Theme,"),
                line(Change::Same, 14, "    pub language: String, // the language of the interface"),
            ],
        }
    }

    #[test]
    fn the_diff_shows_its_path_counts_and_numbered_lines() {
        let t = unicode();
        let rows = rows(&diff(), 4, true, &ctx(&t, 44));
        assert_eq!(
            text(&rows, 44),
            [
                "    src/settings.rs  +1 -1",
                "    12   pub struct Settings {",
                "    13 -     pub theme: String,",
                "    13 +     pub theme: Theme,",
                "    14       pub language: String, // the l…"
            ]
        );
        assert_eq!(rows[3].line.spans[1].style, t.success());
        assert_eq!(rows[2].line.spans[1].style, t.danger());
        let t = ascii();
        let rows = super::rows(&diff(), 4, false, &ctx(&t, 44));
        assert_eq!(text(&rows, 44)[0], "    src/settings.rs");
        assert_eq!(text(&rows, 44)[4], "    14       pub language: String, // the...");
    }
}
