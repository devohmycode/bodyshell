//! The base components, drawn on the palette with Ratatui's widgets. Each keeps its own state (a selected row, a
//! value), takes the keys that concern it through `handle` (it returns whether it used the key), and draws itself
//! through `render` or `line` with the theme and whether it has the focus. The texts they show come from the caller,
//! already translated.
//!
//! The nine of every terminal template of create-bodyshell: `list`, `table`, `text_field`, `checkbox`, `tabs`,
//! `dialog`, `progress`, `spinner` and `toast`; the Appearance page adds `button`, `radio` and `select`.
//!
//! Each component's `mod` line below sits in a block of its own, so that the component can be installed alone
//! (`create-bodyshell add`); the keys they share and the tests' helpers, below them, belong to the base, with this
//! file.
// @bodyshell:if !gallery
// (the components this app does not use yet stay ready: the gallery's Components page shows them all)
#![allow(dead_code)]
// @bodyshell:end

// The components, one file each.
// @bodyshell:if component:button
pub mod button;
// @bodyshell:end
// @bodyshell:if component:checkbox
pub mod checkbox;
// @bodyshell:end
// @bodyshell:if component:dialog
pub mod dialog;
// @bodyshell:end
// @bodyshell:if component:list
pub mod list;
// @bodyshell:end
// @bodyshell:if component:progress-bar
pub mod progress;
// @bodyshell:end
// @bodyshell:if component:radio-group
pub mod radio;
// @bodyshell:end
// @bodyshell:if component:select
pub mod select;
// @bodyshell:end
// @bodyshell:if component:spinner
pub mod spinner;
// @bodyshell:end
// @bodyshell:if component:table
pub mod table;
// @bodyshell:end
// @bodyshell:if component:tabs
pub mod tabs;
// @bodyshell:end
// @bodyshell:if component:text-field
pub mod text_field;
// @bodyshell:end
// @bodyshell:if component:toast
pub mod toast;
// @bodyshell:end

use ratatui::crossterm::event::{KeyCode, KeyEvent};

/// Whether a key moves up: ↑ or k.
pub fn is_up(key: &KeyEvent) -> bool {
    matches!(key.code, KeyCode::Up | KeyCode::Char('k'))
}

/// Whether a key moves down: ↓ or j.
pub fn is_down(key: &KeyEvent) -> bool {
    matches!(key.code, KeyCode::Down | KeyCode::Char('j'))
}

/// Whether a key presses a button or ticks a box: Enter or Space.
pub fn is_press(key: &KeyEvent) -> bool {
    matches!(key.code, KeyCode::Enter | KeyCode::Char(' '))
}

/// The keys of a list or a table: ↑ ↓ (k j), Home, End. Returns the new selected row, if the key moves it.
pub fn move_in(key: &KeyEvent, selected: usize, len: usize) -> Option<usize> {
    let last = len.saturating_sub(1);
    match key.code {
        _ if is_up(key) => Some(selected.saturating_sub(1)),
        _ if is_down(key) => Some((selected + 1).min(last)),
        KeyCode::Home => Some(0),
        KeyCode::End => Some(last),
        _ => None,
    }
}

#[cfg(test)]
pub mod testing {
    use ratatui::buffer::Buffer;
    use ratatui::crossterm::event::{KeyCode, KeyEvent, KeyModifiers};
    use ratatui::layout::Rect;

    use crate::theme::{ColorDepth, Theme};

    /// The dark theme in truecolor, with Unicode symbols.
    pub fn theme() -> Theme {
        Theme::new(true, ColorDepth::TrueColor, false)
    }

    pub fn key(code: KeyCode) -> KeyEvent {
        KeyEvent::new(code, KeyModifiers::NONE)
    }

    /// Each row of a buffer, as text.
    pub fn rows(buf: &Buffer) -> Vec<String> {
        let a = buf.area;
        (a.y..a.bottom()).map(|y| (a.x..a.right()).map(|x| buf[(x, y)].symbol()).collect()).collect()
    }

    /// What `draw` leaves in an empty buffer of `w` × `h`, row by row.
    pub fn render(w: u16, h: u16, draw: impl FnOnce(Rect, &mut Buffer)) -> Vec<String> {
        let mut buf = Buffer::empty(Rect::new(0, 0, w, h));
        draw(buf.area, &mut buf);
        rows(&buf)
    }
}
