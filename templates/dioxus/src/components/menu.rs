//! A menu opened from a button, as the ARIA menu button. Enter, Space or Down open it on its first item, Up on its
//! last; in it the arrows go round the items, Home and End and the first letters move too, Enter or Space chooses,
//! and Escape or Tab closes it and gives the focus back to the button. A click outside closes it too. Its items are
//! actions, ticked items and separators; a disabled item is reached but cannot be chosen; a shortcut is shown beside
//! its item and given to assistive technology (`aria-keyshortcuts`).

use std::rc::Rc;
use std::time::Instant;

use dioxus::prelude::*;

use super::keys::{TypeAhead, find, step, typed};
use super::{Icon, IconName, use_id};

/// An item of a [`DropdownMenu`]. Build one with [`MenuItem::action`] or [`MenuItem::check`], then
/// [`MenuItem::shortcut`] and [`MenuItem::disabled`]; or a [`MenuItem::Separator`].
#[derive(Clone, PartialEq, Debug)]
pub enum MenuItem {
    /// An action, or an item ticked or not when `checked` is set: its id, given back when it is chosen, its label,
    /// the keys shown beside it (`"Ctrl+N"`, or empty) and whether it can be chosen.
    Item { id: String, label: String, shortcut: String, checked: Option<bool>, disabled: bool },
    /// A line between groups of items.
    Separator,
}

impl MenuItem {
    pub fn action(id: impl Into<String>, label: impl Into<String>) -> Self {
        MenuItem::Item { id: id.into(), label: label.into(), shortcut: String::new(), checked: None, disabled: false }
    }

    pub fn check(id: impl Into<String>, label: impl Into<String>, checked: bool) -> Self {
        MenuItem::Item { id: id.into(), label: label.into(), shortcut: String::new(), checked: Some(checked), disabled: false }
    }

    /// The keys that run the same action, shown beside the item (the app binds them itself).
    pub fn shortcut(mut self, keys: impl Into<String>) -> Self {
        if let MenuItem::Item { shortcut, .. } = &mut self {
            *shortcut = keys.into();
        }
        self
    }

    pub fn disabled(mut self) -> Self {
        if let MenuItem::Item { disabled, .. } = &mut self {
            *disabled = true;
        }
        self
    }

    fn label(&self) -> &str {
        match self {
            MenuItem::Item { label, .. } => label,
            MenuItem::Separator => "",
        }
    }
}

/// `label` names the button (shown, or only read aloud when `icon_only`); `onselect` gets the id of the item chosen.
#[component]
pub fn DropdownMenu(
    #[props(into)] label: String,
    icon: Option<IconName>,
    #[props(default)] icon_only: bool,
    items: Vec<MenuItem>,
    onselect: EventHandler<String>,
) -> Element {
    let id = use_id("menu");
    let mut open = use_signal(|| false);
    let mut search = use_signal(TypeAhead::default);
    // the item to focus once the menu is drawn, and each item's element
    let mut focus_on = use_signal(|| None::<usize>);
    let mut handles = use_signal(Vec::<Option<Rc<MountedData>>>::new);
    let mut trigger = use_signal(|| None::<Rc<MountedData>>);

    let count = items.len();
    let labels: Vec<String> = items.iter().map(|item| item.label().to_lowercase()).collect();
    let separators: Vec<bool> = items.iter().map(|item| *item == MenuItem::Separator).collect();
    let first = separators.iter().position(|s| !s).unwrap_or(0);
    let last = separators.iter().rposition(|s| !s).unwrap_or(0);

    let focus = move |i: usize| {
        if let Some(Some(element)) = handles.peek().get(i).cloned() {
            spawn(async move {
                let _ = element.set_focus(true).await;
            });
        }
    };
    let mut show = move |at: usize| {
        focus_on.set(Some(at));
        if open() {
            focus(at);
        } else {
            open.set(true);
        }
    };
    let mut close = move || {
        open.set(false);
        focus_on.set(None);
        if let Some(element) = trigger.peek().clone() {
            spawn(async move {
                let _ = element.set_focus(true).await;
            });
        }
    };
    let choose = {
        let items = items.clone();
        move |i: usize| {
            if let Some(MenuItem::Item { id, disabled: false, .. }) = items.get(i) {
                close();
                onselect.call(id.clone());
            }
        }
    };

    let menu_keys = {
        let mut choose = choose.clone();
        let separators = separators.clone();
        move |e: KeyboardEvent| {
            let Some(at) = *focus_on.peek() else { return };
            let key = e.key();
            match key {
                Key::Escape | Key::Tab => {
                    e.prevent_default();
                    e.stop_propagation();
                    close();
                }
                Key::Enter => {
                    e.prevent_default();
                    choose(at);
                }
                Key::Character(ref c) if c == " " => {
                    e.prevent_default();
                    choose(at);
                }
                Key::Home => {
                    e.prevent_default();
                    show(first);
                }
                Key::End => {
                    e.prevent_default();
                    show(last);
                }
                Key::ArrowDown | Key::ArrowUp => {
                    e.prevent_default();
                    // (round the items, over the separators)
                    let mut next = at;
                    for _ in 0..count {
                        next = step(&key, next, count, true).unwrap_or(next);
                        if !separators[next] {
                            break;
                        }
                    }
                    show(next);
                }
                _ => {
                    if let Some(c) = typed(&e) {
                        e.prevent_default();
                        let query = search.write().push(c, Instant::now());
                        if let Some(found) = find(&labels, at, &query, |i| separators[i]) {
                            show(found);
                        }
                    }
                }
            }
        }
    };

    let is_open = open();
    rsx! {
        div { class: "menu",
            button {
                r#type: "button",
                class: if icon_only { "icon-button" } else { "btn btn--standard" },
                id: "{id}-button",
                aria_label: if icon_only { Some(label.clone()) } else { None },
                title: if icon_only { Some(label.clone()) } else { None },
                aria_haspopup: "menu",
                aria_expanded: is_open,
                aria_controls: "{id}-list",
                onmounted: move |e| trigger.set(Some(e.data())),
                onclick: move |_| {
                    if open() {
                        open.set(false);
                    } else {
                        show(first);
                    }
                },
                onkeydown: move |e| {
                    match e.key() {
                        Key::ArrowDown => {
                            e.prevent_default();
                            show(first);
                        }
                        Key::ArrowUp => {
                            e.prevent_default();
                            show(last);
                        }
                        _ => {}
                    }
                },
                if let Some(icon) = icon {
                    Icon { name: icon, size: 16 }
                }
                if !icon_only {
                    span { "{label}" }
                    Icon { name: IconName::ChevronDown, size: 14 }
                }
            }
            if is_open {
                div { class: "popup-scrim", onclick: move |_| open.set(false) }
                div {
                    id: "{id}-list",
                    class: "popup menu__list",
                    role: "menu",
                    aria_labelledby: "{id}-button",
                    onkeydown: menu_keys,
                    for (i , item) in items.into_iter().enumerate() {
                        if let MenuItem::Item { label, shortcut, checked, disabled, .. } = item {
                            div {
                                key: "{i}",
                                class: "popup__item",
                                role: if checked.is_some() { "menuitemcheckbox" } else { "menuitem" },
                                tabindex: "-1",
                                aria_checked: checked.map(|c| c.to_string()),
                                aria_disabled: if disabled { Some("true") } else { None },
                                aria_keyshortcuts: if shortcut.is_empty() { None } else { Some(shortcut.clone()) },
                                onmounted: move |e| {
                                    let element = e.data();
                                    let mut list = handles.write();
                                    if list.len() <= i {
                                        list.resize(i + 1, None);
                                    }
                                    list[i] = Some(element.clone());
                                    if *focus_on.peek() == Some(i) {
                                        spawn(async move {
                                            let _ = element.set_focus(true).await;
                                        });
                                    }
                                },
                                onfocus: move |_| focus_on.set(Some(i)),
                                onclick: {
                                    let mut choose = choose.clone();
                                    move |_| choose(i)
                                },
                                span { class: "popup__mark",
                                    if checked == Some(true) {
                                        Icon { name: IconName::Check, size: 14 }
                                    }
                                }
                                span { class: "popup__label", "{label}" }
                                if !shortcut.is_empty() {
                                    span { class: "popup__shortcut", "{shortcut}" }
                                }
                            }
                        } else {
                            div { key: "{i}", class: "popup__separator", role: "separator" }
                        }
                    }
                }
            }
        }
    }
}
