//! A short text about a control, shown above it when the pointer rests on it or the keyboard focuses it, after a short
//! delay; Escape hides it, leaving the pointer or the focus too. It stays while the pointer is on the text itself. The
//! control is described by it (`aria-describedby`), so assistive technology reads it with the control's name.

use std::time::Duration;

use dioxus::prelude::*;

use super::use_id;

/// How long the pointer or the focus rests on the control before the text shows.
const DELAY: Duration = Duration::from_millis(500);

/// `children` is the control the text is about: its first element that takes the focus gets the description.
#[component]
pub fn Tooltip(#[props(into)] text: String, children: Element) -> Element {
    let id = use_id("tooltip");
    let mut shown = use_signal(|| false);
    // each pointer or focus move counts, so a late timer does not show a text already left
    let mut turn = use_signal(|| 0u64);

    let mut show_later = move || {
        let mine = *turn.peek() + 1;
        turn.set(mine);
        spawn(async move {
            tokio::time::sleep(DELAY).await;
            if *turn.peek() == mine {
                shown.set(true);
            }
        });
    };
    let mut hide = move || {
        turn += 1;
        if *shown.peek() {
            shown.set(false);
        }
    };

    let describe = format!(
        "const tip = document.getElementById('{id}'); const control = tip?.parentElement?.querySelector('button, a[href], input, select, textarea, [tabindex]'); if (control) control.setAttribute('aria-describedby', '{id}');"
    );
    rsx! {
        span {
            class: "tooltip-anchor",
            onmounted: move |_| {
                document::eval(&describe);
            },
            onmouseenter: move |_| show_later(),
            onmouseleave: move |_| hide(),
            onfocusin: move |_| show_later(),
            onfocusout: move |_| hide(),
            onkeydown: move |e| {
                if e.key() == Key::Escape && shown() {
                    e.stop_propagation();
                    hide();
                }
            },
            {children}
            span {
                id: "{id}",
                class: if shown() { "tooltip tooltip--shown" } else { "tooltip" },
                role: "tooltip",
                "{text}"
            }
        }
    }
}
