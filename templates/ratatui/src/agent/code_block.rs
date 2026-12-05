//! A code block: the name of its language above it, then its lines with their numbers. A line too long for the area
//! is cut with an ellipsis; nothing scrolls sideways. What an answer or a tool call unfolds; it also works alone.

use ratatui::text::Span;

use super::events::Code;
use super::{Ctx, Row, fit, gap};

/// The block's rows, `indent` columns in; `caret` ends its last line with the mark of a text still arriving.
pub fn rows(code: &Code, indent: u16, caret: bool, ctx: &Ctx) -> Vec<Row> {
    let t = ctx.t;
    let room = ctx.width.saturating_sub(indent) as usize;
    let mut rows = Vec::new();
    if !code.language.is_empty() {
        rows.push(Row::new(vec![gap(indent), Span::styled(code.language.clone(), t.muted())]));
    }
    let digits = code.lines.len().to_string().len();
    for (i, line) in code.lines.iter().enumerate() {
        let prefix = format!("{:>digits$}  ", i + 1);
        let last = i + 1 == code.lines.len();
        let code_room = room.saturating_sub(prefix.len() + usize::from(caret && last));
        let mut spans = vec![gap(indent), Span::styled(prefix, t.muted())];
        spans.extend(fit(vec![(line.clone(), t.text())], code_room, t));
        if caret && last {
            spans.push(Span::styled(t.sym.caret, t.accent()));
        }
        rows.push(Row::new(spans));
    }
    if caret && code.lines.is_empty() {
        rows.push(Row::new(vec![gap(indent), Span::styled(t.sym.caret, t.accent())]));
    }
    rows
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::testing::{ascii, ctx, text, unicode};

    fn code() -> Code {
        Code { language: "rust".into(), lines: ["pub enum Theme {", "    System,", "    Dark,", "    Light"].map(String::from).to_vec() }
    }

    #[test]
    fn the_block_shows_its_language_and_numbered_lines() {
        let t = unicode();
        let rows = rows(&code(), 4, true, &ctx(&t, 40));
        assert_eq!(text(&rows, 40), ["    rust", "    1  pub enum Theme {", "    2      System,", "    3      Dark,", "    4      Light▍"]);
        let t = ascii();
        let rows = super::rows(&code(), 4, true, &ctx(&t, 40));
        assert_eq!(text(&rows, 40)[4], "    4      Light_");
    }

    #[test]
    fn a_long_line_is_cut_at_the_edge() {
        let t = unicode();
        let long = Code { language: String::new(), lines: vec!["let theme = settings.theme.unwrap_or_default();".into()] };
        assert_eq!(text(&rows(&long, 4, false, &ctx(&t, 30)), 30), ["    1  let theme = settings.t…"]);
        let t = ascii();
        assert_eq!(text(&super::rows(&long, 4, false, &ctx(&t, 30)), 30), ["    1  let theme = settings..."]);
    }
}
