//! Toasts of liquid glass on a GlassStage: news that arrives on the stage. The stage leans in towards where the toast
//! will stand, the toast comes up out of it on a spring, and a ripple runs out as the stage lets go. Toasts pile up
//! behind the newest; press the pile and it opens into a list. Swipe one to the right to dismiss it, press its action,
//! or focus it and press Escape; each leaves on its own after 5 s, paused while the pointer is over them. The toaster
//! stands at the stage's top right: put it straight in its GlassStage. Values from the liquid-glass kit
//! (glass-toast.tsx, and glass-gather.ts as formulas in the lens's lean).

use std::time::Duration;

use dioxus::prelude::*;

use super::super::use_id;
use super::{Options, use_part};

/// One piece of news: a title, a line under it, and the label of an action that dismisses it.
#[derive(Clone, PartialEq, Debug, Default)]
pub struct GlassToast {
    pub title: String,
    pub description: Option<String>,
    pub action: Option<String>,
    /// What a screen reader says when it arrives (the title by default).
    pub said: Option<String>,
}

/// The toasts a [`GlassToaster`] shows, newest first: make them with [`use_glass_toasts`], then
/// [`GlassToasts::notify`].
#[derive(Clone, Copy, PartialEq)]
pub struct GlassToasts {
    list: Signal<Vec<(u64, GlassToast)>>,
    said: Signal<String>,
    count: Signal<u64>,
}

/// Toasts for a [`GlassToaster`], kept by the component that calls it.
pub fn use_glass_toasts() -> GlassToasts {
    GlassToasts { list: use_signal(Vec::new), said: use_signal(String::new), count: use_signal(|| 0) }
}

impl GlassToasts {
    /// A toast arrives; a screen reader says it a moment later.
    pub fn notify(mut self, toast: GlassToast) {
        let key = *self.count.peek() + 1;
        self.count.set(key);
        let text = toast.said.clone().unwrap_or_else(|| toast.title.clone());
        self.list.write().insert(0, (key, toast));
        self.said.set(String::new());
        let mut said = self.said;
        spawn(async move {
            tokio::time::sleep(Duration::from_millis(100)).await;
            said.set(text);
        });
    }

    /// The toast `key` has left.
    fn forget(mut self, key: u64) {
        self.list.write().retain(|(k, _)| *k != key);
    }
}

#[component]
pub fn GlassToaster(
    toasts: GlassToasts,
    /// The region's accessible name.
    #[props(into)]
    label: String,
    /// The list's header and its buttons.
    #[props(into)]
    title: String,
    #[props(into)] show_less: String,
    #[props(into)] clear: String,
    #[props(into, default)] class: String,
    /// A toast's action was pressed (the toast leaves).
    onaction: Option<EventHandler<GlassToast>>,
) -> Element {
    let id = use_id("glass-toaster");
    let mounted = use_part("toaster", &id, Options::new().build());
    let list = toasts.list.read().clone();
    rsx! {
        div {
            id: "{id}",
            class: "glass-toaster {class}",
            "data-slot": "glass-toaster",
            "data-glass-skip": "",
            role: "region",
            aria_label: "{label}",
            onmounted: mounted,
            div { class: "glass-toaster__head", "data-glass-head": "", hidden: true,
                b { class: "glass-toaster__title", "{title}" }
                span { class: "glass-toaster__wrap",
                    button { r#type: "button", class: "glass-toaster__button", "data-glass-act": "less", "{show_less}" }
                }
                span { class: "glass-toaster__wrap",
                    button { r#type: "button", class: "glass-toaster__button", "data-glass-act": "clear", "{clear}" }
                }
            }
            for (key , toast) in list {
                div {
                    key: "{key}",
                    class: "glass-toast",
                    "data-glass-toast": "",
                    "data-id": "{key}",
                    role: "group",
                    aria_labelledby: "{id}-{key}-title",
                    tabindex: "0",
                    div { class: "glass-toast__body",
                        div { class: "glass-toast__text",
                            b { id: "{id}-{key}-title", class: "glass-toast__title", "{toast.title}" }
                            if let Some(description) = &toast.description {
                                span { class: "glass-toast__description", "{description}" }
                            }
                        }
                        if let Some(action) = toast.action.clone() {
                            button {
                                r#type: "button",
                                class: "glass-toast__action",
                                "data-glass-dismiss": "",
                                onclick: {
                                    let toast = toast.clone();
                                    move |_| {
                                        if let Some(onaction) = onaction {
                                            onaction.call(toast.clone());
                                        }
                                    }
                                },
                                "{action}"
                            }
                        }
                    }
                }
            }
            span { class: "visually-hidden", role: "status", aria_live: "polite", aria_atomic: "true", "{toasts.said}" }
            // (a toast that has left: the glass says its key here)
            input {
                id: "{id}-value",
                r#type: "hidden",
                oninput: move |e| {
                    if let Ok(key) = e.value().parse::<u64>() {
                        toasts.forget(key);
                    }
                },
            }
        }
    }
}
