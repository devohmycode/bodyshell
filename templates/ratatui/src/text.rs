//! Text measured in terminal columns: width, wrapping, padding and cutting.

use ratatui::text::Span;

/// The width of a text in columns (a wide character takes two).
pub fn width(s: &str) -> usize {
    Span::raw(s).width()
}

/// A text cut into lines of at most `max` columns, between words where it can; `\n` starts a new line.
pub fn wrap(text: &str, max: usize) -> Vec<String> {
    let max = max.max(1);
    let mut lines = Vec::new();
    for paragraph in text.split('\n') {
        let mut line = String::new();
        for word in paragraph.split(' ').filter(|w| !w.is_empty()) {
            let needed = if line.is_empty() { width(word) } else { width(&line) + 1 + width(word) };
            if needed <= max {
                if !line.is_empty() {
                    line.push(' ');
                }
                line.push_str(word);
                continue;
            }
            if !line.is_empty() {
                lines.push(std::mem::take(&mut line));
            }
            // a word longer than the line is cut where it must
            for c in word.chars() {
                if width(&line) + width(c.encode_utf8(&mut [0; 4])) > max {
                    lines.push(std::mem::take(&mut line));
                }
                line.push(c);
            }
        }
        lines.push(line);
    }
    lines
}

/// A text cut to `max` columns, with `ellipsis` at its end when it was too long.
pub fn truncate(text: &str, max: usize, ellipsis: &str) -> String {
    if width(text) <= max {
        return text.to_string();
    }
    let room = max.saturating_sub(width(ellipsis));
    let mut out = String::new();
    for c in text.chars() {
        if width(&out) + width(c.encode_utf8(&mut [0; 4])) > room {
            break;
        }
        out.push(c);
    }
    if max >= width(ellipsis) {
        out.push_str(ellipsis);
    }
    out
}

/// A text followed by spaces up to `columns` columns.
pub fn pad(text: &str, columns: usize) -> String {
    format!("{text}{}", " ".repeat(columns.saturating_sub(width(text))))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_text_wraps_between_words() {
        assert_eq!(wrap("a header, a navigation pane", 12), ["a header, a", "navigation", "pane"]);
        assert_eq!(wrap("one\n\ntwo", 10), ["one", "", "two"]);
        assert_eq!(wrap("abcdefghij", 4), ["abcd", "efgh", "ij"]);
        assert_eq!(wrap("", 4), [""]);
    }

    #[test]
    fn a_text_is_cut_with_an_ellipsis() {
        assert_eq!(truncate("Components", 20, "…"), "Components");
        assert_eq!(truncate("Components", 6, "…"), "Compo…");
        assert_eq!(truncate("Components", 6, "..."), "Com...");
        assert_eq!(pad("ab", 4), "ab  ");
        assert_eq!(width("Français"), 8);
    }
}
