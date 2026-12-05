//! Tabs, as the ARIA tabs pattern: Tab reaches the open tab, the left and right arrows (and Home, End) open the next
//! one and move the focus to it, Tab again goes into the panel. The caller gives the panel of the open tab.

use std::rc::Rc;

use dioxus::prelude::*;

/// The tab the keys of a tab list open, or `None` for a key it does not use. Pure.
pub fn next_tab(key: &Key, selected: usize, count: usize) -> Option<usize> {
    if count == 0 {
        return None;
    }
    match key {
        Key::ArrowRight => Some((selected + 1) % count),
        Key::ArrowLeft => Some((selected + count - 1) % count),
        Key::Home => Some(0),
        Key::End => Some(count - 1),
        _ => None,
    }
}

/// `id` names the tabs and the panel and must be unique in the window.
#[component]
pub fn Tabs(#[props(into)] id: String, #[props(into)] label: String, tabs: Vec<String>, selected: usize, onselect: EventHandler<usize>, children: Element) -> Element {
    let mut handles = use_signal(Vec::<Option<Rc<MountedData>>>::new);
    let count = tabs.len();
    let open = move |i: usize| {
        onselect.call(i);
        if let Some(Some(tab)) = handles.peek().get(i).cloned() {
            spawn(async move {
                let _ = tab.set_focus(true).await;
            });
        }
    };
    rsx! {
        div { class: "tabs",
            div { class: "tabs__list", role: "tablist", aria_label: "{label}",
                for (i , text) in tabs.into_iter().enumerate() {
                    button {
                        key: "{i}",
                        r#type: "button",
                        class: "tabs__tab",
                        role: "tab",
                        id: "{id}-tab-{i}",
                        aria_selected: i == selected,
                        aria_controls: "{id}-panel",
                        tabindex: if i == selected { "0" } else { "-1" },
                        onmounted: move |e| {
                            let mut list = handles.write();
                            if list.len() <= i {
                                list.resize(i + 1, None);
                            }
                            list[i] = Some(e.data());
                        },
                        onclick: move |_| open(i),
                        onkeydown: move |e| {
                            if let Some(next) = next_tab(&e.key(), selected, count) {
                                e.prevent_default();
                                open(next);
                            }
                        },
                        "{text}"
                    }
                }
            }
            div {
                class: "tabs__panel",
                role: "tabpanel",
                id: "{id}-panel",
                tabindex: "0",
                aria_labelledby: "{id}-tab-{selected}",
                {children}
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_arrows_go_round_the_tabs() {
        assert_eq!(next_tab(&Key::ArrowRight, 0, 3), Some(1));
        assert_eq!(next_tab(&Key::ArrowRight, 2, 3), Some(0));
        assert_eq!(next_tab(&Key::ArrowLeft, 0, 3), Some(2));
        assert_eq!(next_tab(&Key::Home, 2, 3), Some(0));
        assert_eq!(next_tab(&Key::End, 0, 3), Some(2));
        assert_eq!(next_tab(&Key::ArrowDown, 0, 3), None);
    }
}
