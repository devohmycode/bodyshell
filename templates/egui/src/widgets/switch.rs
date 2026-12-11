//! A switch: a setting with two states.

use eframe::egui::{
    self, Rect, Response, Role, Sense, Stroke, StrokeKind, TextStyle, TextWrapMode, Ui, WidgetInfo, WidgetText, pos2,
    vec2,
};

use crate::theme::{self, CONTROL_H, Look};

/// A switch: a setting with two states. Space or Enter flips it, as a click does.
pub fn switch(ui: &mut Ui, look: &Look, on: &mut bool, label: &str) -> Response {
    let text = WidgetText::from(label).into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body);
    let track = vec2(40.0, 20.0);
    let size = vec2(track.x + 8.0 + text.size().x, CONTROL_H.max(text.size().y));
    let (rect, mut response) = ui.allocate_exact_size(size, Sense::click());
    if response.clicked() {
        *on = !*on;
        response.mark_changed();
    }
    response.widget_info(|| WidgetInfo::selected(Role::Switch, ui.is_enabled(), *on, label));
    if ui.is_rect_visible(rect) {
        let how_on = ui.ctx().animate_bool_responsive(response.id, *on);
        let track = Rect::from_min_size(pos2(rect.left(), rect.center().y - track.y / 2.0), track);
        let painter = ui.painter();
        let fill = theme::mix(look.p.track, look.accent.fill, how_on);
        let outline = theme::mix(look.p.control_border, look.accent.fill, how_on);
        painter.rect(track, 10, fill, Stroke::new(1.0, outline), StrokeKind::Inside);
        let knob = pos2(egui::lerp((track.left() + 10.0)..=(track.right() - 10.0), how_on), track.center().y);
        let radius = if response.hovered() { 7.0 } else { 6.0 };
        painter.circle_filled(knob, radius, theme::mix(look.p.text_muted, look.accent.on_fill, how_on));
        if response.has_focus() {
            painter.rect_stroke(track.expand(3.0), 13, Stroke::new(1.5, look.accent.text), StrokeKind::Inside);
        }
        painter.galley(pos2(track.right() + 8.0, rect.center().y - text.size().y / 2.0), text, look.p.text);
    }
    response
}

#[cfg(test)]
mod tests {
    use eframe::egui::Key;
    use eframe::egui::accesskit::Toggled;
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    /// Whether the widget with this role and name is on, selected or open.
    fn is_on(harness: &Harness<'_, impl Sized>, role: Role, name: &str) -> bool {
        harness.get_by_role_and_label(role, name).accesskit_node().toggled() == Some(Toggled::True)
    }

    #[test]
    fn the_switch_flips_with_a_click_and_with_the_keyboard() {
        let mut harness = Harness::new_ui_state(|ui, on| _ = switch(ui, &look(), on, "Notifications"), false);
        assert!(!is_on(&harness, Role::Switch, "Notifications"));
        harness.get_by_role_and_label(Role::Switch, "Notifications").click();
        harness.run();
        assert!(*harness.state());
        assert!(is_on(&harness, Role::Switch, "Notifications"));

        harness.get_by_role_and_label(Role::Switch, "Notifications").focus();
        harness.run();
        harness.key_press(Key::Space);
        harness.run();
        assert!(!*harness.state(), "Space flips the switch that has the focus");
        harness.key_press(Key::Enter);
        harness.run();
        assert!(*harness.state(), "Enter flips the switch that has the focus");
    }
}
