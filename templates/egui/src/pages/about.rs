//! The About page: the app's name and version, what it is made of, and where it keeps its settings.

use eframe::egui::{self, RichText};

use crate::app::{self, Shell};
use crate::i18n::{tr, tr_with};
use crate::theme::{Look, TEXT_SUBTITLE};
use crate::widgets;

pub fn show(ui: &mut egui::Ui, look: &Look, shell: &mut Shell) {
    widgets::page_header(
        ui,
        look,
        tr("About"),
        tr("The application, what it is made of and where it keeps its files."),
    );

    widgets::card(ui, look, |ui| {
        ui.horizontal(|ui| {
            app::mark(ui, look, 40.0);
            ui.vertical(|ui| {
                ui.spacing_mut().item_spacing.y = 2.0;
                ui.label(RichText::new(crate::APP_NAME).size(TEXT_SUBTITLE));
                let version = tr_with("Version {version}", &[("version", &env!("CARGO_PKG_VERSION"))]);
                ui.label(RichText::new(version).color(look.p.text_muted));
            });
        });
        ui.label(tr("A desktop application template: window, theme and appearance settings."));
    });

    widgets::section(ui, tr("Technical stack"));
    widgets::card(ui, look, |ui| {
        widgets::caption(
            ui,
            look,
            tr("Rust and egui"),
            tr(
                "Edition 2024. egui draws the whole interface again at each frame; eframe opens the window and draws with wgpu.",
            ),
        );
    });
    widgets::card(ui, look, |ui| {
        widgets::caption(
            ui,
            look,
            tr("Fonts"),
            tr("Ubuntu Light and Hack, shipped with egui; the system's fonts for the characters they lack."),
        );
    });

    widgets::section(ui, tr("Files"));
    let folder = shell.dir.as_ref().map(|dir| dir.display().to_string());
    let shown = folder.clone().unwrap_or_else(|| tr("Not found on this system").to_string());
    widgets::setting(ui, look, tr("Settings folder"), &shown, |ui| {
        let copy = ui.add_enabled(folder.is_some(), egui::Button::new(tr("Copy the path")));
        if let (true, Some(path)) = (copy.clicked(), folder) {
            ui.ctx().copy_text(path);
        }
    });

    widgets::section(ui, tr("Licences"));
    widgets::card(ui, look, |ui| {
        ui.label(tr("The text of the licences is in LICENSE and THIRD_PARTY_NOTICES.md, at the root of the project."));
    });
}
