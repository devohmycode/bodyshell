//! A menu opened from a button.

use eframe::egui::{self, Key, Ui};

/// A menu opened from a button: egui's `menu_button`, which opens with a click, Enter or Space and goes through its
/// items with the arrows. Enter on an item chooses it and closes the menu, as a click does; and when the menu closes
/// from the keyboard (Escape, or Enter), the focus goes back to its button. Its items are egui's: buttons (with
/// `shortcut_text` for their keys), check boxes, separators, disabled ones. Returns what `add_contents` returned,
/// while the menu is open.
pub fn dropdown_menu<R>(
    ui: &mut Ui,
    text: &str,
    add_contents: impl FnOnce(&mut Ui) -> R,
) -> egui::InnerResponse<Option<R>> {
    let button = ui.next_auto_id();
    let menu = ui.menu_button(text, |ui| {
        let inner = add_contents(ui);
        // (egui closes a menu on a click only)
        let on_an_item = ui.memory(|m| m.focused()).is_some_and(|focused| focused != button);
        if on_an_item && ui.input(|i| i.key_pressed(Key::Enter)) {
            ui.close();
        }
        inner
    });
    // (while it is open: whether the pointer clicked at the last frame, which says how it closed)
    let id = menu.response.id.with("menu open");
    if menu.inner.is_some() {
        let clicked = ui.input(|i| i.pointer.any_click());
        ui.data_mut(|d| d.insert_temp(id, clicked));
    } else if ui.data_mut(|d| d.remove_temp::<bool>(id)) == Some(false) {
        menu.response.request_focus();
    }
    menu
}

#[cfg(test)]
mod tests {
    use eframe::egui::{Key, Role};
    use egui_kittest::Harness;
    use egui_kittest::kittest::Queryable as _;

    use super::*;

    #[test]
    fn the_menu_opens_chooses_and_gives_the_focus_back() {
        // (whether "Pinned" is ticked, how many times "Duplicate" was chosen)
        let mut harness = Harness::new_ui_state(
            |ui, (pinned, chosen): &mut (bool, u32)| {
                dropdown_menu(ui, "Actions", |ui| {
                    if ui.add(egui::Button::new("Duplicate").shortcut_text("Ctrl+D")).clicked() {
                        *chosen += 1;
                    }
                    ui.separator();
                    ui.checkbox(pinned, "Pinned");
                    ui.add_enabled(false, egui::Button::new("Move"));
                });
            },
            (false, 0),
        );
        let open =
            |harness: &Harness<'_, (bool, u32)>| harness.query_by_role_and_label(Role::CheckBox, "Pinned").is_some();
        let back =
            |harness: &Harness<'_, (bool, u32)>| harness.get_by_role_and_label(Role::Button, "Actions").is_focused();
        assert!(!open(&harness));

        // opened by a click, closed by Escape: the focus comes back to the button
        harness.get_by_role_and_label(Role::Button, "Actions").click();
        harness.run();
        assert!(open(&harness));
        harness.key_press(Key::Escape);
        harness.run();
        assert!(!open(&harness));
        assert!(back(&harness), "Escape gives the focus back");

        // opened by Enter; the arrows reach an item, Enter chooses it, and the focus comes back
        harness.key_press(Key::Enter);
        harness.run();
        assert!(open(&harness));
        harness.key_press(Key::ArrowDown);
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), (false, 1));
        assert!(!open(&harness));
        assert!(back(&harness), "a choice made with the keyboard gives the focus back");

        // the checked item, by a click
        harness.get_by_role_and_label(Role::Button, "Actions").click();
        harness.run();
        harness.get_by_role_and_label(Role::CheckBox, "Pinned").click();
        harness.run();
        assert!(harness.state().0);
    }
}
