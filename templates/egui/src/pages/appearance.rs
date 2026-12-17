//! The Appearance page: the theme, the accent colour and the language, applied at once and kept in `settings.toml`
//! (`Shell::change`), and "Restore the default appearance".

use eframe::egui::{self, Color32, Key};

use crate::app::Shell;
use crate::i18n::{Lang, tr, tr_key};
use crate::settings::{Settings, ThemePref};
use crate::theme::{self, Look, hex};
use crate::widgets::{self, Tone};

/// The accent colours offered, each with its name.
pub const SWATCHES: [(&str, Color32); 8] = [
    (tr_key("Blue"), hex(0x0078D4)),
    (tr_key("Purple"), hex(0x8764B8)),
    (tr_key("Magenta"), hex(0xC239B3)),
    (tr_key("Red"), hex(0xD13438)),
    (tr_key("Orange"), hex(0xCA5010)),
    (tr_key("Green"), hex(0x107C10)),
    (tr_key("Turquoise"), hex(0x038387)),
    (tr_key("Grey"), hex(0x69797E)),
];

/// What the page keeps between two frames.
#[derive(Default)]
pub struct State {
    /// The text of the "Custom colour" field.
    custom: String,
    /// Whether that text was refused: it is not a colour.
    refused: bool,
    /// Whether "Restore the default appearance" is asking for confirmation.
    restoring: bool,
}

impl State {
    /// The page as it opens with these settings: a colour that is not one of the offered ones shows in the field.
    pub fn new(settings: &Settings) -> Self {
        let offered = SWATCHES.iter().any(|(_, colour)| theme::to_hex(*colour) == settings.accent_color);
        Self { custom: if offered { String::new() } else { settings.accent_color.clone() }, ..Self::default() }
    }
}

pub fn show(ui: &mut egui::Ui, look: &Look, shell: &mut Shell, state: &mut State) {
    widgets::page_header(
        ui,
        look,
        tr("Appearance"),
        tr("These settings apply at once and are kept from one session to the next."),
    );

    widgets::section(ui, tr("Theme and colours"));
    let mut theme = shell.settings.theme;
    widgets::setting_wide(ui, look, tr("Application theme"), tr("Light, dark, or the mode of the system"), |ui| {
        let chosen = ThemePref::ALL.iter().position(|choice| *choice == theme);
        let mut group = widgets::Choices::new(ui, widgets::Arrows::All, ThemePref::ALL.len(), chosen);
        for (i, choice) in ThemePref::ALL.into_iter().enumerate() {
            if group.picked(i, &widgets::radio(ui, group.sense(i), theme == choice, choice.label())) {
                theme = choice;
            }
        }
    });
    shell.change(ui.ctx(), |s| s.theme = theme);

    // the colour chosen at this frame, if any: empty for the theme's own, else `#RRGGBB`
    let mut chosen: Option<String> = None;
    let accent = shell.settings.accent_color.clone();
    widgets::setting_wide(
        ui,
        look,
        tr("Accent colour"),
        tr("The colour of the main buttons, of selections and of links"),
        |ui| {
            // the theme's own colour first, then the swatches; none is chosen when the colour is one of the user's
            let values: Vec<String> = SWATCHES.iter().map(|(_, colour)| theme::to_hex(*colour)).collect();
            let current =
                if accent.is_empty() { Some(0) } else { values.iter().position(|v| *v == accent).map(|i| i + 1) };
            let mut group = widgets::Choices::new(ui, widgets::Arrows::All, values.len() + 1, current);
            let own =
                widgets::swatch(ui, look, group.sense(0), look.p.accent, tr("Theme's own colour"), accent.is_empty());
            if group.picked(0, &own) {
                chosen = Some(String::new());
            }
            for (i, ((name, colour), value)) in SWATCHES.into_iter().zip(values).enumerate() {
                let swatch = widgets::swatch(ui, look, group.sense(i + 1), colour, tr(name), accent == value);
                if group.picked(i + 1, &swatch) {
                    chosen = Some(value);
                }
            }
        },
    );
    widgets::setting(ui, look, tr("Custom colour"), tr("As #RRGGBB, then Enter"), |ui| {
        let field = egui::TextEdit::singleline(&mut state.custom).hint_text("#RRGGBB").desired_width(110.0);
        let field = ui.add(field).accessible_name(tr("Custom colour"));
        if field.changed() {
            state.refused = false;
        }
        if field.lost_focus() && ui.input(|i| i.key_pressed(Key::Enter)) {
            match theme::parse_hex(&state.custom) {
                Some(colour) => chosen = Some(theme::to_hex(colour)),
                None => state.refused = !state.custom.trim().is_empty(),
            }
        }
    });
    if state.refused {
        widgets::note(ui, look, Tone::Danger, tr("This is not a colour: write it as #RRGGBB, for example #8764B8."));
    }
    if let Some(colour) = chosen {
        state.refused = false;
        shell.change(ui.ctx(), |s| s.accent_color = colour);
    }

    widgets::section(ui, tr("Language"));
    let mut language = shell.settings.language;
    widgets::setting(
        ui,
        look,
        tr("Language of the interface"),
        tr("English or French, for every text of the application"),
        |ui| {
            let mut index = Lang::ALL.iter().position(|choice| *choice == language).unwrap_or(0);
            let names = Lang::ALL.map(Lang::name);
            widgets::select(ui, "language", tr("Language of the interface"), &names, &mut index);
            language = Lang::ALL[index];
        },
    );
    shell.change(ui.ctx(), |s| s.language = language);

    let mut reduce_motion = shell.settings.reduce_motion;
    widgets::switch(ui, look, &mut reduce_motion, tr("Reduce motion"));
    shell.change(ui.ctx(), |s| s.reduce_motion = reduce_motion);

    widgets::section(ui, tr("Back to defaults"));
    widgets::setting(
        ui,
        look,
        tr("Restore the default appearance"),
        tr("The theme and the accent colour; the language and the fold of the pane stay as they are"),
        |ui| {
            if ui.button(tr("Restore")).clicked() {
                state.restoring = true;
            }
        },
    );
    let confirmed = widgets::confirm(
        ui,
        look,
        "restore the appearance",
        &mut state.restoring,
        tr("Restore the default appearance?"),
        tr(
            "The theme and the accent colour go back to their defaults. The language and the fold of the navigation pane stay as they are.",
        ),
        tr("Restore"),
    );
    if confirmed {
        state.custom.clear();
        state.refused = false;
        shell.change(ui.ctx(), |s| *s = s.restored());
    }
}
