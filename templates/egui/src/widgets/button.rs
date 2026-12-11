//! The looks of a button besides egui's own (secondary): accent, danger and quiet, an icon with its text, and an icon
//! alone with its accessible name and its tooltip.

use eframe::egui::{self, Color32, IdSalt, Response, RichText, Role, Sense, Stroke, StrokeKind, Ui, WidgetInfo, vec2};

use super::tooltip;
use crate::icons::{self, Icon};
use crate::theme::{self, CONTROL_H, Look, RADIUS_SM};

/// The main button of a card or a dialog: filled with the accent.
pub fn accent_button(ui: &mut Ui, look: &Look, text: &str) -> Response {
    filled_button(ui, look, text, look.accent.fill, look.accent.on_fill)
}

/// A button for what cannot be undone: filled with the danger colour.
pub fn danger_button(ui: &mut Ui, look: &Look, text: &str) -> Response {
    filled_button(ui, look, text, look.p.danger, theme::readable_on(look.p.danger))
}

fn filled_button(ui: &mut Ui, look: &Look, text: &str, fill: Color32, on_fill: Color32) -> Response {
    // the button's state at the last frame: under the pointer or pressed, the fill moves towards its text
    let state = ui.ctx().read_response(ui.next_auto_id());
    let fill = match state {
        Some(r) if r.is_pointer_button_down_on() => theme::mix(fill, on_fill, 0.22),
        Some(r) if r.hovered() => theme::mix(fill, on_fill, 0.12),
        _ => fill,
    };
    let response = ui.add(egui::Button::new(RichText::new(text).color(on_fill)).fill(fill));
    if response.has_focus() {
        // the focus ring stands off the button, in the text's colour: the accent's own would not show on the fill
        let ring = Stroke::new(1.5, look.p.text);
        ui.painter().rect_stroke(response.rect.expand(2.5), RADIUS_SM + 2, ring, StrokeKind::Inside);
    }
    response
}

/// A quiet button: no frame until the pointer or the keyboard reaches it, its text in the accent. For the actions
/// beside the main one.
pub fn quiet_button(ui: &mut Ui, look: &Look, text: &str) -> Response {
    ui.add(egui::Button::new(RichText::new(text).color(look.accent.text)).frame_when_inactive(false))
}

/// A button with an icon before its text.
pub fn icon_text_button(ui: &mut Ui, look: &Look, icon: Icon, text: &str) -> Response {
    let salt = IdSalt::new(("icon", text));
    let button = egui::Button::new((egui::Atom::custom(salt, vec2(16.0, 16.0)), text)).atom_ui(ui);
    if let Some(rect) = button.rect(salt) {
        let colour = if ui.is_enabled() { look.p.text } else { look.p.text_muted };
        icons::paint(ui.painter(), rect, icon, colour);
    }
    button.response
}

/// A button that is only an icon. `name` is what assistive technology reads, and what its tooltip shows.
pub fn icon_button(ui: &mut Ui, look: &Look, icon: Icon, name: &str) -> Response {
    let (rect, response) = ui.allocate_exact_size(vec2(CONTROL_H, CONTROL_H), Sense::click());
    response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), name));
    if ui.is_rect_visible(rect) {
        let p = &look.p;
        let (fill, outline) = if response.is_pointer_button_down_on() {
            (p.control_pressed, p.control_border)
        } else if response.hovered() {
            (p.control_hover, p.text_muted)
        } else {
            (p.control, p.control_border)
        };
        let painter = ui.painter();
        painter.rect(rect, RADIUS_SM, fill, Stroke::new(1.0, outline), StrokeKind::Inside);
        if response.has_focus() {
            painter.rect_stroke(rect, RADIUS_SM, Stroke::new(1.5, look.accent.text), StrokeKind::Inside);
        }
        icons::paint(painter, rect, icon, if ui.is_enabled() { p.text } else { p.text_muted });
    }
    tooltip(response, name)
}

#[cfg(test)]
mod tests {
    use eframe::egui::Key;
    use egui_kittest::Harness;
    use egui_kittest::kittest::Queryable as _;

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    #[test]
    fn the_looks_of_a_button_answer_the_mouse_and_the_keyboard() {
        let mut harness = Harness::new_ui_state(
            |ui, pressed: &mut Vec<&'static str>| {
                let look = look();
                if quiet_button(ui, &look, "Later").clicked() {
                    pressed.push("Later");
                }
                if icon_text_button(ui, &look, Icon::Home, "New item").clicked() {
                    pressed.push("New item");
                }
                if icon_button(ui, &look, Icon::About, "Search").clicked() {
                    pressed.push("Search");
                }
                ui.add_enabled_ui(false, |ui| {
                    if icon_button(ui, &look, Icon::About, "Find").clicked() {
                        pressed.push("Find");
                    }
                });
            },
            Vec::new(),
        );
        harness.get_by_role_and_label(Role::Button, "Later").click();
        harness.run();
        harness.get_by_role_and_label(Role::Button, "New item").focus();
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        // an icon alone is named for assistive technology, and pressed with Space
        harness.get_by_role_and_label(Role::Button, "Search").focus();
        harness.run();
        harness.key_press(Key::Space);
        harness.run();
        harness.get_by_role_and_label(Role::Button, "Find").click();
        harness.run();
        assert_eq!(*harness.state(), ["Later", "New item", "Search"], "a disabled button does nothing");
    }
}
