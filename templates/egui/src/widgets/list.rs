//! A list of rows, one of them selected, that scrolls when it is long.

use eframe::egui::{self, Align, Key, Layout, Margin, Role, Stroke, Ui, UiBuilder};

use super::{Arrows, Choices};
use crate::theme::{Look, RADIUS_SM};

/// A list of rows, one of them selected, that scrolls when it is long. `name` is what assistive technology calls
/// the list.
///
/// The list is one stop of Tab, at its selected row. The up and down arrows, Home and End move the selection, and
/// so does typing the first letters of a row; Enter or a double click opens the row (the caller says what that
/// does), Space or a click selects it. Returns the row just opened, if one was.
pub fn list(ui: &mut Ui, look: &Look, name: &str, rows: &[&str], selected: &mut usize) -> Option<usize> {
    let mut opened = None;
    let frame = egui::Frame::new()
        .fill(look.p.field)
        .stroke(Stroke::new(1.0, look.p.border))
        .corner_radius(RADIUS_SM)
        .inner_margin(Margin::same(4));
    frame.show(ui, |ui| {
        egui::ScrollArea::vertical().id_salt(name).max_height(220.0).show(ui, |ui| {
            let rows_ui = UiBuilder::new()
                .accessibility_role(Role::ListBox)
                .accessibility_label(name)
                .layout(Layout::top_down_justified(Align::Min));
            ui.scope_builder(rows_ui, |ui| {
                ui.spacing_mut().item_spacing.y = 2.0;
                let mut group = Choices::new(ui, Arrows::UpDown, rows.len(), Some(*selected));
                group.find_by_typing(ui, rows);
                for (i, row) in rows.iter().enumerate() {
                    let response = ui.add(egui::Button::selectable(*selected == i, *row).sense(group.sense(i)));
                    ui.ctx().accesskit_node_builder(response.id, |node| node.set_role(Role::ListBoxOption));
                    if group.picked(i, &response) {
                        *selected = i;
                    }
                    // (a click, Space and Enter all click the row: only Enter opens it)
                    let enter = ui.input(|input| input.key_pressed(Key::Enter));
                    if response.double_clicked() || response.clicked() && enter {
                        opened = Some(i);
                    }
                }
            });
        });
    });
    opened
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

    /// A harness whose frames are short, as a real window's: what is typed within a second, or two clicks in a row,
    /// arrive close together.
    fn short_frames<State>() -> egui_kittest::HarnessBuilder<State> {
        Harness::<State>::builder().with_step_dt(0.05)
    }

    #[test]
    fn the_list_moves_with_the_arrows_home_end_and_typing_and_opens_with_enter_or_a_double_click() {
        let rows = ["Inbox", "Drafts", "Sent", "Spam", "Archive"];
        let mut harness = short_frames().build_ui_state(
            |ui, (selected, opened): &mut (usize, Option<usize>)| {
                if let Some(row) = list(ui, &look(), "Folders", &rows, selected) {
                    *opened = Some(row);
                }
            },
            (0usize, None),
        );
        let selected = |harness: &Harness<'_, (usize, Option<usize>)>| harness.state().0;
        assert!(is_on(&harness, Role::ListBoxOption, "Inbox"));
        harness.get_by_role_and_label(Role::ListBoxOption, "Sent").click();
        harness.run();
        assert_eq!(*harness.state(), (2, None), "a click selects, and opens nothing");
        assert!(harness.get_by_role_and_label(Role::ListBoxOption, "Sent").is_focused(), "a click brings the focus");

        // the arrows, Home and End; the arrows stop at the ends, and the focus stays in the list
        for (key, row) in [(Key::ArrowUp, 1), (Key::End, 4), (Key::ArrowDown, 4), (Key::Home, 0), (Key::ArrowUp, 0)] {
            harness.key_press(key);
            harness.run();
            assert_eq!(selected(&harness), row, "{key:?}");
        }
        assert!(harness.get_by_role_and_label(Role::ListBoxOption, "Inbox").is_focused());

        // typing: a letter goes to the next row that starts with it, the same letter again to the one after
        let typing = |harness: &mut Harness<'_, (usize, Option<usize>)>, text: &str| {
            harness.get_by_role_and_label(Role::ListBox, "Folders").type_text(text);
            harness.run();
            selected(harness)
        };
        assert_eq!(typing(&mut harness, "s"), 2);
        assert_eq!(typing(&mut harness, "S"), 3);
        assert_eq!(typing(&mut harness, "s"), 2, "round to the first one again");
        // after a pause, more letters narrow the row down
        harness.run_steps(30);
        assert_eq!(typing(&mut harness, "d"), 1);
        assert_eq!(typing(&mut harness, "x"), 1, "no row starts with dx: the selection stays");
        harness.run_steps(30);
        assert_eq!(typing(&mut harness, "ar"), 4);
        assert!(harness.get_by_role_and_label(Role::ListBoxOption, "Archive").is_focused());
        assert_eq!(harness.state().1, None, "typing opens nothing");

        // Space selects only; Enter opens the row that has the focus; so does a double click
        harness.key_press(Key::Space);
        harness.run();
        assert_eq!(harness.state().1, None);
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), (4, Some(4)));
        let drafts = harness.get_by_role_and_label(Role::ListBoxOption, "Drafts");
        drafts.click();
        drafts.click();
        harness.run();
        assert_eq!(*harness.state(), (1, Some(1)));
    }
}
