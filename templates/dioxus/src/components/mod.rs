//! The base components, written in `rsx!`: the 24 of a windowed app (button, text field, text area, checkbox, switch,
//! choice, select, slider, tabs, list, table, dialog, drop-down menu, tooltip, progress bar, spinner, notifications,
//! alert, badge, empty state, card, separator, collapsible), the layout pieces of a page, and the icons. Each one is a
//! native element (`button`, `input`) or carries its ARIA role and its keys, so the keyboard reaches it as the mouse
//! does. State stays with the caller: a component gets its value and calls back with the new one. Their look is in
//! `src/styles/components.css`.
// @bodyshell:if !gallery
// (the components this app does not use yet stay ready; the gallery module shows them all: `npx create-bodyshell add gallery`)
#![allow(dead_code, unused_imports)]
// @bodyshell:end

use std::sync::atomic::{AtomicU64, Ordering};

use dioxus::prelude::*;

mod alert;
mod badge;
mod button;
mod choice;
mod collapsible;
mod dialog;
mod empty_state;
mod field;
// @bodyshell:if glass
pub mod glass;
// @bodyshell:end
mod icons;
mod keys;
mod layout;
mod list;
mod menu;
mod progress;
mod select;
mod separator;
mod slider;
mod spinner;
mod table;
mod tabs;
mod textarea;
mod toast;
mod toggle;
mod tooltip;

pub use alert::{Alert, AlertKind};
pub use badge::{Badge, BadgeKind};
pub use button::{Button, ButtonKind, IconButton};
pub use choice::{Choice, Swatches};
pub use collapsible::Collapsible;
pub use dialog::Dialog;
pub use empty_state::EmptyState;
pub use field::TextField;
// @bodyshell:if glass
pub use glass::{
    GlassAccordion, GlassAccordionItem, GlassAccordionTile, GlassAccordionTiles, GlassActionButton, GlassBadge, GlassButton, GlassButtonGroup,
    GlassButtonGroupBody, GlassButtonGroupItem, GlassCard, GlassCheckbox, GlassConfig, GlassDialog, GlassDone, GlassDropdownMenu, GlassInput,
    GlassMaterial, GlassMenu, GlassMenuItem, GlassPopover, GlassSearch, GlassSearchItem, GlassSearchLayer, GlassSelect, GlassSelectOption,
    GlassSlideToConfirm, GlassSlider, GlassStage, GlassSwap, GlassSweep, GlassSweepFrom, GlassSwitch, GlassTabs, GlassTabsOption,
    GlassToast, GlassToaster, LensPreset, LensSettings, SwapTempo, use_glass_sweep, use_glass_toasts,
};
// @bodyshell:end
pub use icons::{Icon, IconName};
pub use layout::{PageHeader, Panel, Section, SettingCard};
pub use list::ListBox;
pub use menu::{DropdownMenu, MenuItem};
pub use progress::ProgressBar;
pub use select::Select;
pub use separator::Separator;
pub use slider::Slider;
pub use spinner::Spinner;
pub use table::{Column, Table, next_sort};
pub use tabs::Tabs;
pub use textarea::TextArea;
pub use toast::{ToastHost, ToastKind, notify, notify_with_action};
pub use toggle::{Checkbox, Switch};
pub use tooltip::Tooltip;

/// A name for the elements of one component, unique in the window (`select-3`), kept while the component lives: it
/// ties a label, a hint or a list to its control.
pub fn use_id(prefix: &str) -> String {
    static NEXT: AtomicU64 = AtomicU64::new(1);
    use_hook(|| format!("{prefix}-{}", NEXT.fetch_add(1, Ordering::Relaxed)))
}
