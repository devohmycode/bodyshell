//! The tones of a note, an alert and a toast: their colour and their icon.

use eframe::egui::Color32;

use crate::icons::Icon;
use crate::theme::Look;

/// What a note, an alert or a toast is about.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Tone {
    Information,
    Success,
    Warning,
    Danger,
}

impl Tone {
    /// The colour of the tone, as text and icons wear it.
    pub fn colour(self, look: &Look) -> Color32 {
        match self {
            Tone::Information => look.accent.text,
            Tone::Success => look.p.success,
            Tone::Warning => look.p.warning,
            Tone::Danger => look.p.danger,
        }
    }

    /// The icon of the tone.
    pub fn icon(self) -> Icon {
        match self {
            Tone::Information => Icon::About,
            Tone::Success => Icon::Success,
            Tone::Warning => Icon::Warning,
            Tone::Danger => Icon::Error,
        }
    }
}

/// What a colour moves towards to stand out on a tint: white in dark mode, black in light mode.
pub fn away(look: &Look) -> Color32 {
    if look.dark { Color32::WHITE } else { Color32::BLACK }
}
