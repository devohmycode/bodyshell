//! The confirm dialog: a dialog that asks before an action, the safe answer first and the one that cannot be undone in
//! the danger colour.

use std::rc::Rc;

use gpui_kit::*;

use super::button::{ButtonKind, button, button_of};
use super::dialog::dialog;
use crate::theme::Palette;

/// A dialog that asks before an action: the safe answer (`cancel`) first, where the focus goes, and the one that cannot
/// be undone in the danger colour. A press beside the dialog is the safe answer; so is Escape, which the window's root
/// takes (`Shell::dismiss`).
#[allow(clippy::too_many_arguments)]
pub fn confirm_dialog(
    p: &Palette,
    title: &str,
    text: &str,
    cancel_label: impl Into<SharedString>,
    confirm_label: impl Into<SharedString>,
    cancel: impl Fn(&mut Window, &mut App) + 'static,
    confirm: impl Fn(&mut Window, &mut App) + 'static,
    cx: &mut App,
) -> AnyElement {
    let cancel = Rc::new(cancel);
    let (on_cancel, on_dismiss) = (cancel.clone(), cancel);
    let actions = vec![button("dialog-cancel", p, cancel_label, move |window, cx| on_cancel(window, cx)), button_of("dialog-ok", p, ButtonKind::Danger, None, confirm_label, confirm)];
    dialog(p, title, text, actions, move |window, cx| on_dismiss(window, cx), cx)
}
