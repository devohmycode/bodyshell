//! The text area: several lines of text, with the text field's label, hint and error.

use gpui_kit::component::input::{Textarea, TextareaState};
use gpui_kit::*;

use super::text_field::{Note, field_box, field_frame};
use crate::theme::Palette;

/// Several lines of text under a label: the field grows with its text from 2 to 6 lines, then scrolls. The same label,
/// hint and error as [`labelled_text_field`].
pub fn textarea(id: &'static str, p: &Palette, label: impl Into<SharedString>, state: &Entity<TextareaState>, note: Note, disabled: bool) -> AnyElement {
    let label: SharedString = label.into();
    let invalid = matches!(note, Note::Error(_));
    let input = Textarea::new(state).appearance(false).disabled(disabled).aria_label(label.clone());
    let control = field_box(p, invalid, disabled).px_1().py_1().child(input).into_any_element();
    let state = state.clone();
    field_frame(id, p, label, note, control, move |window, cx| state.update(cx, |s, cx| s.focus(window, cx)))
}
