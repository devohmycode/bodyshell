//! Tabs: a row of names, one of them open.

use eframe::egui::{self, Role, Stroke, Ui};

use super::{Arrows, Choices};
use crate::theme::Look;

/// Tabs: a row of names, one of them open. Tab stops at the open one; the left and right arrows, Home and End open
/// another. Returns whether another one was just opened.
pub fn tabs(ui: &mut Ui, look: &Look, names: &[&str], open: &mut usize) -> bool {
    let before = *open;
    let row = ui.horizontal(|ui| {
        ui.ctx().accesskit_node_builder(ui.unique_id(), |node| node.set_role(Role::TabList));
        ui.spacing_mut().item_spacing.x = 4.0;
        let mut group = Choices::new(ui, Arrows::LeftRight, names.len(), Some(*open));
        for (i, name) in names.iter().enumerate() {
            let response = ui.add(egui::Button::selectable(*open == i, *name).sense(group.sense(i)));
            ui.ctx().accesskit_node_builder(response.id, |node| node.set_role(Role::Tab));
            if group.picked(i, &response) {
                *open = i;
            }
        }
    });
    // the line the tabs stand on
    let line = row.response.rect.bottom() + 3.0;
    ui.painter().hline(ui.max_rect().x_range(), line, Stroke::new(1.0, look.p.border));
    ui.add_space(4.0);
    *open != before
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
    fn tabs_open_with_a_click_with_the_arrows_and_with_home_and_end() {
        let names = ["Overview", "Activity", "Notes"];
        let mut harness = Harness::new_ui_state(|ui, open| _ = tabs(ui, &look(), &names, open), 0usize);
        assert!(is_on(&harness, Role::Tab, "Overview"));
        harness.get_by_role_and_label(Role::Tab, "Notes").click();
        harness.run();
        assert_eq!(*harness.state(), 2);
        assert!(harness.get_by_role_and_label(Role::Tab, "Notes").is_focused(), "a click brings the focus");

        // the choice follows the arrows, and goes round at the ends; Home and End open the first and the last
        let mut press = |key: Key| {
            harness.key_press(key);
            harness.run();
            *harness.state()
        };
        assert_eq!(press(Key::ArrowLeft), 1);
        assert_eq!(press(Key::Home), 0);
        assert_eq!(press(Key::ArrowLeft), 2);
        assert_eq!(press(Key::ArrowRight), 0);
        assert_eq!(press(Key::End), 2);
        assert!(is_on(&harness, Role::Tab, "Notes"));
        assert!(harness.get_by_role_and_label(Role::Tab, "Notes").is_focused());
    }
}
