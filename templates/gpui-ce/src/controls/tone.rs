//! The tone of a badge, an alert or a toast: its colour, from the palette, and its icon.

use gpui_kit::assets::IconName as L;
use gpui_kit::*;

use crate::theme::Palette;

/// The tone of a badge, an alert or a toast, from the palette.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Tone {
    Neutral,
    Accent,
    Info,
    Success,
    Warning,
    Danger,
}

impl Tone {
    pub fn color(self, p: &Palette) -> Hsla {
        match self {
            Tone::Neutral => p.text_secondary,
            Tone::Accent => p.accent,
            Tone::Info => p.info,
            Tone::Success => p.success,
            Tone::Warning => p.warning,
            Tone::Danger => p.danger,
        }
    }

    pub fn icon(self) -> L {
        match self {
            Tone::Neutral | Tone::Info => L::Info,
            Tone::Accent => L::Sparkles,
            Tone::Success => L::CircleCheck,
            Tone::Warning => L::TriangleAlert,
            Tone::Danger => L::CircleAlert,
        }
    }
}
