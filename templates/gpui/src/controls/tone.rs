//! The tones that badges wear and the kinds of message that alerts and toasts tell.

use gpui_kit::Hsla;
use gpui_kit::assets::IconName as L;

use crate::theme::Palette;

/// The colour of a badge.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Tone {
    Neutral,
    Accent,
    Success,
    Warning,
    Danger,
}

/// What a message tells: each kind has its colour and its icon.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Severity {
    Info,
    Success,
    Warning,
    Error,
}

impl Severity {
    pub fn color(self, p: &Palette) -> Hsla {
        match self {
            Severity::Info => p.accent,
            Severity::Success => p.success,
            Severity::Warning => p.warning,
            Severity::Error => p.danger,
        }
    }

    pub fn icon(self) -> L {
        match self {
            Severity::Info => L::Info,
            Severity::Success => L::CircleCheck,
            Severity::Warning => L::TriangleAlert,
            Severity::Error => L::CircleX,
        }
    }
}
