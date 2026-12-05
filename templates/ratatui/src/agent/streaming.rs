//! Streaming text: an answer that arrives in pieces, wrapped at the width of the area, with a `▍` mark at its end
//! while it comes. The code between two ``` fences is drawn as a code block; nothing else is read as Markdown.

use ratatui::text::Span;

use super::events::Code;
use super::{Ctx, Row, code_block, gap};
use crate::text::{width, wrap};

/// A piece of a text: a paragraph, or the code between two fences (the last one may still be open).
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Piece {
    Text(String),
    Code(Code),
}

/// A text cut into its paragraphs and its code blocks.
pub fn pieces(text: &str) -> Vec<Piece> {
    let mut pieces = Vec::new();
    let mut paragraph: Vec<&str> = Vec::new();
    let mut code: Option<Code> = None;
    let flush = |paragraph: &mut Vec<&str>, pieces: &mut Vec<Piece>| {
        let text = paragraph.join("\n");
        let text = text.trim_matches('\n');
        if !text.is_empty() {
            pieces.push(Piece::Text(text.to_string()));
        }
        paragraph.clear();
    };
    for line in text.split('\n') {
        match (&mut code, line.trim_start().strip_prefix("```")) {
            (None, Some(language)) => {
                flush(&mut paragraph, &mut pieces);
                code = Some(Code { language: language.trim().to_string(), lines: Vec::new() });
            }
            (Some(_), Some(_)) => pieces.push(Piece::Code(code.take().expect("a block is open"))),
            (Some(block), None) => block.lines.push(line.to_string()),
            (None, None) => paragraph.push(line),
        }
    }
    match code {
        Some(mut block) => {
            // a fence just opened has no line yet, not an empty one
            if block.lines.last().is_some_and(|l| l.is_empty()) && text.ends_with('\n') {
                block.lines.pop();
            }
            pieces.push(Piece::Code(block));
        }
        None => flush(&mut paragraph, &mut pieces),
    }
    pieces
}

/// The text's rows, `indent` columns in; its code blocks two columns further.
pub fn rows(text: &str, streaming: bool, indent: u16, ctx: &Ctx) -> Vec<Row> {
    let t = ctx.t;
    let pieces = pieces(text);
    let mut rows = Vec::new();
    for (i, piece) in pieces.iter().enumerate() {
        let last = i + 1 == pieces.len();
        match piece {
            Piece::Text(text) => {
                for line in wrap(text, ctx.width.saturating_sub(indent) as usize) {
                    rows.push(Row::new(vec![gap(indent), Span::styled(line, t.text())]));
                }
            }
            Piece::Code(code) => rows.extend(code_block::rows(code, indent + 2, streaming && last, ctx)),
        }
    }
    let ends_in_code = matches!(pieces.last(), Some(Piece::Code(_)));
    if streaming && !ends_in_code {
        // the mark goes after the last word, or on a row of its own when the row is full
        let caret = Span::styled(t.sym.caret, t.accent());
        match rows.last_mut() {
            Some(row) if row.line.width() + width(t.sym.caret) <= ctx.width as usize => row.line.spans.push(caret),
            _ => rows.push(Row::new(vec![gap(indent), caret])),
        }
    }
    rows
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::testing::{ascii, ctx, text, unicode};

    #[test]
    fn the_text_wraps_and_ends_with_the_mark_while_it_comes() {
        let t = unicode();
        let rows = rows("I'll rename the module, then run the tests.", true, 2, &ctx(&t, 30));
        assert_eq!(text(&rows, 30), ["  I'll rename the module, then", "  run the tests.▍"]);
        assert_eq!(text(&super::rows("Done.", false, 2, &ctx(&t, 30)), 30), ["  Done."]);
        let t = ascii();
        assert_eq!(text(&super::rows("Done.", true, 2, &ctx(&t, 30)), 30), ["  Done._"]);
    }

    #[test]
    fn code_between_fences_is_a_code_block() {
        let t = unicode();
        let answer = "It is an enum:\n```rust\npub enum Theme {\n    Light";
        assert_eq!(
            pieces(answer),
            [Piece::Text("It is an enum:".into()), Piece::Code(Code { language: "rust".into(), lines: vec!["pub enum Theme {".into(), "    Light".into()] })]
        );
        assert_eq!(text(&rows(answer, true, 2, &ctx(&t, 30)), 30), ["  It is an enum:", "    rust", "    1  pub enum Theme {", "    2      Light▍"]);
        let done = "It is an enum:\n```rust\npub enum Theme {}\n```\nThat is all.";
        assert_eq!(text(&rows(done, false, 2, &ctx(&t, 30)), 30), ["  It is an enum:", "    rust", "    1  pub enum Theme {}", "  That is all."]);
        assert_eq!(pieces("```rust\n"), [Piece::Code(Code { language: "rust".into(), lines: vec![] })]);
    }
}
