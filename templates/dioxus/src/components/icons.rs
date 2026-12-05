//! The icons: Lucide's outlines (ISC licence, see `THIRD_PARTY_NOTICES.md`), drawn in the text's colour. To add one:
//! a variant here and its paths, copied from lucide.dev, in [`Icon`].

use dioxus::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum IconName {
    Home,
    Palette,
    Info,
    Grid,
    PanelLeft,
    Minus,
    Square,
    Restore,
    Close,
    Check,
    Reset,
    Folder,
    Languages,
    Layers,
    Contrast,
    Droplet,
    Code,
    FileText,
    CircleCheck,
    TriangleAlert,
    CircleX,
    Bell,
    ChevronDown,
    ChevronRight,
    ArrowUp,
    ArrowDown,
    ArrowUpDown,
    Inbox,
    Ellipsis,
}

/// An icon, `size` pixels square, hidden from screen readers (the control that holds it carries the label).
#[component]
pub fn Icon(name: IconName, #[props(default = 18)] size: u32) -> Element {
    rsx! {
        svg {
            class: "icon",
            width: "{size}",
            height: "{size}",
            view_box: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            stroke_width: "2",
            stroke_linecap: "round",
            stroke_linejoin: "round",
            "aria-hidden": "true",
            match name {
                IconName::Home => rsx! {
                    path { d: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" }
                    path { d: "M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" }
                },
                IconName::Palette => rsx! {
                    circle { cx: "13.5", cy: "6.5", r: ".5", fill: "currentColor" }
                    circle { cx: "17.5", cy: "10.5", r: ".5", fill: "currentColor" }
                    circle { cx: "8.5", cy: "7.5", r: ".5", fill: "currentColor" }
                    circle { cx: "6.5", cy: "12.5", r: ".5", fill: "currentColor" }
                    path { d: "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" }
                },
                IconName::Info => rsx! {
                    circle { cx: "12", cy: "12", r: "10" }
                    path { d: "M12 16v-4" }
                    path { d: "M12 8h.01" }
                },
                IconName::Grid => rsx! {
                    rect { width: "7", height: "7", x: "3", y: "3", rx: "1" }
                    rect { width: "7", height: "7", x: "14", y: "3", rx: "1" }
                    rect { width: "7", height: "7", x: "14", y: "14", rx: "1" }
                    rect { width: "7", height: "7", x: "3", y: "14", rx: "1" }
                },
                IconName::PanelLeft => rsx! {
                    rect { width: "18", height: "18", x: "3", y: "3", rx: "2" }
                    path { d: "M9 3v18" }
                },
                IconName::Minus => rsx! {
                    path { d: "M5 12h14" }
                },
                IconName::Square => rsx! {
                    rect { width: "16", height: "16", x: "4", y: "4", rx: "2" }
                },
                IconName::Restore => rsx! {
                    rect { width: "13", height: "13", x: "8", y: "8", rx: "2" }
                    path { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }
                },
                IconName::Close => rsx! {
                    path { d: "M18 6 6 18" }
                    path { d: "m6 6 12 12" }
                },
                IconName::Check => rsx! {
                    path { d: "M20 6 9 17l-5-5" }
                },
                IconName::Reset => rsx! {
                    path { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }
                    path { d: "M3 3v5h5" }
                },
                IconName::Folder => rsx! {
                    path { d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" }
                },
                IconName::Languages => rsx! {
                    path { d: "m5 8 6 6" }
                    path { d: "m4 14 6-6 2-3" }
                    path { d: "M2 5h12" }
                    path { d: "M7 2h1" }
                    path { d: "m22 22-5-10-5 10" }
                    path { d: "M14 18h6" }
                },
                IconName::Layers => rsx! {
                    path { d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" }
                    path { d: "m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" }
                    path { d: "m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" }
                },
                IconName::Contrast => rsx! {
                    circle { cx: "12", cy: "12", r: "10" }
                    path { d: "M12 18a6 6 0 0 0 0-12v12z" }
                },
                IconName::Droplet => rsx! {
                    path { d: "M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" }
                },
                IconName::Code => rsx! {
                    path { d: "m16 18 6-6-6-6" }
                    path { d: "m8 6-6 6 6 6" }
                },
                IconName::FileText => rsx! {
                    path { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" }
                    path { d: "M14 2v4a2 2 0 0 0 2 2h4" }
                    path { d: "M10 9H8" }
                    path { d: "M16 13H8" }
                    path { d: "M16 17H8" }
                },
                IconName::CircleCheck => rsx! {
                    circle { cx: "12", cy: "12", r: "10" }
                    path { d: "m9 12 2 2 4-4" }
                },
                IconName::TriangleAlert => rsx! {
                    path { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" }
                    path { d: "M12 9v4" }
                    path { d: "M12 17h.01" }
                },
                IconName::CircleX => rsx! {
                    circle { cx: "12", cy: "12", r: "10" }
                    path { d: "m15 9-6 6" }
                    path { d: "m9 9 6 6" }
                },
                IconName::Bell => rsx! {
                    path { d: "M10.268 21a2 2 0 0 0 3.464 0" }
                    path { d: "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" }
                },
                IconName::ChevronDown => rsx! {
                    path { d: "m6 9 6 6 6-6" }
                },
                IconName::ChevronRight => rsx! {
                    path { d: "m9 18 6-6-6-6" }
                },
                IconName::ArrowUp => rsx! {
                    path { d: "m5 12 7-7 7 7" }
                    path { d: "M12 19V5" }
                },
                IconName::ArrowDown => rsx! {
                    path { d: "M12 5v14" }
                    path { d: "m19 12-7 7-7-7" }
                },
                IconName::ArrowUpDown => rsx! {
                    path { d: "m21 16-4 4-4-4" }
                    path { d: "M17 20V4" }
                    path { d: "m3 8 4-4 4 4" }
                    path { d: "M7 4v16" }
                },
                IconName::Inbox => rsx! {
                    polyline { points: "22 12 16 12 14 15 10 15 8 12 2 12" }
                    path { d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" }
                },
                IconName::Ellipsis => rsx! {
                    circle { cx: "12", cy: "12", r: "1" }
                    circle { cx: "19", cy: "12", r: "1" }
                    circle { cx: "5", cy: "12", r: "1" }
                },
            }
        }
    }
}
