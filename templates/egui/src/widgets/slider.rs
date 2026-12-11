//! egui's slider, with the keys it lacks.

use std::ops::RangeInclusive;

use eframe::egui::emath::Numeric;
use eframe::egui::{self, Id, Key, Response, Ui};

/// egui's slider for a value within `range`, moved a `step` at a time and named `label`, with the keys egui's
/// lacks: besides the arrows, Page Up and Page Down move it a tenth of its range, Home and End to its ends. egui
/// does not show the value here: show it where it fits (the gallery writes it under the slider).
pub fn slider<N: Numeric>(ui: &mut Ui, value: &mut N, range: RangeInclusive<N>, step: f64, label: &str) -> Response {
    let (start, end) = (range.start().to_f64(), range.end().to_f64());
    // the slider of the last frame: while it has the focus, the keys move the value before it is drawn
    let key = ui.next_auto_id().with("slider");
    let mut moved = false;
    if let Some(id) = ui.data(|d| d.get_temp::<Id>(key))
        && ui.memory(|m| m.has_focus(id))
    {
        let page = ((end - start).abs() / 10.0 / step).round().max(1.0) * step;
        let now = value.to_f64();
        let to = ui.input(|i| {
            if i.modifiers.any() {
                None
            } else if i.key_pressed(Key::PageUp) {
                Some(now + page)
            } else if i.key_pressed(Key::PageDown) {
                Some(now - page)
            } else if i.key_pressed(Key::Home) {
                Some(start)
            } else if i.key_pressed(Key::End) {
                Some(end)
            } else {
                None
            }
        });
        if let Some(to) = to.map(|to| to.clamp(start.min(end), start.max(end)))
            && to != now
        {
            *value = N::from_f64(to);
            moved = true;
        }
    }
    let mut response = ui.add(egui::Slider::new(value, range).step_by(step).show_value(false).text(label));
    ui.data_mut(|d| d.insert_temp(key, response.id));
    if moved {
        response.mark_changed();
    }
    response
}

#[cfg(test)]
mod tests {
    use eframe::egui::{Key, Role};
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    #[test]
    fn the_slider_answers_page_up_page_down_home_and_end() {
        let mut harness = Harness::new_ui_state(|ui, volume| _ = slider(ui, volume, 0.0..=100.0, 1.0, "Volume"), 40.0);
        harness.get_by_role_and_label(Role::Slider, "Volume").focus();
        harness.run();
        let mut press = |key: Key| {
            harness.key_press(key);
            harness.run();
            *harness.state()
        };
        assert_eq!(press(Key::ArrowRight), 41.0);
        assert_eq!(press(Key::PageUp), 51.0, "a tenth of the range");
        assert_eq!(press(Key::PageDown), 41.0);
        assert_eq!(press(Key::End), 100.0);
        assert_eq!(press(Key::PageUp), 100.0, "never past the end");
        assert_eq!(press(Key::Home), 0.0);
        assert_eq!(press(Key::PageDown), 0.0, "nor before the start");
        assert_eq!(press(Key::ArrowLeft), 0.0);
        let value = harness.get_by_role_and_label(Role::Slider, "Volume").accesskit_node().numeric_value();
        assert_eq!(value, Some(0.0), "assistive technology reads the new value");
    }
}
