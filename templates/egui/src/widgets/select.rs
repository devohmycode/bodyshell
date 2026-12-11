//! A choice from a drop-down list: egui's combo box, with the keys it lacks.

use eframe::egui::{self, Id, Key, Modifiers, Response, Ui};

use super::type_to_find;

/// A choice from a drop-down list: egui's combo box, with `options` in it, the place of the chosen one in
/// `selected`, and `name` for assistive technology. `id_salt` tells it from the page's other combo boxes.
///
/// egui opens it with a click, Enter or Space, and this function with Alt+Down too; egui goes through its options
/// with the arrows, and closes it with Escape without changing the value. Typing the first letters of an option goes
/// to it ([`type_to_find`]): in the open list the focus moves to it, and Enter chooses it and closes the list; on the
/// closed box it is chosen at once. When the list closes from the keyboard, the focus goes back to the box.
pub fn select(ui: &mut Ui, id_salt: &str, name: &str, options: &[&str], selected: &mut usize) -> Response {
    let before = *selected;
    let key = ui.make_persistent_id(("select", id_salt));
    // the box, and its options while it was open, at the last frame
    let (button, shown) = ui.data(|d| d.get_temp::<(Id, Vec<Id>)>(key)).unwrap_or((Id::NULL, Vec::new()));
    let ctx = ui.ctx().clone();
    let has_focus = |id: Id| ctx.memory(|m| m.has_focus(id));
    // Alt+Down on the box opens the list, before the box is drawn. egui keeps a combo box open in its memory, under
    // the box's id with "popup" (`ComboBox::widget_to_popup_id`, private in egui 0.38: the tests see when it moves).
    if has_focus(button) && ui.input_mut(|i| i.consume_key(Modifiers::ALT, Key::ArrowDown)) {
        egui::Popup::open_id(&ctx, button.with("popup"));
    }
    let mut ids = Vec::with_capacity(options.len());
    let text = options.get(*selected).copied().unwrap_or_default();
    let combo = egui::ComboBox::from_id_salt(id_salt).selected_text(text).show_ui(ui, |ui| {
        let at = shown.iter().position(|id| has_focus(*id));
        let ours = at.is_some() || has_focus(button);
        let to = if ours { type_to_find(ui, key, options, at.unwrap_or(*selected)) } else { None };
        for (i, option) in options.iter().enumerate() {
            let response = ui.selectable_value(selected, i, *option);
            if Some(i) == to {
                response.request_focus();
                response.scroll_to_me(None);
            }
            // (egui closes the list on a click of the mouse, not on Enter)
            if response.clicked() {
                ui.close();
            }
            ids.push(response.id);
        }
    });
    let mut response = combo.response.accessible_name(name);
    // the open list, closed by Enter or Escape: the focus comes back to the box
    if combo.inner.is_some() && ui.input(|i| i.key_pressed(Key::Enter) || i.key_pressed(Key::Escape)) {
        response.request_focus();
    }
    if combo.inner.is_none()
        && response.has_focus()
        && let Some(found) = type_to_find(ui, key, options, *selected)
    {
        *selected = found;
    }
    ui.data_mut(|d| d.insert_temp(key, (response.id, ids)));
    if *selected != before {
        response.mark_changed();
        ui.ctx().request_repaint();
    }
    response
}

#[cfg(test)]
mod tests {
    use eframe::egui::{Key, Role};
    use egui_kittest::Harness;
    use egui_kittest::kittest::Queryable as _;

    use super::*;

    /// A harness whose frames are short, as a real window's: what is typed within a second, or two clicks in a row,
    /// arrive close together.
    fn short_frames<State>() -> egui_kittest::HarnessBuilder<State> {
        Harness::<State>::builder().with_step_dt(0.05)
    }

    #[test]
    fn the_select_goes_to_an_option_by_its_first_letters() {
        let options = ["Draft", "In review", "Published", "Pending"];
        let mut harness = short_frames()
            .build_ui_state(|ui, selected| _ = select(ui, "status", "Status", &options, selected), 0usize);
        let value = |harness: &Harness<'_, usize>| harness.get_by_role_and_label(Role::ComboBox, "Status").value();
        let typing = |harness: &mut Harness<'_, usize>, text: &str| {
            harness.get_by_role_and_label(Role::ComboBox, "Status").type_text(text);
            harness.run();
        };
        assert_eq!(value(&harness).as_deref(), Some("Draft"));

        // on the closed box, a letter chooses at once, and the same letter again the next option with it
        harness.get_by_role_and_label(Role::ComboBox, "Status").focus();
        harness.run();
        typing(&mut harness, "p");
        assert_eq!(value(&harness).as_deref(), Some("Published"));
        typing(&mut harness, "p");
        assert_eq!(value(&harness).as_deref(), Some("Pending"));
        assert!(harness.query_by_label("In review").is_none(), "the box stayed closed");

        // in the open list, a letter moves the focus, and Enter chooses
        harness.run_steps(30);
        harness.key_press(Key::Enter);
        harness.run();
        typing(&mut harness, "i");
        assert!(harness.get_by_label("In review").is_focused());
        assert_eq!(*harness.state(), 3, "the focus moved; the value did not");
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(value(&harness).as_deref(), Some("In review"));
        assert!(harness.query_by_label("Draft").is_none(), "Enter closed the list");
        let on_the_box =
            |harness: &Harness<'_, usize>| harness.get_by_role_and_label(Role::ComboBox, "Status").is_focused();
        assert!(on_the_box(&harness), "the focus came back to the box");

        // Escape closes it without changing the value, whatever was typed
        harness.run_steps(30);
        harness.key_press(Key::Enter);
        harness.run();
        typing(&mut harness, "d");
        assert!(harness.get_by_label("Draft").is_focused());
        harness.key_press(Key::Escape);
        harness.run();
        assert_eq!(value(&harness).as_deref(), Some("In review"));
        assert!(harness.query_by_label("Draft").is_none(), "Escape closed the list");
        assert!(on_the_box(&harness), "the focus came back to the box");
    }

    #[test]
    fn the_select_opens_with_alt_down() {
        let options = ["Draft", "In review", "Published"];
        let mut harness = short_frames()
            .build_ui_state(|ui, selected| _ = select(ui, "status", "Status", &options, selected), 1usize);
        let value = |harness: &Harness<'_, usize>| harness.get_by_role_and_label(Role::ComboBox, "Status").value();
        let is_open = |harness: &Harness<'_, usize>| harness.query_by_role(Role::ListBox).is_some();
        let alt_down = |harness: &mut Harness<'_, usize>| {
            harness.key_press_modifiers(Modifiers::ALT, Key::ArrowDown);
            harness.run();
        };

        // without the focus, Alt+Down does nothing
        alt_down(&mut harness);
        assert!(!is_open(&harness));

        // on the box, it opens the list, and chooses nothing
        harness.get_by_role_and_label(Role::ComboBox, "Status").focus();
        harness.run();
        alt_down(&mut harness);
        assert!(is_open(&harness), "Alt+Down opened the list");
        assert_eq!(value(&harness).as_deref(), Some("In review"));
        alt_down(&mut harness);
        assert!(is_open(&harness), "Alt+Down again leaves it open");

        // the arrows then go through the options, and Enter chooses one and closes the list
        harness.key_press(Key::ArrowDown);
        harness.run();
        let reached = options
            .into_iter()
            .find(|option| harness.query_by_role_and_label(Role::Button, option).is_some_and(|node| node.is_focused()));
        assert!(reached.is_some(), "the arrows go through the options");
        harness.key_press(Key::Enter);
        harness.run();
        assert!(!is_open(&harness), "Enter closed the list");
        assert_eq!(value(&harness).as_deref(), reached);
        assert!(harness.get_by_role_and_label(Role::ComboBox, "Status").is_focused(), "the focus came back to the box");

        // opened again with Alt+Down, the list closes with Escape without changing the value
        alt_down(&mut harness);
        assert!(is_open(&harness));
        harness.key_press(Key::Escape);
        harness.run();
        assert!(!is_open(&harness), "Escape closed the list");
        assert_eq!(value(&harness).as_deref(), reached);
    }
}
