//! The Home page: a welcome, two cards about what the template holds, and the first steps.

use ratatui::text::Line;
use ratatui::widgets::{Block, Padding, Paragraph, Widget};

use super::Doc;
use crate::APP_NAME;
use crate::i18n::{tr, tr_with};
use crate::text::wrap;
use crate::theme::Theme;

/// A card is at least this wide; narrower, the cards go one under the other.
const CARD_MIN: u16 = 24;

pub fn doc<'a>(t: &'a Theme, width: u16) -> Doc<'a> {
    let mut doc = Doc::default();
    doc.title(&tr_with("Welcome to {app}", &[("app", &APP_NAME)]), t);
    doc.blank();
    doc.para(tr("A terminal starting point: a header, a navigation pane, a status bar with the shortcuts, themes and languages."), t.text(), width, 0);
    doc.blank();
    let cards = [
        (tr("App shell"), tr("Header, pane, status bar, a page per file.")),
        (tr("Adjustable theme"), tr("Light or dark, colour fallbacks, English and French.")),
    ];
    let per_row = if width > 2 * CARD_MIN { 2 } else { 1 };
    let card_w = (width + 1) / per_row - 1;
    for row in cards.chunks(per_row as usize) {
        let laid: Vec<(String, Vec<String>)> = row.iter().map(|(title, text)| (title.to_string(), wrap(text, card_w.saturating_sub(4) as usize))).collect();
        let height = laid.iter().map(|(_, lines)| lines.len() as u16 + 2).max().unwrap_or(0);
        doc.push(height, None, move |area, buf| {
            for (i, (title, lines)) in laid.into_iter().enumerate() {
                let h = lines.len() as u16 + 2;
                let place = ratatui::layout::Rect::new(area.x + i as u16 * (card_w + 1), area.y, card_w, h);
                let block = Block::bordered()
                    .border_set(t.sym.border)
                    .border_style(t.border(false))
                    .style(t.surface())
                    .padding(Padding::horizontal(1))
                    .title(Line::styled(format!(" {title} "), t.bold()));
                Paragraph::new(lines.into_iter().map(Line::raw).collect::<Vec<_>>()).block(block).render(place, buf);
            }
        });
        doc.blank();
    }
    doc.title(tr("Getting started"), t);
    let steps = [
        tr("Rename the app (README, \"Renaming the app\")."),
        tr("Add your pages next to those of the template (README, \"Adding a page\")."),
        tr("Run cargo test after each change."),
    ];
    for (i, step) in steps.iter().enumerate() {
        let lines = wrap(step, width.saturating_sub(5) as usize);
        let lines = lines
            .into_iter()
            .enumerate()
            .map(|(j, l)| Line::styled(if j == 0 { format!("  {}. {l}", i + 1) } else { format!("     {l}") }, t.text()))
            .collect();
        doc.lines(lines);
    }
    doc
}

#[cfg(test)]
mod tests {
    use crate::app::tests::{app, draw};

    #[test]
    fn narrow_cards_go_one_under_the_other() {
        let mut a = app();
        let wide = draw(&mut a, 80, 30);
        assert!(wide.iter().any(|r| r.contains("┌ App shell ") && r.contains("┌ Adjustable theme ")), "{wide:#?}");
        let narrow = draw(&mut a, 70, 30);
        let row = |text: &str| narrow.iter().position(|r| r.contains(text)).unwrap();
        assert!(row("┌ Adjustable theme ") > row("┌ App shell "), "{narrow:#?}");
    }
}
