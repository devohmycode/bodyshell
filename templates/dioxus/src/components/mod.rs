//! The base components, written in `rsx!`: the 24 of a windowed app (button, text field, text area, checkbox, switch,
//! choice, select, slider, tabs, list, table, dialog, confirm dialog, drop-down menu, tooltip, progress bar, spinner,
//! notifications, alert, badge, empty state, card, separator, collapsible), each in a file of its own with its style
//! sheet beside it (`button.rs` and `button.css`). Each one is a native element (`button`, `input`) or carries its ARIA
//! role and its keys, so the keyboard reaches it as the mouse does. State stays with the caller: a component gets its
//! value and calls back with the new one.
//!
//! A few files hold what they share: `icons.rs`, `keys.rs` (the keys that move a choice among items), `layout.rs` (a
//! page's header and section titles), `src/styles/components.css` (the frame of a field, the pop-ups, the animations)
//! and this file, which declares them, re-exports what they offer and gathers their style sheets ([`style`]) and
//! scripts ([`scripts`]). Each component's lines here (its `mod` and `pub use`, and its sheet) sit in blocks of their
//! own, so that the component can be installed alone (`create-bodyshell add`).
// @bodyshell:if !gallery
// (the components this app does not use yet stay ready; the gallery module shows them all: `npx create-bodyshell add gallery`)
#![allow(dead_code, unused_imports)]
// @bodyshell:end

use std::sync::atomic::{AtomicU64, Ordering};

use dioxus::prelude::*;

// @bodyshell:if component:alert
mod alert;
pub use alert::{Alert, AlertKind};
// @bodyshell:end
// @bodyshell:if component:badge
mod badge;
pub use badge::{Badge, BadgeKind};
// @bodyshell:end
// @bodyshell:if component:button
mod button;
pub use button::{Button, ButtonKind, IconButton};
// @bodyshell:end
// @bodyshell:if component:card
mod card;
pub use card::{Panel, SettingCard};
// @bodyshell:end
// @bodyshell:if component:checkbox
mod checkbox;
pub use checkbox::Checkbox;
// @bodyshell:end
// @bodyshell:if component:collapsible
mod collapsible;
pub use collapsible::Collapsible;
// @bodyshell:end
// @bodyshell:if component:confirm-dialog
mod confirm_dialog;
pub use confirm_dialog::ConfirmDialog;
// @bodyshell:end
// @bodyshell:if component:dialog
mod dialog;
pub use dialog::Dialog;
// @bodyshell:end
// @bodyshell:if component:dropdown-menu
mod dropdown_menu;
pub use dropdown_menu::{DropdownMenu, MenuItem};
// @bodyshell:end
// @bodyshell:if component:empty-state
mod empty_state;
pub use empty_state::EmptyState;
// @bodyshell:end
// @bodyshell:if component:glass-stage
pub mod glass;
// @bodyshell:end
mod icons;
pub use icons::{Icon, IconName};
mod keys;
mod layout;
pub use layout::{PageHeader, Section};
// @bodyshell:if component:list
mod list;
pub use list::ListBox;
// @bodyshell:end
// @bodyshell:if component:progress-bar
mod progress_bar;
pub use progress_bar::ProgressBar;
// @bodyshell:end
// @bodyshell:if component:radio-group
mod radio_group;
pub use radio_group::{Choice, Swatches};
// @bodyshell:end
// @bodyshell:if component:select
mod select;
pub use select::Select;
// @bodyshell:end
// @bodyshell:if component:separator
mod separator;
pub use separator::Separator;
// @bodyshell:end
// @bodyshell:if component:slider
mod slider;
pub use slider::Slider;
// @bodyshell:end
// @bodyshell:if component:spinner
mod spinner;
pub use spinner::Spinner;
// @bodyshell:end
// @bodyshell:if component:switch
mod switch;
pub use switch::Switch;
// @bodyshell:end
// @bodyshell:if component:table
mod table;
pub use table::{Column, Table, next_sort};
// @bodyshell:end
// @bodyshell:if component:tabs
mod tabs;
pub use tabs::Tabs;
// @bodyshell:end
// @bodyshell:if component:text-field
mod text_field;
pub use text_field::TextField;
// @bodyshell:end
// @bodyshell:if component:textarea
mod textarea;
pub use textarea::TextArea;
// @bodyshell:end
// @bodyshell:if component:toast
mod toast;
pub use toast::{ToastHost, ToastKind, notify, notify_with_action};
// @bodyshell:end
// @bodyshell:if component:tooltip
mod tooltip;
pub use tooltip::Tooltip;
// @bodyshell:end

/// The theme's colours and sizes, light on `:root` and dark on `:root.dark` (`src/styles/theme.css`): every style
/// sheet reads them, so the page's head puts them first.
pub const TOKENS: &str = include_str!("../styles/theme.css");

/// The base components' style sheets, in the order they apply: what they share, then each one's own.
const SHEETS: &str = concat!(
    include_str!("../styles/components.css"),
    // @bodyshell:if component:card
    include_str!("card.css"),
    // @bodyshell:end
    // @bodyshell:if component:button
    include_str!("button.css"),
    // @bodyshell:end
    // @bodyshell:if component:textarea
    include_str!("textarea.css"),
    // @bodyshell:end
    // @bodyshell:if component:select
    include_str!("select.css"),
    // @bodyshell:end
    // @bodyshell:if component:dropdown-menu
    include_str!("dropdown_menu.css"),
    // @bodyshell:end
    // @bodyshell:if component:checkbox
    include_str!("checkbox.css"),
    // @bodyshell:end
    // @bodyshell:if component:switch
    include_str!("switch.css"),
    // @bodyshell:end
    // @bodyshell:if component:radio-group
    include_str!("radio_group.css"),
    // @bodyshell:end
    // @bodyshell:if component:slider
    include_str!("slider.css"),
    // @bodyshell:end
    // @bodyshell:if component:list
    include_str!("list.css"),
    // @bodyshell:end
    // @bodyshell:if component:tabs
    include_str!("tabs.css"),
    // @bodyshell:end
    // @bodyshell:if component:dialog
    include_str!("dialog.css"),
    // @bodyshell:end
    // @bodyshell:if component:toast
    include_str!("toast.css"),
    // @bodyshell:end
    // @bodyshell:if component:table
    include_str!("table.css"),
    // @bodyshell:end
    // @bodyshell:if component:tooltip
    include_str!("tooltip.css"),
    // @bodyshell:end
    // @bodyshell:if component:progress-bar
    include_str!("progress_bar.css"),
    // @bodyshell:end
    // @bodyshell:if component:spinner
    include_str!("spinner.css"),
    // @bodyshell:end
    // @bodyshell:if component:alert
    include_str!("alert.css"),
    // @bodyshell:end
    // @bodyshell:if component:badge
    include_str!("badge.css"),
    // @bodyshell:end
    // @bodyshell:if component:empty-state
    include_str!("empty_state.css"),
    // @bodyshell:end
    // @bodyshell:if component:separator
    include_str!("separator.css"),
    // @bodyshell:end
    // @bodyshell:if component:collapsible
    include_str!("collapsible.css"),
    // @bodyshell:end
);

/// The components' style sheets, in the order they apply: the base components', then the glass's. The page's head puts
/// them after [`TOKENS`].
pub fn style() -> String {
    let sheets: &[&str] = &[
        SHEETS,
        // @bodyshell:if component:glass-stage
        glass::STYLE,
        // @bodyshell:end
    ];
    sheets.concat()
}

/// The scripts the components put in the page's head, after the style sheets: the liquid glass's engine.
pub fn scripts() -> String {
    let scripts: &[&str] = &[
        // @bodyshell:if component:glass-stage
        glass::HEAD,
        // @bodyshell:end
    ];
    scripts.concat()
}

/// A name for the elements of one component, unique in the window (`select-3`), kept while the component lives: it
/// ties a label, a hint or a list to its control.
pub fn use_id(prefix: &str) -> String {
    static NEXT: AtomicU64 = AtomicU64::new(1);
    use_hook(|| format!("{prefix}-{}", NEXT.fetch_add(1, Ordering::Relaxed)))
}
