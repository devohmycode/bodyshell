//! A card, a framed surface as wide as the page's column, the title it names itself with, and the settings laid out
//! on cards.

use eframe::egui::{self, Align, Layout, Margin, RichText, Stroke, Ui, vec2};

use crate::theme::{Look, RADIUS};

/// A card: a framed surface as wide as the page's column.
pub fn card<R>(ui: &mut Ui, look: &Look, add_contents: impl FnOnce(&mut Ui) -> R) -> R {
    let frame = egui::Frame::new()
        .fill(look.p.surface)
        .stroke(Stroke::new(1.0, look.p.border))
        .corner_radius(RADIUS)
        .inner_margin(Margin::same(16));
    frame
        .show(ui, |ui| {
            ui.set_width(ui.available_width());
            add_contents(ui)
        })
        .inner
}

/// A title over a line of secondary text, as a card or a setting names itself.
pub fn caption(ui: &mut Ui, look: &Look, title: &str, description: &str) {
    ui.spacing_mut().item_spacing.y = 2.0;
    ui.label(title);
    ui.label(RichText::new(description).small().color(look.p.text_muted));
}

/// A setting: its name and what it does on the left, its one control on the right.
pub fn setting(ui: &mut Ui, look: &Look, title: &str, description: &str, control: impl FnOnce(&mut Ui)) {
    card(ui, look, |ui| {
        let row = vec2(ui.available_width(), 40.0);
        ui.allocate_ui_with_layout(row, Layout::right_to_left(Align::Center), |ui| {
            control(ui);
            // (what is left of the row, so that a long text wraps before the control)
            ui.with_layout(Layout::top_down(Align::Min), |ui| caption(ui, look, title, description));
        });
    });
}

/// A setting whose control is a row of choices: its name and what it does, then the choices under them.
pub fn setting_wide(ui: &mut Ui, look: &Look, title: &str, description: &str, choices: impl FnOnce(&mut Ui)) {
    card(ui, look, |ui| {
        ui.scope(|ui| caption(ui, look, title, description));
        ui.add_space(2.0);
        ui.horizontal_wrapped(choices);
    });
}
