//! Notifications: [`notify`] shows a short message at the bottom right of the window for a few seconds, and stays
//! while the pointer rests on it; its close button (reached with Tab) dismisses it sooner. [`notify_with_action`]
//! adds a button that runs an action ("Undo"). A notification never takes the focus; screen readers read each one as
//! it comes (`role="status"`). [`ToastHost`] is placed once, at the root of the app.

use std::rc::Rc;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

use dioxus::prelude::*;

use super::{Icon, IconButton, IconName};
use crate::i18n::tr;

/// What a notification tells, by its icon and colour.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum ToastKind {
    Info,
    Success,
    Warning,
    Error,
}

impl ToastKind {
    fn class(self) -> &'static str {
        match self {
            ToastKind::Info => "toast toast--info",
            ToastKind::Success => "toast toast--success",
            ToastKind::Warning => "toast toast--warning",
            ToastKind::Error => "toast toast--error",
        }
    }

    fn icon(self) -> IconName {
        match self {
            ToastKind::Info => IconName::Info,
            ToastKind::Success => IconName::CircleCheck,
            ToastKind::Warning => IconName::TriangleAlert,
            ToastKind::Error => IconName::CircleX,
        }
    }
}

/// A notification's button: its label and what it runs.
#[derive(Clone)]
struct Action {
    label: String,
    run: Rc<dyn Fn()>,
}

impl PartialEq for Action {
    fn eq(&self, other: &Self) -> bool {
        self.label == other.label && Rc::ptr_eq(&self.run, &other.run)
    }
}

#[derive(Clone, PartialEq)]
struct Toast {
    id: u64,
    kind: ToastKind,
    text: String,
    action: Option<Action>,
}

/// How long a notification stays.
const SHOWN_FOR: Duration = Duration::from_secs(5);
/// How often a notification left under the pointer looks whether the pointer has gone.
const RECHECK: Duration = Duration::from_millis(400);

static TOASTS: GlobalSignal<Vec<Toast>> = Signal::global(Vec::new);
/// The notification under the pointer, if any.
static HOVERED: GlobalSignal<Option<u64>> = Signal::global(|| None);
static NEXT_ID: AtomicU64 = AtomicU64::new(1);

/// Shows a notification (a text already translated).
pub fn notify(kind: ToastKind, text: impl Into<String>) {
    show(kind, text.into(), None);
}

/// Shows a notification with a button (`label`, already translated) that runs `action` and dismisses it.
pub fn notify_with_action(kind: ToastKind, text: impl Into<String>, label: impl Into<String>, action: impl Fn() + 'static) {
    show(kind, text.into(), Some(Action { label: label.into(), run: Rc::new(action) }));
}

fn show(kind: ToastKind, text: String, action: Option<Action>) {
    let id = NEXT_ID.fetch_add(1, Ordering::Relaxed);
    TOASTS.write().push(Toast { id, kind, text, action });
    // (at the root: the notification goes away even if the page that showed it is left)
    dioxus::core::spawn_forever(async move {
        tokio::time::sleep(SHOWN_FOR).await;
        while *HOVERED.peek() == Some(id) {
            tokio::time::sleep(RECHECK).await;
        }
        dismiss(id);
    });
}

fn dismiss(id: u64) {
    TOASTS.write().retain(|t| t.id != id);
    if *HOVERED.peek() == Some(id) {
        *HOVERED.write() = None;
    }
}

#[component]
pub fn ToastHost() -> Element {
    rsx! {
        div { class: "toasts", role: "status", aria_live: "polite",
            for toast in TOASTS.read().iter().cloned() {
                div {
                    key: "{toast.id}",
                    class: toast.kind.class(),
                    onmouseenter: move |_| *HOVERED.write() = Some(toast.id),
                    onmouseleave: move |_| *HOVERED.write() = None,
                    span { class: "toast__icon", Icon { name: toast.kind.icon() } }
                    p { class: "toast__text", "{toast.text}" }
                    if let Some(action) = toast.action.clone() {
                        button {
                            r#type: "button",
                            class: "btn btn--subtle toast__action",
                            onclick: move |_| {
                                (action.run)();
                                dismiss(toast.id);
                            },
                            "{action.label}"
                        }
                    }
                    IconButton { icon: IconName::Close, label: tr("Dismiss"), onclick: move |_| dismiss(toast.id) }
                }
            }
        }
    }
}
