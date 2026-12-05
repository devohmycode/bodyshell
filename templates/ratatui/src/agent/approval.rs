//! An approval: a card where the agent asks before a tool runs, with the tool, what it would touch, the risk and three
//! choices, Allow once, Always allow and Deny. Its border is in the warning colour, a high risk in the danger colour,
//! and the focused choice in reverse video. Once answered, it shrinks to a note on the tool's line (`tool_call.rs`).

use ratatui::style::{Modifier, Style};
use ratatui::text::Span;

use super::events::{Answer, Approval, Risk};
use super::{Ctx, Row, fit, gap};
use crate::i18n::{tr, tr_with};
use crate::text::width;

/// The choices, in their order on the card.
pub const CHOICES: [Answer; 3] = [Answer::Once, Answer::Always, Answer::Deny];

/// The label of a choice.
pub fn label(answer: Answer) -> &'static str {
    match answer {
        Answer::Once => tr("Allow once"),
        Answer::Always => tr("Always allow"),
        Answer::Deny => tr("Deny"),
    }
}

/// The card's rows, `indent` columns in, two columns short of the right edge. The rows of the choices say where
/// each choice is.
pub fn rows(tool: &str, approval: &Approval, indent: u16, ctx: &Ctx) -> Vec<Row> {
    let t = ctx.t;
    let b = t.sym.border;
    let line = t.warning();
    // the card, and what fits between its borders with a column of margin on each side
    let card = ctx.width.saturating_sub(indent + 2).max(12) as usize;
    let inside = card - 4;
    let side = |text: Vec<Span<'static>>| {
        let used: usize = text.iter().map(|s| s.width()).sum();
        let mut spans = vec![gap(indent), Span::styled(b.vertical_left, line), Span::raw(" ")];
        spans.extend(text);
        spans.push(Span::raw(" ".repeat(inside.saturating_sub(used))));
        spans.push(Span::raw(" "));
        spans.push(Span::styled(b.vertical_right, line));
        spans
    };

    // ┌ Allow edit_file? ──────── low risk ─┐
    let (risk, risk_style) = match approval.risk {
        Risk::Low => (tr("low risk"), line),
        Risk::Medium => (tr("medium risk"), line),
        Risk::High => (tr("high risk"), t.danger()),
    };
    let risk = format!(" {risk} ");
    let title = format!(" {} ", tr_with("Allow {tool}?", &[("tool", &tool)]));
    let room = card - 2;
    let mut top = vec![gap(indent), Span::styled(b.top_left, line)];
    let title = fit(vec![(title, t.bold())], room.saturating_sub(1), t);
    let title_w: usize = title.iter().map(|s| s.width()).sum();
    top.extend(title);
    let fill = room.saturating_sub(title_w);
    if fill > width(&risk) + 1 {
        top.push(Span::styled(b.horizontal_top.repeat(fill - width(&risk) - 1), line));
        top.push(Span::styled(risk, risk_style));
        top.push(Span::styled(b.horizontal_top, line));
    } else {
        top.push(Span::styled(b.horizontal_top.repeat(fill), line));
    }
    top.push(Span::styled(b.top_right, line));
    let mut rows = vec![Row::new(top)];

    // │ src/settings.rs  +1 -1 │
    rows.push(Row::new(side(fit(vec![(approval.touches.clone(), t.text())], inside, t))));

    // │ [ Allow once ]  [ Always allow ]  [ Deny ] │, on as many rows as the width needs
    let first = indent as usize + 2;
    let mut row: Vec<Span<'static>> = Vec::new();
    let mut places = Vec::new();
    let mut used = 0;
    for (i, answer) in CHOICES.iter().enumerate() {
        let text = format!("[ {} ]", label(*answer));
        let w = width(&text);
        if used > 0 && used + 2 + w > inside {
            rows.push(Row { choices: std::mem::take(&mut places), ..Row::new(side(std::mem::take(&mut row))) });
            used = 0;
        }
        if used > 0 {
            row.push(Span::raw("  "));
            used += 2;
        }
        let style = if ctx.choice == Some(i) { Style::new().add_modifier(Modifier::REVERSED) } else { t.text() };
        places.push(((first + used) as u16, (first + used + w) as u16, i));
        row.push(Span::styled(text, style));
        used += w;
    }
    rows.push(Row { choices: places, ..Row::new(side(row)) });

    // └────┘
    rows.push(Row::new(vec![gap(indent), Span::styled(format!("{}{}{}", b.bottom_left, b.horizontal_bottom.repeat(room), b.bottom_right), line)]));
    rows
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::testing::{ascii, ctx, text, unicode};

    fn approval(risk: Risk) -> Approval {
        Approval { touches: "src/settings.rs  +1 -1".into(), risk }
    }

    #[test]
    fn the_card_asks_with_the_tool_what_it_touches_the_risk_and_three_choices() {
        let t = unicode();
        let mut c = ctx(&t, 56);
        c.choice = Some(0);
        let rows = rows("edit_file", &approval(Risk::Low), 2, &c);
        assert_eq!(
            text(&rows, 56),
            [
                "  ┌ Allow edit_file? ───────────────────── low risk ─┐",
                "  │ src/settings.rs  +1 -1                           │",
                "  │ [ Allow once ]  [ Always allow ]  [ Deny ]       │",
                "  └──────────────────────────────────────────────────┘",
            ]
        );
        assert_eq!(rows[2].choices, [(4, 18, 0), (20, 36, 1), (38, 46, 2)]);
        let focused = rows[2].line.spans.iter().find(|s| s.content == "[ Allow once ]").unwrap();
        assert!(focused.style.add_modifier.contains(Modifier::REVERSED), "the focused choice is in reverse video");
        assert_eq!(rows[0].line.spans[1].style, t.warning(), "the border is in the warning colour");
    }

    #[test]
    fn a_high_risk_is_in_the_danger_colour_and_ascii_draws_the_card() {
        let t = ascii();
        let rows = rows("run_tests", &approval(Risk::High), 2, &ctx(&t, 56));
        let lines = text(&rows, 56);
        assert_eq!(lines[0], "  + Allow run_tests? -------------------- high risk -+");
        assert_eq!(lines[3], "  +--------------------------------------------------+");
        let tag = rows[0].line.spans.iter().find(|s| s.content.contains("high risk")).unwrap();
        assert_eq!(tag.style, t.danger());
    }

    #[test]
    fn the_choices_go_on_two_rows_when_they_do_not_fit() {
        let t = unicode();
        let rows = rows("edit_file", &approval(Risk::Medium), 2, &ctx(&t, 40));
        let lines = text(&rows, 40);
        assert_eq!(lines.len(), 5);
        assert!(lines[2].contains("[ Allow once ]  [ Always allow ]") && lines[3].contains("[ Deny ]"), "{lines:#?}");
        assert_eq!(rows[3].choices, [(4, 12, 2)]);
    }
}
