//! A field under its label, with a hint or an error under it: the text field and the text area.

use eframe::egui::accesskit::Invalid;
use eframe::egui::{self, Response, RichText, Sense, Stroke, Ui};

use crate::theme::Look;

/// A field under its label, with a hint under it, or an error in the hint's place. `add_editor` adds the editor
/// itself (`TextEdit::singleline` for one line, `TextEdit::multiline` for several) and returns its response.
///
/// A click on the label puts the focus in the field. Assistive technology reads the label as the field's name, and
/// the hint or the error as its description; an error also marks the field as invalid, and outlines it in the
/// danger colour.
pub fn field(
    ui: &mut Ui,
    look: &Look,
    label: &str,
    hint: Option<&str>,
    error: Option<&str>,
    add_editor: impl FnOnce(&mut Ui) -> Response,
) -> Response {
    ui.scope(|ui| {
        ui.spacing_mut().item_spacing.y = 4.0;
        // (a label the mouse clicks, but that Tab passes by)
        let name = ui.add(egui::Label::new(label).sense(Sense::CLICK));
        if error.is_some() {
            let widgets = &mut ui.visuals_mut().widgets;
            widgets.inactive.bg_stroke = Stroke::new(1.0, look.p.danger);
            widgets.hovered.bg_stroke = Stroke::new(1.0, look.p.danger);
        }
        let editor = add_editor(ui).labelled_by(name.id);
        if name.clicked() {
            editor.request_focus();
        }
        let under = match (error, hint) {
            (Some(error), _) => Some((error, look.p.danger)),
            (None, Some(hint)) => Some((hint, look.p.text_muted)),
            (None, None) => None,
        };
        if let Some((text, colour)) = under {
            ui.label(RichText::new(text).small().color(colour));
            ui.ctx().accesskit_node_builder(editor.id, |node| {
                node.set_description(text);
                if error.is_some() {
                    node.set_invalid(Invalid::True);
                }
            });
        }
        editor
    })
    .inner
}

#[cfg(test)]
mod tests {
    use eframe::egui::Role;
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    /// The description and the invalid state assistive technology reads on a node.
    fn described(harness: &Harness<'_, impl Sized>, role: Role, name: &str) -> (Option<String>, Option<Invalid>) {
        let node = harness.get_by_role_and_label(role, name);
        let node = node.accesskit_node();
        (node.description(), node.data().invalid())
    }

    #[test]
    fn a_field_is_named_by_its_label_and_described_by_its_hint_or_its_error() {
        // (the text, whether it is wrong)
        let mut harness = Harness::new_ui_state(
            |ui, (text, wrong): &mut (String, bool)| {
                let error = wrong.then_some("A first name has no digits.");
                _ = field(ui, &look(), "First name", Some("As it will show."), error, |ui| {
                    ui.text_edit_singleline(text)
                });
            },
            (String::new(), false),
        );
        assert_eq!(described(&harness, Role::TextInput, "First name"), (Some("As it will show.".into()), None));
        // a click on the label puts the focus in the field
        harness.get_by_role_and_label(Role::Label, "First name").click();
        harness.run();
        assert!(harness.get_by_role_and_label(Role::TextInput, "First name").is_focused());
        // an error takes the hint's place, and marks the field
        harness.state_mut().1 = true;
        harness.run();
        let error = (Some("A first name has no digits.".into()), Some(Invalid::True));
        assert_eq!(described(&harness, Role::TextInput, "First name"), error);
        assert!(harness.query_by_label("As it will show.").is_none());
    }
}
