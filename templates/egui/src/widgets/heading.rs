//! The titles of a page: its header, the title of a group of cards, and the heading assistive technology counts.

use eframe::egui::{RichText, Role, Ui};

use crate::theme::{Look, TEXT_SUBTITLE};

/// The head of a page: its title, and what the page is for.
pub fn page_header(ui: &mut Ui, look: &Look, title: &str, description: &str) {
    heading(ui, 1, title, RichText::new(title).heading());
    ui.label(RichText::new(description).color(look.p.text_muted));
    ui.add_space(8.0);
}

/// The title of a group of cards.
pub fn section(ui: &mut Ui, title: &str) {
    ui.add_space(12.0);
    heading(ui, 2, title, RichText::new(title).size(TEXT_SUBTITLE));
}

/// A title that assistive technology counts among the headings of the page, at this level.
pub fn heading(ui: &mut Ui, level: usize, title: &str, text: RichText) {
    let label = ui.label(text);
    ui.ctx().accesskit_node_builder(label.id, |node| {
        node.set_role(Role::Heading);
        node.set_level(level);
        // (a label carries its text as its value; a heading carries it as its name)
        node.clear_value();
        node.set_label(title);
    });
}
