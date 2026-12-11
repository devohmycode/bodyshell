//! A dialog that asks before an action.

use eframe::egui::{RichText, Ui};

use super::{danger_button, dialog, dialog_buttons};
use crate::i18n::tr;
use crate::theme::Look;

/// A dialog that asks before an action, with its two answers: `action`, in the danger colour, and "Cancel", which
/// has the focus when it opens, so that Enter does no harm. Escape and a click beside it cancel too. Returns true at
/// the frame the user confirms.
pub fn confirm(ui: &mut Ui, look: &Look, name: &str, open: &mut bool, title: &str, text: &str, action: &str) -> bool {
    let mut confirmed = false;
    dialog(ui, name, open, title, |ui, just_opened| {
        ui.label(RichText::new(text).color(look.p.text_muted));
        dialog_buttons(ui, |ui| {
            // (the action first: Tab goes from it to "Cancel")
            let yes = danger_button(ui, look, action);
            let no = ui.button(tr("Cancel"));
            if just_opened {
                no.request_focus();
            }
            confirmed = yes.clicked();
            yes.clicked() || no.clicked()
        })
    });
    confirmed
}

#[cfg(test)]
mod tests {
    use eframe::egui::{Key, Role};
    use egui_kittest::Harness;
    use egui_kittest::kittest::Queryable as _;

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    #[test]
    fn the_dialog_answers_to_the_mouse_and_to_the_keyboard() {
        // (whether the dialog is open, how many times it was confirmed)
        let mut harness = Harness::new_ui_state(
            |ui, (open, confirmed): &mut (bool, u32)| {
                if ui.button("Delete the draft").clicked() {
                    *open = true;
                }
                if confirm(ui, &look(), "draft", open, "Delete the draft?", "It cannot be brought back.", "Delete") {
                    *confirmed += 1;
                }
            },
            (false, 0),
        );
        assert!(harness.query_by_label("Delete the draft?").is_none());

        // opened by a click, cancelled by its button
        harness.get_by_label("Delete the draft").click();
        harness.run();
        assert!(harness.query_by_label("Delete the draft?").is_some());
        harness.get_by_role_and_label(Role::Button, "Cancel").click();
        harness.run();
        assert_eq!(*harness.state(), (false, 0));
        assert!(harness.query_by_label("Delete the draft?").is_none());

        // opened by Enter on the button that has the focus, cancelled by Escape: the focus goes back to the button
        harness.get_by_label("Delete the draft").focus();
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert!(harness.state().0);
        let cancel =
            |harness: &Harness<'_, (bool, u32)>| harness.get_by_role_and_label(Role::Button, "Cancel").is_focused();
        assert!(cancel(&harness), "the dialog puts the focus on the safe answer");
        harness.key_press(Key::Escape);
        harness.run();
        assert_eq!(*harness.state(), (false, 0));
        assert!(harness.get_by_label("Delete the draft").is_focused(), "the focus goes back where it was");

        // opened again, Enter on the safe answer cancels
        harness.key_press(Key::Enter);
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), (false, 0));
        // opened again, Tab reaches the action and stays inside the dialog; Enter on the action confirms
        harness.key_press(Key::Enter);
        harness.run();
        harness.key_press(Key::Tab);
        harness.run();
        assert!(harness.get_by_role_and_label(Role::Button, "Delete").is_focused());
        harness.key_press(Key::Tab);
        harness.run();
        assert!(cancel(&harness), "Tab stays inside the dialog");
        harness.key_press(Key::Tab);
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), (false, 1));
    }
}
