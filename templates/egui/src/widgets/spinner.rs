//! A spinner: something is going on, for how long nobody knows.

use eframe::egui::{self, Response, Role, Sense, Ui, WidgetInfo, vec2};

use super::reduced_motion;
use crate::theme::Look;

/// A spinner: something is going on, for how long nobody knows. `label` is what assistive technology reads. Show it
/// only while the task runs, so that it stops with it; where the system asks for less motion, it stands still.
pub fn spinner(ui: &mut Ui, look: &Look, label: &str) -> Response {
    spinner_moving(ui, look, label, !reduced_motion())
}

fn spinner_moving(ui: &mut Ui, look: &Look, label: &str, moving: bool) -> Response {
    let response = if moving {
        ui.add(egui::Spinner::new().size(20.0).color(look.accent.text))
    } else {
        // three dots, drawn once
        let (rect, response) = ui.allocate_exact_size(vec2(20.0, 20.0), Sense::hover());
        for dx in [-6.0, 0.0, 6.0] {
            ui.painter().circle_filled(rect.center() + vec2(dx, 0.0), 2.0, look.accent.text);
        }
        response.widget_info(|| WidgetInfo::new(Role::ProgressIndicator));
        response
    };
    ui.ctx().accesskit_node_builder(response.id, |node| node.set_label(label));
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
    fn the_spinner_is_named_and_stands_still_when_asked() {
        let mut still = Harness::new_ui(|ui| {
            _ = spinner_moving(ui, &look(), "Working", false);
        });
        // (a still one asks for no other frame: run would fail on one that keeps asking)
        still.run();
        assert!(still.query_by_role_and_label(Role::ProgressIndicator, "Working").is_some());

        let mut moving = Harness::new_ui(|ui| {
            _ = spinner_moving(ui, &look(), "Working", true);
        });
        moving.step();
        assert!(moving.ctx.has_requested_repaint(), "a moving spinner draws itself again");
        assert!(moving.query_by_role_and_label(Role::ProgressIndicator, "Working").is_some());
    }
}
