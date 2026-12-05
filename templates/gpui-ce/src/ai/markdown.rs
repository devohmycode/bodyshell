//! A little Markdown, enough for an agent's reply and an artifact's preview: headings, paragraphs, lists (with task
//! boxes), quotes, code blocks, rules, and inside a line **bold** and `code`. Parsed in words alone (tested), then
//! drawn on the palette.

use std::ops::Range;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::look;
use crate::theme::{self, Palette};

#[derive(Clone, Debug, PartialEq)]
pub enum Block {
    Heading(u8, String),
    Paragraph(String),
    /// A list item: its number for an ordered list, its box for a task.
    Item { number: Option<u32>, task: Option<bool>, text: String },
    Quote(String),
    Code { lang: String, text: String },
    Rule,
}

/// The blocks of a text. Lines that follow each other make one paragraph; a blank line ends it. Pure.
pub fn parse(src: &str) -> Vec<Block> {
    let mut blocks = Vec::new();
    let mut para: Vec<&str> = Vec::new();
    let mut code: Option<(String, Vec<&str>)> = None;
    let flush = |para: &mut Vec<&str>, blocks: &mut Vec<Block>| {
        if !para.is_empty() {
            blocks.push(Block::Paragraph(para.join(" ")));
            para.clear();
        }
    };
    for line in src.lines() {
        if let Some((lang, lines)) = code.as_mut() {
            if line.trim_start().starts_with("```") {
                blocks.push(Block::Code { lang: std::mem::take(lang), text: lines.join("\n") });
                code = None;
            } else {
                lines.push(line);
            }
            continue;
        }
        let t = line.trim();
        if let Some(lang) = t.strip_prefix("```") {
            flush(&mut para, &mut blocks);
            code = Some((lang.trim().to_string(), Vec::new()));
        } else if t.is_empty() {
            flush(&mut para, &mut blocks);
        } else if let Some((level, text)) = heading(t) {
            flush(&mut para, &mut blocks);
            blocks.push(Block::Heading(level, text.to_string()));
        } else if t == "---" || t == "***" {
            flush(&mut para, &mut blocks);
            blocks.push(Block::Rule);
        } else if let Some(text) = t.strip_prefix("> ") {
            flush(&mut para, &mut blocks);
            blocks.push(Block::Quote(text.to_string()));
        } else if let Some(text) = t.strip_prefix("- ").or_else(|| t.strip_prefix("* ")) {
            flush(&mut para, &mut blocks);
            let (task, text) = match text.strip_prefix("[ ] ") {
                Some(rest) => (Some(false), rest),
                None => match text.strip_prefix("[x] ").or_else(|| text.strip_prefix("[X] ")) {
                    Some(rest) => (Some(true), rest),
                    None => (None, text),
                },
            };
            blocks.push(Block::Item { number: None, task, text: text.to_string() });
        } else if let Some((n, text)) = numbered(t) {
            flush(&mut para, &mut blocks);
            blocks.push(Block::Item { number: Some(n), task: None, text: text.to_string() });
        } else {
            para.push(t);
        }
    }
    if let Some((lang, lines)) = code {
        // an unclosed fence still shows what it holds
        blocks.push(Block::Code { lang, text: lines.join("\n") });
    }
    flush(&mut para, &mut blocks);
    blocks
}

fn heading(t: &str) -> Option<(u8, &str)> {
    let level = t.bytes().take_while(|b| *b == b'#').count();
    (1..=3).contains(&level).then(|| t[level..].strip_prefix(' ')).flatten().map(|text| (level as u8, text))
}

fn numbered(t: &str) -> Option<(u32, &str)> {
    let digits = t.bytes().take_while(u8::is_ascii_digit).count();
    if digits == 0 {
        return None;
    }
    let n = t[..digits].parse().ok()?;
    t[digits..].strip_prefix(". ").map(|rest| (n, rest))
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Span {
    Bold,
    Code,
}

/// A line's text without its `**` and backticks, and where its bold and code runs are in it (bytes). Pure.
pub fn inline(src: &str) -> (String, Vec<(Range<usize>, Span)>) {
    let mut out = String::with_capacity(src.len());
    let mut spans = Vec::new();
    let mut rest = src;
    while !rest.is_empty() {
        let next_bold = rest.find("**");
        let next_code = rest.find('`');
        let (at, marker, kind) = match (next_bold, next_code) {
            (Some(b), Some(c)) if c < b => (c, "`", Span::Code),
            (Some(b), _) => (b, "**", Span::Bold),
            (None, Some(c)) => (c, "`", Span::Code),
            (None, None) => break,
        };
        let after = &rest[at + marker.len()..];
        match after.find(marker) {
            Some(end) if end > 0 => {
                out.push_str(&rest[..at]);
                let start = out.len();
                out.push_str(&after[..end]);
                spans.push((start..out.len(), kind));
                rest = &after[end + marker.len()..];
            }
            _ => {
                // a lone marker is text
                out.push_str(&rest[..at + marker.len()]);
                rest = after;
            }
        }
    }
    out.push_str(rest);
    (out, spans)
}

/// A line with its bold and code runs drawn.
pub fn line(p: &Palette, src: &str) -> StyledText {
    let (text, spans) = inline(src);
    let code_bg = look::code_bg(p);
    let code_ink = if p.dark { look::ink(p, look::Hue::Violet) } else { look::ink(p, look::Hue::Violet) };
    StyledText::new(text).with_highlights(spans.into_iter().map(move |(range, kind)| {
        let style = match kind {
            Span::Bold => HighlightStyle { font_weight: Some(FontWeight::SEMIBOLD), ..Default::default() },
            Span::Code => HighlightStyle { background_color: Some(code_bg), color: Some(code_ink), ..Default::default() },
        };
        (range, style)
    }))
}

/// The blocks of a text, drawn as a column: what a reply or a document's preview shows.
pub fn render(p: &Palette, src: &str) -> Div {
    let blocks = parse(src);
    let mut col = div().flex().flex_col().gap_2().w_full().min_w_0();
    for block in blocks {
        let el: AnyElement = match block {
            Block::Heading(level, text) => {
                let size = match level {
                    1 => px(22.),
                    2 => px(17.),
                    _ => px(14.),
                };
                div().pt(px(if level == 1 { 4. } else { 8. })).text_size(size).font_weight(FontWeight::SEMIBOLD).child(line(p, &text)).into_any_element()
            }
            Block::Paragraph(text) => div().text_sm().child(line(p, &text)).into_any_element(),
            Block::Item { number, task, text } => {
                let marker: AnyElement = match (number, task) {
                    (_, Some(done)) => div()
                        .size(px(14.))
                        .mt(px(2.))
                        .flex()
                        .items_center()
                        .justify_center()
                        .rounded(px(4.))
                        .border_1()
                        .border_color(if done { p.accent } else { p.border })
                        .when(done, |d| d.bg(p.accent).child(Icon::new(L::Check).size(px(10.)).text_color(p.accent_text)))
                        .into_any_element(),
                    (Some(n), None) => div().min_w(px(16.)).text_sm().text_color(p.text_tertiary).child(format!("{n}.")).into_any_element(),
                    (None, None) => div().size(px(4.)).mt(px(8.)).mx(px(5.)).rounded_full().bg(p.text_secondary).into_any_element(),
                };
                let done = task == Some(true);
                look::h_flex_row()
                    .items_start()
                    .gap_2()
                    .pl_1()
                    .child(marker)
                    .child(div().flex_1().min_w_0().text_sm().when(done, |d| d.text_color(p.text_secondary).line_through()).child(line(p, &text)))
                    .into_any_element()
            }
            Block::Quote(text) => div().pl_3().border_l_2().border_color(p.border).text_sm().text_color(p.text_secondary).child(line(p, &text)).into_any_element(),
            Block::Code { lang, text } => div()
                .flex()
                .flex_col()
                .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
                .bg(look::code_bg(p))
                .border_1()
                .border_color(p.divider)
                .overflow_hidden()
                .when(!lang.is_empty(), |d| d.child(div().px_3().pt_2().text_xs().text_color(p.text_tertiary).child(lang)))
                .child(div().px_3().py_2().font_family(look::mono()).text_xs().text_color(p.text).child(text))
                .into_any_element(),
            Block::Rule => look::rule(p).my_1().into_any_element(),
        };
        col = col.child(el);
    }
    col
}

#[cfg(test)]
mod tests {
    use super::{Block, Span, inline, parse};

    #[test]
    fn blocks_are_read_as_markdown_writes_them() {
        let doc = "# Plan\n\nFirst line\nsame paragraph\n\n- one\n- [x] done\n- [ ] todo\n2. second\n> quoted\n---\n```rust\nfn main() {}\n```";
        let b = parse(doc);
        assert_eq!(b[0], Block::Heading(1, "Plan".into()));
        assert_eq!(b[1], Block::Paragraph("First line same paragraph".into()));
        assert_eq!(b[2], Block::Item { number: None, task: None, text: "one".into() });
        assert_eq!(b[3], Block::Item { number: None, task: Some(true), text: "done".into() });
        assert_eq!(b[4], Block::Item { number: None, task: Some(false), text: "todo".into() });
        assert_eq!(b[5], Block::Item { number: Some(2), task: None, text: "second".into() });
        assert_eq!(b[6], Block::Quote("quoted".into()));
        assert_eq!(b[7], Block::Rule);
        assert_eq!(b[8], Block::Code { lang: "rust".into(), text: "fn main() {}".into() });
        assert_eq!(parse("####no").len(), 1, "four hashes are a paragraph");
    }

    #[test]
    fn bold_and_code_lose_their_markers() {
        let (text, spans) = inline("Run **cargo test** then `git push` now");
        assert_eq!(text, "Run cargo test then git push now");
        assert_eq!(spans, vec![(4..14, Span::Bold), (20..28, Span::Code)]);
        assert_eq!(inline("a ** b").0, "a ** b", "a lone marker stays");
        assert_eq!(inline("`**not bold**`").1, vec![(0..12, Span::Code)]);
    }
}
