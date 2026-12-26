//! The confirm dialog: a dialog that asks before an action. The focus goes to the safe answer, an answer that cannot be
//! undone wears the danger colour, and Escape or a press beside the dialog is the safe answer.

use std::rc::Rc;

use gpui_kit::*;

use super::button::ButtonKind;
use super::dialog::{dialog_button, dialog_of};
use crate::theme::Palette;

/// A dialog that asks before an action: the focus goes to the safe answer (`cancel`), the other one is drawn as
/// `confirm_kind` (the danger colour when it cannot be undone), and Escape (the window's root) or a press beside the
/// dialog is the safe answer.
#[allow(clippy::too_many_arguments)]
pub fn confirm_dialog(
    p: &Palette,
    title: &str,
    text: &str,
    cancel_label: impl Into<SharedString>,
    confirm_label: impl Into<SharedString>,
    confirm_kind: ButtonKind,
    cancel: impl Fn(&mut Window, &mut App) + 'static,
    confirm: impl Fn(&mut Window, &mut App) + 'static,
    cx: &mut App,
) -> AnyElement {
    confirm_over(p, title, text, |_| None, cancel_label, confirm_label, confirm_kind, cancel, confirm, cx)
}

/// The same with something more `under` the text. It is made after the buttons, as the Tab key goes: the focus is first
/// on the safe answer.
#[allow(clippy::too_many_arguments)]
pub(super) fn confirm_over(
    p: &Palette,
    title: &str,
    text: &str,
    under: impl FnOnce(&mut App) -> Option<AnyElement>,
    cancel_label: impl Into<SharedString>,
    confirm_label: impl Into<SharedString>,
    confirm_kind: ButtonKind,
    cancel: impl Fn(&mut Window, &mut App) + 'static,
    confirm: impl Fn(&mut Window, &mut App) + 'static,
    cx: &mut App,
) -> AnyElement {
    let cancel = Rc::new(cancel);
    let (on_cancel, on_dismiss) = (cancel.clone(), cancel);
    let actions = vec![
        dialog_button("confirm-cancel", p, ButtonKind::Standard, cancel_label, move |window, cx| on_cancel(window, cx), cx),
        dialog_button("confirm-ok", p, confirm_kind, confirm_label, confirm, cx),
    ];
    let body = div().text_sm().text_color(p.text_secondary).child(text.to_string()).children(under(cx)).into_any_element();
    dialog_of(p, Role::AlertDialog, title, body, 420., actions, move |window, cx| on_dismiss(window, cx))
}
