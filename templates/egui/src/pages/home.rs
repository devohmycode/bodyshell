//! The Home page: what the app is, and where to go from here.

use eframe::egui::{self, RichText};

use crate::app::{Page, Shell};
use crate::i18n::{tr, tr_key, tr_with};
use crate::theme::{Look, TEXT_SUBTITLE};
use crate::widgets;

/// What to do first with the template: a title and a line each.
const STEPS: [(&str, &str); 3] = [
    (tr_key("Add a page"), tr_key("A variant of Page in src/app.rs, then its content in src/pages/.")),
    (tr_key("Change the look"), tr_key("The colours, the sizes and the style of egui's widgets are in src/theme.rs.")),
    (
        tr_key("Rename the application"),
        tr_key("The name, the settings folder and the icon are changed in a few places, listed in the README."),
    ),
];

pub fn show(ui: &mut egui::Ui, look: &Look, shell: &mut Shell) {
    widgets::page_header(
        ui,
        look,
        &tr_with("Welcome to {name}", &[("name", &crate::APP_NAME)]),
        tr("A starting point for a desktop application in Rust with egui."),
    );

    widgets::card(ui, look, |ui| {
        ui.label(RichText::new(tr("A base ready to use")).size(TEXT_SUBTITLE));
        ui.label(
            RichText::new(tr(
                "A window with its title bar and its navigation pane, light and dark themes with an accent colour, English and French, and an Appearance page that remembers your choices.",
            ))
            .color(look.p.text_muted),
        );
        ui.add_space(4.0);
        ui.horizontal(|ui| {
            if widgets::accent_button(ui, look, tr("Open Appearance")).clicked() {
                shell.page = Page::Appearance;
            }
            // @bodyshell:if gallery
            if ui.button(tr("See the components")).clicked() {
                shell.page = Page::Components;
            }
            // @bodyshell:end
        });
    });

    widgets::section(ui, tr("Getting started"));
    for (title, text) in STEPS {
        widgets::card(ui, look, |ui| widgets::caption(ui, look, tr(title), tr(text)));
    }
}
