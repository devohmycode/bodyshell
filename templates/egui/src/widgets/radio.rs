//! A radio button, one choice of a group, and a colour to pick as a radio button.

use eframe::egui::{
    Color32, Rect, Response, Role, Sense, Stroke, TextStyle, TextWrapMode, Ui, WidgetInfo, WidgetText, pos2, vec2,
};

use crate::theme::Look;

/// A radio button: one choice of a group, drawn as egui draws its own. `sense` comes from the group
/// ([`Choices::sense`]), which keeps one stop of Tab for all its choices.
pub fn radio(ui: &mut Ui, sense: Sense, checked: bool, text: &str) -> Response {
    let spacing = ui.spacing();
    let (icon_width, gap) = (spacing.icon_width, spacing.icon_spacing);
    let height = spacing.interact_size.y.max(icon_width);
    let galley = WidgetText::from(text).into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body);
    let size = vec2(icon_width + gap + galley.size().x, height.max(galley.size().y));
    let (rect, response) = ui.allocate_exact_size(size, sense);
    response.widget_info(|| WidgetInfo::selected(Role::RadioButton, ui.is_enabled(), checked, text));
    if ui.is_rect_visible(rect) {
        let visuals = ui.style().interact(&response);
        let icon = Rect::from_min_size(rect.min, vec2(icon_width, rect.height()));
        let (dot, ring) = ui.spacing().icon_rectangles(icon);
        let painter = ui.painter();
        painter.circle(ring.center(), ring.width() / 2.0 + visuals.expansion, visuals.bg_fill, visuals.bg_stroke);
        if checked {
            painter.circle_filled(dot.center(), dot.width() / 3.0, visuals.fg_stroke.color);
        }
        let text_at = pos2(icon.right() + gap, rect.center().y - galley.size().y / 2.0);
        painter.galley(text_at, galley, visuals.text_color());
    }
    response
}

/// A colour to pick among others, as a radio button: a disc of the colour, ringed when it is the chosen one. `sense`
/// comes from the group ([`Choices::sense`]).
pub fn swatch(ui: &mut Ui, look: &Look, sense: Sense, colour: Color32, name: &str, chosen: bool) -> Response {
    let (rect, response) = ui.allocate_exact_size(vec2(30.0, 30.0), sense);
    response.widget_info(|| WidgetInfo::selected(Role::RadioButton, ui.is_enabled(), chosen, name));
    if ui.is_rect_visible(rect) {
        let painter = ui.painter();
        painter.circle_filled(rect.center(), 10.0, colour);
        if response.has_focus() {
            painter.circle_stroke(rect.center(), 13.5, Stroke::new(1.5, look.accent.text));
        } else if chosen {
            painter.circle_stroke(rect.center(), 13.5, Stroke::new(1.5, look.p.text));
        } else if response.hovered() {
            painter.circle_stroke(rect.center(), 13.5, Stroke::new(1.0, look.p.text_muted));
        }
    }
    response.on_hover_text(name)
}
