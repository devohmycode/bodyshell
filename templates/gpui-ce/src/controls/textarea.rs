//! The text area: several lines of text, GPUI Kit's `Textarea` on the field's own look. It grows with its text from the
//! rows the caller's state asks for up to its limit, then scrolls:
//! `cx.new(|cx| TextareaState::new(window, cx).auto_grow(2, 6))`. Put it in [`super::field`] for its label, hint and
//! error.

use gpui_kit::component::input::{Textarea, TextareaState};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::theme::{self, Palette};

/// The text area around `state` (kept by the caller, so the text survives a redraw). `name` is what assistive
/// technology reads; `invalid` draws its edge in the danger colour; `disabled` greys it and refuses the focus.
pub fn textarea(p: &Palette, state: &Entity<TextareaState>, name: impl Into<SharedString>, invalid: bool, disabled: bool) -> AnyElement {
    div()
        .w_full()
        .px_1()
        .py_1()
        .rounded(theme::radius_sm())
        .rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .border_1()
        .border_color(if invalid { p.danger } else { p.field_edge })
        .when(disabled, |d| d.opacity(0.5))
        .text_sm()
        .child(Textarea::new(state).appearance(false).disabled(disabled).aria_label(name).context_menu(crate::field_menu!(state)))
        .into_any_element()
}
