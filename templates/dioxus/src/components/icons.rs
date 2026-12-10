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
    // (the glass components': each on one line, which the component adds alone)
    // @bodyshell:if component:glass-accordion
    ChevronUp,
    // @bodyshell:end
    // @bodyshell:if component:glass-search
    Search,
    // @bodyshell:end
    // @bodyshell:if glass && gallery
    // (the Glass page's demos)
    Plus,
    ArrowLeft,
    Archive,
    Flag,
    Clock,
    Moon,
    Sun,
    Cloud,
    Mail,
    Pencil,
    Copy,
    Share,
    Trash,
    AlarmClock,
    Sunrise,
    Bookmark,
    Download,
    Users,
    Zap,
    CirclePlus,
    // @bodyshell:end
}

/// An icon, `size` pixels square, its lines `stroke` wide (2 by default), hidden from screen readers (the control
/// that holds it carries the label).
#[component]
pub fn Icon(name: IconName, #[props(default = 18)] size: u32, #[props(default = 2.0)] stroke: f64) -> Element {
    rsx! {
        svg {
            class: "icon",
            width: "{size}",
            height: "{size}",
            view_box: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            stroke_width: "{stroke}",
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
                // @bodyshell:if component:glass-accordion
                IconName::ChevronUp => rsx! { path { d: "m18 15-6-6-6 6" } },
                // @bodyshell:end
                // @bodyshell:if component:glass-search
                IconName::Search => rsx! { path { d: "m21 21-4.34-4.34" } circle { cx: "11", cy: "11", r: "8" } },
                // @bodyshell:end
                // @bodyshell:if glass && gallery
                IconName::Plus => rsx! {
                    path { d: "M5 12h14" }
                    path { d: "M12 5v14" }
                },
                IconName::ArrowLeft => rsx! {
                    path { d: "m12 19-7-7 7-7" }
                    path { d: "M19 12H5" }
                },
                IconName::Archive => rsx! {
                    rect { width: "20", height: "5", x: "2", y: "3", rx: "1" }
                    path { d: "M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" }
                    path { d: "M10 12h4" }
                },
                IconName::Flag => rsx! {
                    path { d: "M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528" }
                },
                IconName::Clock => rsx! {
                    circle { cx: "12", cy: "12", r: "10" }
                    path { d: "M12 6v6l4 2" }
                },
                IconName::Moon => rsx! {
                    path { d: "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" }
                },
                IconName::Sun => rsx! {
                    circle { cx: "12", cy: "12", r: "4" }
                    path { d: "M12 2v2" }
                    path { d: "M12 20v2" }
                    path { d: "m4.93 4.93 1.41 1.41" }
                    path { d: "m17.66 17.66 1.41 1.41" }
                    path { d: "M2 12h2" }
                    path { d: "M20 12h2" }
                    path { d: "m6.34 17.66-1.41 1.41" }
                    path { d: "m19.07 4.93-1.41 1.41" }
                },
                IconName::Cloud => rsx! {
                    path { d: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9" }
                },
                IconName::Mail => rsx! {
                    path { d: "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" }
                    rect { x: "2", y: "4", width: "20", height: "16", rx: "2" }
                },
                IconName::Pencil => rsx! {
                    path { d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" }
                    path { d: "m15 5 4 4" }
                },
                IconName::Copy => rsx! {
                    rect { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }
                    path { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }
                },
                IconName::Share => rsx! {
                    path { d: "M12 2v13" }
                    path { d: "m16 6-4-4-4 4" }
                    path { d: "M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" }
                },
                IconName::Trash => rsx! {
                    path { d: "M10 11v6" }
                    path { d: "M14 11v6" }
                    path { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" }
                    path { d: "M3 6h18" }
                    path { d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }
                },
                IconName::AlarmClock => rsx! {
                    circle { cx: "12", cy: "13", r: "8" }
                    path { d: "M12 9v4l2 2" }
                    path { d: "M5 3 2 6" }
                    path { d: "m22 6-3-3" }
                    path { d: "M6.38 18.7 4 21" }
                    path { d: "M17.64 18.67 20 21" }
                },
                IconName::Sunrise => rsx! {
                    path { d: "M12 3v6" }
                    path { d: "M16 17a4 4 0 0 0-8 0" }
                    path { d: "m19.07 9.93-1.41 1.41" }
                    path { d: "M2 17h2" }
                    path { d: "M20 17h2" }
                    path { d: "M22 21H2" }
                    path { d: "m4.93 9.93 1.41 1.41" }
                    path { d: "m9 6 3-3 3 3" }
                },
                IconName::Bookmark => rsx! {
                    path { d: "M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" }
                },
                IconName::Download => rsx! {
                    path { d: "M12 15V3" }
                    path { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }
                    path { d: "m7 10 5 5 5-5" }
                },
                IconName::Users => rsx! {
                    path { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }
                    path { d: "M16 3.128a4 4 0 0 1 0 7.744" }
                    path { d: "M22 21v-2a4 4 0 0 0-3-3.87" }
                    circle { cx: "9", cy: "7", r: "4" }
                },
                IconName::Zap => rsx! {
                    path { d: "M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" }
                },
                IconName::CirclePlus => rsx! {
                    circle { cx: "12", cy: "12", r: "10" }
                    path { d: "M8 12h8" }
                    path { d: "M12 8v8" }
                },
                // @bodyshell:end
            }
        }
    }
}
