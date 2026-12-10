//! A dialog that asks before an action: what the action does, then Cancel and the action. As in every [`Dialog`],
//! the focus starts on Cancel, the safe answer, and Escape or a click on the veil cancels; `danger` puts the action in
//! the danger colour when it cannot be undone.

use dioxus::prelude::*;

use super::Dialog;

#[component]
pub fn ConfirmDialog(
    open: bool,
    #[props(into)] title: String,
    /// What the action does, under the title.
    #[props(into)]
    message: String,
    #[props(into)] confirm: String,
    #[props(into)] cancel: String,
    /// The action cannot be undone.
    #[props(default)]
    danger: bool,
    onconfirm: EventHandler<()>,
    oncancel: EventHandler<()>,
) -> Element {
    rsx! {
        Dialog {
            open,
            title,
            confirm,
            cancel,
            danger,
            onconfirm,
            oncancel,
            p { "{message}" }
        }
    }
}
