//! A window over the app, which keeps Tab inside and gives the focus back once closed.

use eframe::egui::{self, Align, Id, Layout, Margin, RichText, Ui};

use crate::theme::TEXT_SUBTITLE;

/// What a dialog remembers from its opening to its closing, kept in egui's memory under the dialog's id.
#[derive(Clone, Copy, Default)]
struct DialogFocus {
    /// What had the keyboard focus when the dialog opened: it gets it back.
    before: Option<Id>,
    /// Whether the dialog is on screen; false once closed, while the focus is still to give back.
    shown: bool,
}

/// A window over the app: its title, then what `add_contents` draws, its content and its buttons. Call it at every
/// frame; it shows while `open` is true. `add_contents` gets whether the dialog just opened (to put the focus where
/// it belongs) and returns whether an answer closes it.
///
/// The dialog keeps Tab inside while it is open; Escape and a click beside it close it. Once closed, the focus goes
/// back where it was.
pub fn dialog(ui: &mut Ui, name: &str, open: &mut bool, title: &str, add_contents: impl FnOnce(&mut Ui, bool) -> bool) {
    let id = Id::unique(("dialog", name));
    let remembered = ui.data(|d| d.get_temp::<DialogFocus>(id));
    if !*open {
        if let Some(focus) = remembered {
            // egui keeps the focus off what lies under a dialog for one more frame: give it back after that
            let layer = egui::LayerId::new(egui::Order::Foreground, id);
            if ui.memory(|m| m.top_modal_layer()) == Some(layer) {
                ui.ctx().request_repaint();
            } else {
                ui.data_mut(|d| d.remove::<DialogFocus>(id));
                if let Some(before) = focus.before {
                    ui.memory_mut(|m| m.request_focus(before));
                }
            }
        }
        return;
    }
    let just_opened = !remembered.is_some_and(|focus| focus.shown);
    if just_opened {
        let before = ui.memory(|m| m.focused());
        ui.data_mut(|d| d.insert_temp(id, DialogFocus { before, shown: true }));
    }
    let frame = egui::Frame::popup(ui.style()).inner_margin(Margin::same(20));
    let modal = egui::Modal::new(id).frame(frame).show(ui.ctx(), |ui| {
        ui.set_width(380.0);
        ui.label(RichText::new(title).size(TEXT_SUBTITLE));
        add_contents(ui, just_opened)
    });
    if modal.inner || modal.should_close() {
        *open = false;
        ui.data_mut(|d| d.get_temp_mut_or_default::<DialogFocus>(id).shown = false);
        ui.ctx().request_repaint();
    }
}

/// The buttons at the foot of a dialog, from right to left: the first one added stands at the right.
pub fn dialog_buttons<R>(ui: &mut Ui, add_buttons: impl FnOnce(&mut Ui) -> R) -> R {
    ui.add_space(8.0);
    ui.with_layout(Layout::right_to_left(Align::Center), add_buttons).inner
}
