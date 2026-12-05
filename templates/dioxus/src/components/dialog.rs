//! A modal dialog that asks to confirm or cancel. It takes the focus when it opens (on Cancel, the safe choice), keeps
//! Tab between its two buttons, closes on Escape or a click on the veil around it, and gives the focus back to what
//! held it before.

use std::rc::Rc;

use dioxus::prelude::*;

/// Records what holds the focus before the dialog takes it, and gives it back.
const KEEP_FOCUS: &str = "window.dialogOpener = document.activeElement;";
const GIVE_FOCUS_BACK: &str = "if (window.dialogOpener && window.dialogOpener.focus) { window.dialogOpener.focus(); } window.dialogOpener = null;";

#[component]
pub fn Dialog(
    open: bool,
    #[props(into)] title: String,
    #[props(into)] confirm: String,
    #[props(into)] cancel: String,
    /// The confirm button says the action cannot be undone.
    #[props(default)]
    danger: bool,
    onconfirm: EventHandler<()>,
    oncancel: EventHandler<()>,
    children: Element,
) -> Element {
    let mut first = use_signal(|| None::<Rc<MountedData>>);
    let mut last = use_signal(|| None::<Rc<MountedData>>);
    if !open {
        return rsx! {};
    }
    let focus = move |target: Signal<Option<Rc<MountedData>>>| {
        if let Some(element) = target.peek().clone() {
            spawn(async move {
                let _ = element.set_focus(true).await;
            });
        }
    };
    let close = move |confirmed: bool| {
        document::eval(GIVE_FOCUS_BACK);
        if confirmed {
            onconfirm.call(());
        } else {
            oncancel.call(());
        }
    };
    rsx! {
        div {
            onkeydown: move |e| {
                if e.key() == Key::Escape {
                    e.stop_propagation();
                    close(false);
                }
            },
            div { class: "dialog__scrim", onclick: move |_| close(false) }
            div {
                class: "dialog__panel",
                role: "dialog",
                aria_modal: "true",
                aria_labelledby: "dialog-title",
                // (Tab past the last button comes back to the first, Shift+Tab before the first goes to the last)
                div { tabindex: "0", onfocus: move |_| focus(last) }
                h2 { id: "dialog-title", class: "dialog__title", "{title}" }
                div { class: "dialog__body", {children} }
                div { class: "dialog__footer",
                    button {
                        r#type: "button",
                        class: "btn btn--standard",
                        onmounted: move |e| {
                            let element = e.data();
                            first.set(Some(element.clone()));
                            document::eval(KEEP_FOCUS);
                            spawn(async move {
                                let _ = element.set_focus(true).await;
                            });
                        },
                        onclick: move |_| close(false),
                        "{cancel}"
                    }
                    button {
                        r#type: "button",
                        class: if danger { "btn btn--danger" } else { "btn btn--accent" },
                        onmounted: move |e| last.set(Some(e.data())),
                        onclick: move |_| close(true),
                        "{confirm}"
                    }
                }
                div { tabindex: "0", onfocus: move |_| focus(first) }
            }
        }
    }
}
