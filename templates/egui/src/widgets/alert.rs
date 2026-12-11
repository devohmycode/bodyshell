//! A message inside the page, in a tone, and the short note that tells how something went.

use eframe::egui::{self, Margin, Response, RichText, Role, Sense, Stroke, Ui, UiBuilder, vec2};

use super::{Tone, away};
use crate::icons;
use crate::theme::{self, Look, RADIUS_SM};

/// A short line that tells how something went, with a dot in the colour of its tone.
pub fn note(ui: &mut Ui, look: &Look, tone: Tone, text: &str) {
    let colour = tone.colour(look);
    ui.horizontal(|ui| {
        let (dot, _) = ui.allocate_exact_size(vec2(8.0, 8.0), Sense::hover());
        ui.painter().circle_filled(dot.center(), 4.0, colour);
        ui.label(RichText::new(text).color(colour));
    });
}

/// A message inside the page, in a tone: its icon and its colour, a title, a text and an optional action. Returns
/// the action's response when there is one.
pub fn alert(ui: &mut Ui, look: &Look, tone: Tone, title: &str, text: &str, action: Option<&str>) -> Option<Response> {
    let colour = tone.colour(look);
    let fill = theme::mix(look.p.surface, colour, 0.08);
    let frame = egui::Frame::new()
        .fill(fill)
        .stroke(Stroke::new(1.0, theme::mix(look.p.border, colour, 0.6)))
        .corner_radius(RADIUS_SM)
        .inner_margin(Margin::same(12));
    let builder = UiBuilder::new().accessibility_role(Role::Note).accessibility_label(title);
    ui.scope_builder(builder, |ui| {
        frame
            .show(ui, |ui| {
                ui.set_width(ui.available_width());
                ui.horizontal_top(|ui| {
                    let (icon, _) = ui.allocate_exact_size(vec2(16.0, 18.0), Sense::hover());
                    icons::paint(ui.painter(), icon, tone.icon(), theme::toward(colour, away(look), fill, 3.0));
                    ui.vertical(|ui| {
                        ui.spacing_mut().item_spacing.y = 2.0;
                        ui.label(RichText::new(title).strong());
                        ui.label(text);
                        action.map(|action| {
                            ui.add_space(6.0);
                            ui.button(action)
                        })
                    })
                    .inner
                })
                .inner
            })
            .inner
    })
    .inner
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
    fn alerts_hold_what_they_say() {
        // (how many times the alert's action was pressed)
        let mut harness = Harness::new_ui_state(
            |ui, retried: &mut u32| {
                let look = look();
                for tone in [Tone::Information, Tone::Success, Tone::Warning] {
                    _ = alert(ui, &look, tone, &format!("{tone:?}"), "Some text.", None);
                }
                if alert(ui, &look, Tone::Danger, "Not sent", "No answer.", Some("Send again"))
                    .is_some_and(|b| b.clicked())
                {
                    *retried += 1;
                }
            },
            0,
        );
        for title in ["Information", "Success", "Warning", "Not sent"] {
            assert!(harness.query_by_role_and_label(Role::Note, title).is_some(), "{title}");
        }
        harness.get_by_role_and_label(Role::Button, "Send again").click();
        harness.run();
        assert_eq!(*harness.state(), 1);
    }
}
