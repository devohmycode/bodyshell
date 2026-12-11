//! The template's own widgets, drawn on the palette, one file each in `src/widgets/`: the looks of a button, a field
//! with its label, hint and error, a switch, radio buttons, tabs, a list, a table, a dropdown menu, a tooltip the
//! keyboard shows too, a spinner and a progress bar for a task whose end is unknown, toasts, alerts, badges, an empty
//! state, a card and dialogs; and egui's combo box and slider with the keys they lack. egui's own widgets (check boxes,
//! progress bars, separators, collapsing headers) wear the same colours through the egui style (`src/theme.rs`) and
//! are used as they are.
//!
//! Each one is a function that takes the `Ui`, the look and its value: the state stays with the caller, as with any
//! egui widget. Each works with the keyboard as with the mouse (Tab reaches it, Space or Enter presses it, the arrows
//! move a choice: see [`Choices`]), and tells assistive technology what it is: its role and its name, which the
//! tests find it by.
//!
//! Each component's lines below (its `mod` and its `pub use`) sit in a block of its own, so that the component can be
//! installed alone (`create-bodyshell add`). `heading.rs` (a page's titles), `tone.rs` (what a note, an alert or a
//! toast is about), `choices.rs` (a group of choices the arrows move through, type-to-find) and `motion.rs` (whether
//! the system asks for less motion) belong to the base, with this file.
// @bodyshell:if !gallery
// (the widgets this app does not use yet stay ready; the gallery module shows them all: `npx create-bodyshell add gallery`)
#![allow(dead_code, unused_imports)]
// @bodyshell:end

// @bodyshell:if component:alert
mod alert;
pub use alert::{alert, note};
// @bodyshell:end
// @bodyshell:if component:badge
mod badge;
pub use badge::{BadgeTone, badge};
// @bodyshell:end
// @bodyshell:if component:button
mod button;
pub use button::{accent_button, danger_button, icon_button, icon_text_button, quiet_button};
// @bodyshell:end
// @bodyshell:if component:card
mod card;
pub use card::{caption, card, setting, setting_wide};
// @bodyshell:end
mod choices;
pub use choices::{Arrows, Choices, type_to_find};
// @bodyshell:if component:confirm-dialog
mod confirm_dialog;
pub use confirm_dialog::confirm;
// @bodyshell:end
// @bodyshell:if component:dialog
mod dialog;
pub use dialog::{dialog, dialog_buttons};
// @bodyshell:end
// @bodyshell:if component:dropdown-menu
mod dropdown_menu;
pub use dropdown_menu::dropdown_menu;
// @bodyshell:end
// @bodyshell:if component:empty-state
mod empty_state;
pub use empty_state::empty_state;
// @bodyshell:end
// @bodyshell:if component:text-field
mod field;
pub use field::field;
// @bodyshell:end
mod heading;
pub use heading::{page_header, section};
// @bodyshell:if component:list
mod list;
pub use list::list;
// @bodyshell:end
mod motion;
pub use motion::reduced_motion;
// @bodyshell:if component:progress-bar
mod progress_bar;
pub use progress_bar::busy_bar;
// @bodyshell:end
// @bodyshell:if component:radio-group
mod radio;
pub use radio::{radio, swatch};
// @bodyshell:end
// @bodyshell:if component:select
mod select;
pub use select::select;
// @bodyshell:end
// @bodyshell:if component:slider
mod slider;
pub use slider::slider;
// @bodyshell:end
// @bodyshell:if component:spinner
mod spinner;
pub use spinner::spinner;
// @bodyshell:end
// @bodyshell:if component:switch
mod switch;
pub use switch::switch;
// @bodyshell:end
// @bodyshell:if component:table
mod table;
pub use table::{TableState, table};
// @bodyshell:end
// @bodyshell:if component:tabs
mod tabs;
pub use tabs::tabs;
// @bodyshell:end
// @bodyshell:if component:toast
mod toast;
pub use toast::Toasts;
// @bodyshell:end
mod tone;
pub use tone::{Tone, away};
// @bodyshell:if component:tooltip
mod tooltip;
pub use tooltip::tooltip;
// @bodyshell:end
