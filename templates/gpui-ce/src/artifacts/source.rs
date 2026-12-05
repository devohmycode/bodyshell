//! Changes made in the page that go back into its source: a JSON block a sheet or a whiteboard rewrote
//! (`<script type="application/json" id="…">`), a block of a document typed in the preview (`data-edit`). Pure: the
//! text in, the text out, with the smallest change for the editor to apply (so it keeps its scroll and its undo).

use std::ops::Range;

/// A tag of the page, as the scanner reads it.
#[derive(Debug, Clone, PartialEq)]
struct Tag {
    /// Where it starts (`<`) and ends (after `>`).
    start: usize,
    end: usize,
    /// Its name, in lower case.
    name: String,
    closing: bool,
    /// `<br/>`, or an element that never has an end (`<img>`, `<br>`…).
    empty: bool,
    /// Its attributes, the names in lower case.
    attrs: Vec<(String, String)>,
}

/// The elements that never have an end tag.
const VOID: [&str; 14] = ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"];
/// The elements whose text is not markup: what they hold is skipped up to their end tag.
const RAW: [&str; 4] = ["script", "style", "textarea", "title"];

/// The page's tags in their order, comments and the text of scripts and styles left out.
fn tags(html: &str) -> Vec<Tag> {
    let bytes = html.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while let Some(off) = html[i..].find('<') {
        let at = i + off;
        let rest = &html[at..];
        if rest.starts_with("<!--") {
            i = rest.find("-->").map_or(html.len(), |e| at + e + 3);
            continue;
        }
        if rest.starts_with("<!") || rest.starts_with("<?") {
            i = rest.find('>').map_or(html.len(), |e| at + e + 1);
            continue;
        }
        let closing = rest.starts_with("</");
        let name_at = at + if closing { 2 } else { 1 };
        let name_len = bytes[name_at..].iter().take_while(|b| b.is_ascii_alphanumeric() || **b == b'-' || **b == b':').count();
        if name_len == 0 || !bytes[name_at].is_ascii_alphabetic() {
            i = at + 1;
            continue;
        }
        let name = html[name_at..name_at + name_len].to_ascii_lowercase();
        // the attributes, up to the `>` that is not in quotes
        let (attrs, end, self_closed) = read_attrs(html, name_at + name_len);
        let empty = !closing && (self_closed || VOID.contains(&name.as_str()));
        out.push(Tag { start: at, end, name: name.clone(), closing, empty, attrs });
        i = end;
        if !closing && RAW.contains(&name.as_str()) {
            // the text of a script or a style is not markup
            let lower = html[i..].to_ascii_lowercase();
            match lower.find(&format!("</{name}")) {
                Some(e) => i += e,
                None => break,
            }
        }
    }
    out
}

/// The attributes of a tag from `from` (after its name): them, where the tag ends, and whether it ends with `/>`.
fn read_attrs(html: &str, from: usize) -> (Vec<(String, String)>, usize, bool) {
    let bytes = html.as_bytes();
    let mut attrs = Vec::new();
    let mut i = from;
    let n = bytes.len();
    loop {
        while i < n && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        if i >= n {
            return (attrs, n, false);
        }
        match bytes[i] {
            b'>' => return (attrs, i + 1, false),
            b'/' if bytes.get(i + 1) == Some(&b'>') => return (attrs, i + 2, true),
            b'/' => {
                i += 1;
                continue;
            }
            _ => {}
        }
        let name_start = i;
        while i < n && !bytes[i].is_ascii_whitespace() && !matches!(bytes[i], b'=' | b'>' | b'/') {
            i += 1;
        }
        let name = html[name_start..i].to_ascii_lowercase();
        while i < n && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        let mut value = String::new();
        if i < n && bytes[i] == b'=' {
            i += 1;
            while i < n && bytes[i].is_ascii_whitespace() {
                i += 1;
            }
            if i < n && (bytes[i] == b'"' || bytes[i] == b'\'') {
                let q = bytes[i];
                let v_start = i + 1;
                let v_end = html[v_start..].bytes().position(|b| b == q).map_or(n, |p| v_start + p);
                value = html[v_start..v_end].to_string();
                i = (v_end + 1).min(n);
            } else {
                let v_start = i;
                while i < n && !bytes[i].is_ascii_whitespace() && bytes[i] != b'>' {
                    i += 1;
                }
                value = html[v_start..i].to_string();
            }
        }
        if !name.is_empty() {
            attrs.push((name, value));
        }
    }
}

fn attr<'a>(tag: &'a Tag, name: &str) -> Option<&'a str> {
    tag.attrs.iter().find(|(n, _)| n == name).map(|(_, v)| v.as_str())
}

/// Where the content of the element opened by `tags[open]` lies: from after its tag to before its end tag. `None`
/// when its end is missing.
fn content(tags: &[Tag], open: usize) -> Option<Range<usize>> {
    let tag = &tags[open];
    let mut depth = 0usize;
    for t in &tags[open + 1..] {
        if t.name != tag.name || t.empty {
            continue;
        }
        if t.closing {
            if depth == 0 {
                return Some(tag.end..t.start);
            }
            depth -= 1;
        } else {
            depth += 1;
        }
    }
    None
}

/// The page with the JSON block `id` (`<script type="application/json" id="…">`) holding `json` instead, on lines of
/// its own. `None` when the page has no such block. Pure.
pub fn replace_json_block(html: &str, id: &str, json: &str) -> Option<String> {
    let tags = tags(html);
    let open = tags.iter().position(|t| !t.closing && t.name == "script" && attr(t, "id") == Some(id) && attr(t, "type").is_some_and(|ty| ty.trim().eq_ignore_ascii_case("application/json")))?;
    let range = content(&tags, open)?;
    let mut out = String::with_capacity(html.len() + json.len());
    out.push_str(&html[..range.start]);
    out.push('\n');
    out.push_str(json.trim_matches('\n'));
    out.push('\n');
    out.push_str(&html[range.end..]);
    Some(out)
}

/// How many elements of the page may be typed in, in the preview (those with a `data-edit` attribute). Pure.
pub fn editables(html: &str) -> usize {
    tags(html).iter().filter(|t| !t.closing && !t.empty && attr(t, "data-edit").is_some()).count()
}

/// The page with the content of its `n`-th element marked `data-edit` (counted from 0, in the page's order, as
/// `document.querySelectorAll("[data-edit]")` counts them) replaced by `inner`. `None` when there is no such element
/// or its end is missing. Pure.
pub fn replace_editable(html: &str, n: usize, inner: &str) -> Option<String> {
    let tags = tags(html);
    let open = tags.iter().enumerate().filter(|(_, t)| !t.closing && !t.empty && attr(t, "data-edit").is_some()).nth(n)?.0;
    let range = content(&tags, open)?;
    let mut out = String::with_capacity(html.len() + inner.len());
    out.push_str(&html[..range.start]);
    out.push_str(inner);
    out.push_str(&html[range.end..]);
    Some(out)
}

/// The smallest change that turns `old` into `new`: the range of `old` to replace (in bytes, on character bounds)
/// and what goes there. Pure.
pub fn smallest_change<'a>(old: &str, new: &'a str) -> (Range<usize>, &'a str) {
    let prefix = old.char_indices().zip(new.chars()).take_while(|((_, a), b)| a == b).last().map_or(0, |((i, a), _)| i + a.len_utf8());
    // (after the prefix only, so the two never overlap)
    let suffix: usize = old[prefix..].chars().rev().zip(new[prefix..].chars().rev()).take_while(|(a, b)| a == b).map(|(a, _)| a.len_utf8()).sum();
    (prefix..old.len() - suffix, &new[prefix..new.len() - suffix])
}

/// A message of the page about its source: `data:<id>` then a JSON block on the next lines, or `edit:<n>` then the
/// content of a block marked `data-edit`. Pure.
#[derive(Debug, Clone, PartialEq)]
pub enum PageEdit {
    Data { id: String, json: String },
    Block { index: usize, html: String },
}

impl PageEdit {
    pub fn parse(body: &str) -> Option<PageEdit> {
        let (head, rest) = body.split_once('\n').unwrap_or((body, ""));
        if let Some(id) = head.strip_prefix("data:") {
            let id = id.trim();
            return (!id.is_empty()).then(|| PageEdit::Data { id: id.to_string(), json: rest.to_string() });
        }
        if let Some(n) = head.strip_prefix("edit:") {
            return n.trim().parse().ok().map(|index| PageEdit::Block { index, html: rest.to_string() });
        }
        None
    }

    /// The page with this change, or `None` when it no longer has the block.
    pub fn apply(&self, html: &str) -> Option<String> {
        match self {
            PageEdit::Data { id, json } => replace_json_block(html, id, json),
            PageEdit::Block { index, html: inner } => replace_editable(html, *index, inner),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{PageEdit, editables, replace_editable, replace_json_block, smallest_change};

    const PAGE: &str = r#"<!doctype html>
<html><head><title>a < b</title>
<style>p > b { color: red } /* <section data-edit> */</style></head>
<body>
<!-- <p data-edit>not this one</p> -->
<header data-edit><h1>Title</h1><p>Lead</p></header>
<section data-edit="intro"><p>A <b>text</b></p><section><p>nested</p></section><img src="x.png"><br/></section>
<p data-edit>End</p>
<script>const s = "<section data-edit>"; if (1 < 2) {}</script>
<script type="application/json" id="sheet">
{"cells": [[1, 2]]}
</script>
<script type='application/json' id=other>{"a": "</p>"}</script>
</body></html>"#;

    #[test]
    fn counts_the_editable_blocks() {
        assert_eq!(editables(PAGE), 3);
        assert_eq!(editables("<p>nothing</p>"), 0);
    }

    #[test]
    fn replaces_an_editable_block() {
        let out = replace_editable(PAGE, 1, "<p>New</p>").unwrap();
        assert!(out.contains("<section data-edit=\"intro\"><p>New</p></section>\n<p data-edit>End</p>"), "{out}");
        let out = replace_editable(PAGE, 0, "<h1>Other</h1>").unwrap();
        assert!(out.contains("<header data-edit><h1>Other</h1></header>"));
        let out = replace_editable(PAGE, 2, "End, changé").unwrap();
        assert!(out.contains("<p data-edit>End, changé</p>"));
        assert!(replace_editable(PAGE, 3, "x").is_none());
        assert!(replace_editable("<p data-edit>no end", 0, "x").is_none());
    }

    #[test]
    fn replaces_a_json_block() {
        let out = replace_json_block(PAGE, "sheet", "{\n  \"cells\": [[3, 4]]\n}").unwrap();
        assert!(out.contains("<script type=\"application/json\" id=\"sheet\">\n{\n  \"cells\": [[3, 4]]\n}\n</script>"), "{out}");
        let out = replace_json_block(PAGE, "other", "{}").unwrap();
        assert!(out.contains("id=other>\n{}\n</script>"));
        assert!(replace_json_block(PAGE, "absent", "{}").is_none());
        // the rest of the page is untouched
        let out = replace_json_block(PAGE, "sheet", "{\"cells\": [[1, 2]]}").unwrap();
        assert_eq!(out, PAGE);
    }

    #[test]
    fn finds_the_smallest_change() {
        assert_eq!(smallest_change("abcdef", "abXYef"), (2..4, "XY"));
        assert_eq!(smallest_change("abc", "abc"), (3..3, ""));
        assert_eq!(smallest_change("aaa", "aaaa"), (3..3, "a"));
        assert_eq!(smallest_change("été", "étè"), (3..5, "è"));
        assert_eq!(smallest_change("", "x"), (0..0, "x"));
        let (old, new) = ("[1, 2]\n[3, 4]", "[1, 2]\n[3, 5]");
        let (range, text) = smallest_change(old, new);
        let mut patched = old.to_string();
        patched.replace_range(range, text);
        assert_eq!(patched, new);
    }

    #[test]
    fn fits_the_starters() {
        use crate::artifacts::Kind;
        let page = |k: Kind| k.starter().unwrap().html;
        assert_eq!(editables(page(Kind::Document)), 6, "the document's header, sections, quote and tip");
        // a block written back as the page's script writes it changes nothing else
        for (kind, id) in [(Kind::Sheet, "budget"), (Kind::Whiteboard, "board")] {
            let html = page(kind);
            let start = html.find(&format!("id=\"{id}\">\n")).unwrap() + id.len() + 6;
            let end = start + html[start..].find("\n</script>").unwrap();
            assert_eq!(replace_json_block(html, id, &html[start..end]).unwrap(), html, "{id}");
        }
    }

    #[test]
    fn reads_the_page_messages() {
        assert_eq!(PageEdit::parse("data:sheet\n{\"a\": 1}"), Some(PageEdit::Data { id: "sheet".into(), json: "{\"a\": 1}".into() }));
        assert_eq!(PageEdit::parse("edit:2\n<b>x</b>\n"), Some(PageEdit::Block { index: 2, html: "<b>x</b>\n".into() }));
        assert_eq!(PageEdit::parse("edit:x\n"), None);
        assert_eq!(PageEdit::parse("data:\n{}"), None);
        assert_eq!(PageEdit::parse("Hello"), None);
    }
}
