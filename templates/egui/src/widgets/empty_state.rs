//! What a page shows when it has nothing yet.

use eframe::egui::{Response, RichText, Sense, Ui, vec2};

use super::accent_button;
use super::heading::heading;
use crate::icons::{self, Icon};
use crate::theme::{Look, TEXT_SUBTITLE};

/// What a page shows when it has nothing yet: an icon, a title, a text and an optional action, in the middle.
/// Returns the action's response when there is one.
pub fn empty_state(
    ui: &mut Ui,
    look: &Look,
    icon: Icon,
    title: &str,
    text: &str,
    action: Option<&str>,
) -> Option<Response> {
    ui.vertical_centered(|ui| {
        ui.add_space(8.0);
        let (disc, _) = ui.allocate_exact_size(vec2(48.0, 48.0), Sense::hover());
        ui.painter().circle_filled(disc.center(), 24.0, look.accent.soft);
        icons::paint(ui.painter(), disc, icon, look.accent.text);
        heading(ui, 3, title, RichText::new(title).size(TEXT_SUBTITLE));
        ui.label(RichText::new(text).color(look.p.text_muted));
        let response = action.map(|action| accent_button(ui, look, action));
        ui.add_space(8.0);
        response
    })
    .inner
}

#[cfg(test)]
mod tests {
    use eframe::egui::{Key, Role};
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    #[test]
    fn the_empty_state_holds_what_it_says() {
        // (how many times its action was pressed)
        let mut harness = Harness::new_ui_state(
            |ui, written: &mut u32| {
                let action =
                    empty_state(ui, &look(), Icon::Home, "No messages yet", "They will show here.", Some("Write"));
                if action.is_some_and(|b| b.clicked()) {
                    *written += 1;
                }
            },
            0,
        );
        let title = harness.get_by_role_and_label(Role::Heading, "No messages yet");
        assert_eq!(title.accesskit_node().data().level(), Some(3));
        harness.get_by_role_and_label(Role::Button, "Write").focus();
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), 1);
    }
}
