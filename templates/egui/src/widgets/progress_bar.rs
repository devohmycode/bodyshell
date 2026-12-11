//! A progress bar for a task whose end is unknown; egui's `ProgressBar` shows one whose end is known.

use eframe::egui::{self, Rect, Response, Role, Sense, Ui, WidgetInfo, vec2};

use super::reduced_motion;
use crate::theme::Look;

/// A progress bar for a task whose end is unknown: a stretch of the accent goes along the track, again and again,
/// and stands still in the middle where the system asks for less motion. Assistive technology reads it with no
/// value. egui's `ProgressBar` shows a task whose end is known.
pub fn busy_bar(ui: &mut Ui, look: &Look, label: &str, width: f32) -> Response {
    busy_bar_moving(ui, look, label, width, !reduced_motion())
}

fn busy_bar_moving(ui: &mut Ui, look: &Look, label: &str, width: f32, moving: bool) -> Response {
    let (rect, response) = ui.allocate_exact_size(vec2(width, 6.0), Sense::hover());
    response.widget_info(|| WidgetInfo::labeled(Role::ProgressIndicator, true, label));
    if ui.is_rect_visible(rect) {
        let stretch = rect.width() * 0.3;
        let left = if moving {
            ui.ctx().request_repaint();
            let along = (ui.input(|i| i.time) / 1.6).fract() as f32;
            egui::lerp((rect.left() - stretch)..=rect.right(), along)
        } else {
            rect.center().x - stretch / 2.0
        };
        let bar = Rect::from_x_y_ranges(left.max(rect.left())..=(left + stretch).min(rect.right()), rect.y_range());
        ui.painter().rect_filled(rect, 3, look.p.track);
        ui.painter().rect_filled(bar, 3, look.accent.fill);
    }
    response
}

#[cfg(test)]
mod tests {
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    #[test]
    fn the_busy_bar_is_named_and_stands_still_when_asked() {
        let mut still = Harness::new_ui(|ui| {
            _ = busy_bar_moving(ui, &look(), "Copying", 160.0, false);
        });
        // (a still one asks for no other frame: run would fail on one that keeps asking)
        still.run();
        let bar = still.get_by_role_and_label(Role::ProgressIndicator, "Copying");
        assert_eq!(bar.accesskit_node().data().numeric_value(), None, "the end is unknown");

        let mut moving = Harness::new_ui(|ui| {
            _ = busy_bar_moving(ui, &look(), "Copying", 160.0, true);
        });
        moving.step();
        assert!(moving.ctx.has_requested_repaint(), "a moving bar draws itself again");
    }
}
