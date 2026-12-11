//! A small label or a count, on a pill of its tone.

use eframe::egui::{Response, Role, Sense, TextStyle, TextWrapMode, Ui, WidgetInfo, WidgetText, vec2};

use super::away;
use crate::theme::{self, Look};

/// What a badge tells, by its colour.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum BadgeTone {
    Neutral,
    Accent,
    Success,
    Warning,
    Danger,
}

/// A small label or a count, on a pill of its tone.
pub fn badge(ui: &mut Ui, look: &Look, tone: BadgeTone, text: &str) -> Response {
    let (fill, ink) = match tone {
        BadgeTone::Neutral => (look.p.control, look.p.text),
        BadgeTone::Accent => (look.accent.soft, look.accent.text),
        _ => {
            let colour = match tone {
                BadgeTone::Success => look.p.success,
                BadgeTone::Warning => look.p.warning,
                _ => look.p.danger,
            };
            let fill = theme::mix(look.p.surface, colour, 0.16);
            (fill, theme::toward(colour, away(look), fill, 4.5))
        }
    };
    let galley = WidgetText::from(text).into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Small);
    let size = galley.size() + vec2(14.0, 4.0);
    let (rect, response) = ui.allocate_exact_size(size, Sense::hover());
    response.widget_info(|| WidgetInfo::labeled(Role::Label, true, text));
    if ui.is_rect_visible(rect) {
        ui.painter().rect_filled(rect, (size.y / 2.0) as u8, fill);
        ui.painter().galley(rect.center() - galley.size() / 2.0, galley, ink);
    }
    response
}

#[cfg(test)]
mod tests {
    use egui_kittest::Harness;
    use egui_kittest::kittest::Queryable as _;

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    #[test]
    fn badges_hold_what_they_say() {
        let harness = Harness::new_ui(|ui| {
            let look = look();
            for (tone, text) in [(BadgeTone::Neutral, "Archived"), (BadgeTone::Accent, "New"), (BadgeTone::Danger, "3")]
            {
                _ = badge(ui, &look, tone, text);
            }
        });
        for text in ["Archived", "New", "3"] {
            assert!(harness.query_by_role_and_label(Role::Label, text).is_some(), "{text}");
        }
    }
}
