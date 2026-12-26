//! The confirm dialog with an option: a question before an action, and a check box for what goes with it.

use gpui_kit::component::v_flex;
use gpui_kit::*;

use super::button::ButtonKind;
use super::checkbox::{Check, checkbox_face};
use super::confirm_dialog::confirm_over;
use super::{focus_of, ui};
use crate::theme::Palette;

/// What the person may add to the answer of a [`confirm_option`]: a check box, and what it means under it.
pub struct DialogOption {
    label: SharedString,
    checked: bool,
    toggle: Box<dyn Fn(&mut Window, &mut App)>,
    note: Option<SharedString>,
}

impl DialogOption {
    /// `checked` is kept by the caller, and `toggle` changes it.
    pub fn new(label: impl Into<SharedString>, checked: bool, toggle: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        Self { label: label.into(), checked, toggle: Box::new(toggle), note: None }
    }

    /// What the option means, on a line under it.
    pub fn note(mut self, note: impl Into<SharedString>) -> Self {
        self.note = Some(note.into());
        self
    }
}

/// A [`confirm_dialog`](super::confirm_dialog) with an `option` under its text. The focus still goes to the safe answer;
/// the Tab key goes on to the other one, then to the check box, which Space ticks. Read what is ticked in `confirm`.
#[allow(clippy::too_many_arguments)]
pub fn confirm_option(
    p: &Palette,
    title: &str,
    text: &str,
    option: DialogOption,
    cancel_label: impl Into<SharedString>,
    confirm_label: impl Into<SharedString>,
    confirm_kind: ButtonKind,
    cancel: impl Fn(&mut Window, &mut App) + 'static,
    confirm: impl Fn(&mut Window, &mut App) + 'static,
    cx: &mut App,
) -> AnyElement {
    let DialogOption { label, checked, toggle, note } = option;
    let under = |cx: &mut App| {
        let focus = focus_of("confirm-option", cx);
        ui(cx).dialog_stops.push(focus.clone());
        let mut check = checkbox_face("confirm-option", p, if checked { Check::On } else { Check::Off }, label, toggle).track_focus(&focus);
        if let Some(note) = &note {
            check = check.aria_description(note.clone());
        }
        // (the note is under the label, past the box; the ring's room is outside the lines of the text)
        let note = note.map(|note| div().pl(px(24.)).text_xs().child(note));
        Some(v_flex().pt_3().gap_1().child(div().flex().mx(px(-5.)).text_color(p.text).child(check)).children(note).into_any_element())
    };
    confirm_over(p, title, text, under, cancel_label, confirm_label, confirm_kind, cancel, confirm, cx)
}
