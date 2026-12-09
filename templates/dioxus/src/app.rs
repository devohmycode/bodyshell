//! The window: a title bar the app draws itself (it moves the window, double-click maximizes, and it holds the
//! minimize, maximize and close buttons), a navigation pane that folds to its icons, the page chosen in it, the
//! frosted veil laid over everything, and the notifications.

use std::cell::Cell;
use std::rc::Rc;
use std::time::{Duration, Instant};

use dioxus::desktop::tao::event::{Event, WindowEvent};
use dioxus::desktop::tao::window::ResizeDirection;
use dioxus::desktop::{use_window, use_wry_event_handler};
use dioxus::html::input_data::MouseButton;
use dioxus::prelude::*;

use crate::components::{Icon, IconName, ToastHost};
use crate::i18n::tr;
use crate::pages;
use crate::settings::{self, SETTINGS};
use crate::theme;
use crate::{APP_INITIAL, APP_NAME};

/// The pages of the navigation pane. To add one: a variant here, its title and icon below, its place in
/// [`Page::MAIN`] or [`Page::FOOTER`], and its component in [`PageBody`].
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Page {
    Home,
    // @bodyshell:if gallery
    Gallery,
    // @bodyshell:end
    // @bodyshell:if glass && gallery
    Glass,
    // @bodyshell:end
    Appearance,
    About,
}

impl Page {
    /// The pages at the top of the pane.
    pub const MAIN: &[Page] = &[
        Page::Home,
        // @bodyshell:if gallery
        Page::Gallery,
        // @bodyshell:end
        // @bodyshell:if glass && gallery
        Page::Glass,
        // @bodyshell:end
    ];
    /// The pages kept at its foot.
    pub const FOOTER: &[Page] = &[Page::Appearance, Page::About];

    pub fn title(self) -> &'static str {
        match self {
            Page::Home => tr("Home"),
            // @bodyshell:if gallery
            Page::Gallery => tr("Gallery"),
            // @bodyshell:end
            // @bodyshell:if glass && gallery
            Page::Glass => tr("Glass"),
            // @bodyshell:end
            Page::Appearance => tr("Appearance"),
            Page::About => tr("About"),
        }
    }

    pub fn icon(self) -> IconName {
        match self {
            Page::Home => IconName::Home,
            // @bodyshell:if gallery
            Page::Gallery => IconName::Grid,
            // @bodyshell:end
            // @bodyshell:if glass && gallery
            Page::Glass => IconName::Droplet,
            // @bodyshell:end
            Page::Appearance => IconName::Palette,
            Page::About => IconName::Info,
        }
    }
}

/// The page on screen.
pub static PAGE: GlobalSignal<Page> = Signal::global(|| Page::Home);

/// Shows a page.
pub fn go(page: Page) {
    if *PAGE.peek() != page {
        *PAGE.write() = page;
    }
}

/// Two presses on the title bar within this time maximize or restore the window.
const DOUBLE_PRESS: Duration = Duration::from_millis(500);

#[component]
pub fn App() -> Element {
    let (theme_pref, accent, veil, strength, folded) = {
        let s = SETTINGS.read();
        (s.theme, theme::accent_css(&s.accent_color), s.veil, s.veil_strength, s.nav_folded)
    };
    // the page's light or dark class follows the setting (the page's head applied the one of the launch)
    use_effect(use_reactive!(|theme_pref| {
        document::eval(&theme::apply_script(theme_pref));
    }));
    // a new page starts at its top
    use_effect(move || {
        let _page = PAGE();
        document::eval("const c = document.querySelector('.content'); if (c) c.scrollTop = 0;");
    });
    rsx! {
        document::Title { "{APP_NAME}" }
        style { "{accent}" }
        div { class: "stage",
            ResizeEdges {}
            TitleBar {}
            div { class: "body",
                NavPane { folded }
                main { class: "content", PageBody {} }
            }
            if veil {
                Veil { strength }
            }
        }
        ToastHost {}
    }
}

#[component]
fn TitleBar() -> Element {
    let window = use_window();
    let mut maximized = use_signal(|| window.is_maximized());
    use_wry_event_handler(move |event, _| {
        if let Event::WindowEvent { event: WindowEvent::Resized(_), .. } = event {
            let now = dioxus::desktop::window().is_maximized();
            if now != *maximized.peek() {
                maximized.set(now);
            }
        }
    });
    let last_press = use_hook(|| Rc::new(Cell::new(None::<Instant>)));
    let is_maximized = maximized();
    let (drag, minimize, toggle, close) = (window.clone(), window.clone(), window.clone(), window.clone());
    rsx! {
        header { class: "titlebar",
            div {
                class: "titlebar__drag",
                onmousedown: move |e| {
                    if e.trigger_button() != Some(MouseButton::Primary) {
                        return;
                    }
                    let now = Instant::now();
                    if last_press.get().is_some_and(|before| now.duration_since(before) < DOUBLE_PRESS) {
                        last_press.set(None);
                        drag.toggle_maximized();
                    } else {
                        last_press.set(Some(now));
                        drag.drag();
                    }
                },
                span { class: "mark", aria_hidden: "true", "{APP_INITIAL}" }
                span { class: "titlebar__name", "{APP_NAME}" }
                span { class: "titlebar__page", {PAGE().title()} }
            }
            div { class: "window-controls",
                button {
                    r#type: "button",
                    aria_label: tr("Minimize"),
                    title: tr("Minimize"),
                    onclick: move |_| minimize.set_minimized(true),
                    Icon { name: IconName::Minus, size: 16 }
                }
                button {
                    r#type: "button",
                    aria_label: if is_maximized { tr("Restore") } else { tr("Maximize") },
                    title: if is_maximized { tr("Restore") } else { tr("Maximize") },
                    onclick: move |_| toggle.toggle_maximized(),
                    Icon { name: if is_maximized { IconName::Restore } else { IconName::Square }, size: 14 }
                }
                button {
                    r#type: "button",
                    class: "window-controls__close",
                    aria_label: tr("Close"),
                    title: tr("Close"),
                    onclick: move |_| {
                        settings::commit();
                        close.close();
                    },
                    Icon { name: IconName::Close, size: 16 }
                }
            }
        }
    }
}

/// The frameless window's edges, which resize it. On Windows the system's shadow already resizes it from the left,
/// right and bottom, so only the top is drawn there.
#[component]
fn ResizeEdges() -> Element {
    let window = use_window();
    let mut maximized = use_signal(|| window.is_maximized());
    use_wry_event_handler(move |event, _| {
        if let Event::WindowEvent { event: WindowEvent::Resized(_), .. } = event {
            let now = dioxus::desktop::window().is_maximized();
            if now != *maximized.peek() {
                maximized.set(now);
            }
        }
    });
    if maximized() {
        return rsx! {};
    }
    let edges: &[(ResizeDirection, &str)] = if cfg!(windows) {
        &[(ResizeDirection::North, "north"), (ResizeDirection::NorthWest, "north-west"), (ResizeDirection::NorthEast, "north-east")]
    } else {
        &[
            (ResizeDirection::North, "north"),
            (ResizeDirection::South, "south"),
            (ResizeDirection::East, "east"),
            (ResizeDirection::West, "west"),
            (ResizeDirection::NorthWest, "north-west"),
            (ResizeDirection::NorthEast, "north-east"),
            (ResizeDirection::SouthWest, "south-west"),
            (ResizeDirection::SouthEast, "south-east"),
        ]
    };
    rsx! {
        for (direction , name) in edges.iter().copied() {
            div {
                key: "{name}",
                class: "resize-edge resize-edge--{name}",
                onmousedown: {
                    let window = window.clone();
                    move |e: MouseEvent| {
                        if e.trigger_button() == Some(MouseButton::Primary) {
                            let _ = window.drag_resize_window(direction);
                        }
                    }
                },
            }
        }
    }
}

#[component]
fn NavPane(folded: bool) -> Element {
    let page = PAGE();
    let fold_label = if folded { tr("Open the pane") } else { tr("Fold the pane") };
    rsx! {
        nav { class: if folded { "nav nav--folded" } else { "nav" }, aria_label: tr("Navigation"),
            div { class: "nav__head",
                button {
                    r#type: "button",
                    class: "nav__fold",
                    aria_label: fold_label,
                    title: fold_label,
                    aria_expanded: !folded,
                    onclick: move |_| settings::update(|s| s.nav_folded = !s.nav_folded),
                    Icon { name: IconName::PanelLeft }
                }
                if !folded {
                    span { class: "nav__name", {tr("Navigation")} }
                }
            }
            div { class: "nav__group",
                for p in Page::MAIN.iter().copied() {
                    NavLink { key: "{p:?}", page: p, current: page == p, folded }
                }
            }
            div { class: "nav__group nav__group--foot",
                for p in Page::FOOTER.iter().copied() {
                    NavLink { key: "{p:?}", page: p, current: page == p, folded }
                }
            }
        }
    }
}

#[component]
fn NavLink(page: Page, current: bool, folded: bool) -> Element {
    let title = page.title();
    rsx! {
        button {
            r#type: "button",
            class: "nav__link",
            aria_current: if current { "page" } else { "false" },
            aria_label: title,
            title: if folded { title } else { "" },
            onclick: move |_| go(page),
            Icon { name: page.icon() }
            if !folded {
                span { "{title}" }
            }
        }
    }
}

#[component]
fn PageBody() -> Element {
    match PAGE() {
        Page::Home => rsx! {
            pages::home::Home {}
        },
        // @bodyshell:if gallery
        Page::Gallery => rsx! {
            pages::gallery::Gallery {}
        },
        // @bodyshell:end
        // @bodyshell:if glass && gallery
        Page::Glass => rsx! {
            pages::glass::Glass {}
        },
        // @bodyshell:end
        Page::Appearance => rsx! {
            pages::appearance::Appearance {}
        },
        Page::About => rsx! {
            pages::about::About {}
        },
    }
}

/// The frosted veil: see `.veil` in `src/styles/shell.css`.
#[component]
fn Veil(strength: u32) -> Element {
    let opacity = strength as f32 / 100.0;
    rsx! {
        div { class: "veil", aria_hidden: "true",
            div { class: "veil__group", style: "--veil-opacity: {opacity:.2};",
                div { class: "veil__media" }
                div { class: "veil__noise" }
            }
        }
    }
}
