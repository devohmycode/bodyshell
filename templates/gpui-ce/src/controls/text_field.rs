//! The text field: one line of text round a GPUI Kit `InputState`, on the field's own look, and the form field that
//! puts a label over a control and a hint or an error under it.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::input::{Input, InputState};
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::theme::{self, Palette};

/// A single-line text field around an [`InputState`] (kept by the caller, so the text survives a redraw).
pub fn text_field(p: &Palette, state: &Entity<InputState>) -> AnyElement {
    h_flex()
        .w_full()
        .h(px(32.))
        .px_1()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .border_1()
        .border_color(p.field_edge)
        .child(Input::new(state).appearance(false).cleanable(true).context_menu(crate::field_menu!(state)))
        .into_any_element()
}

/// What a form field says under itself: a hint, or an error (in the danger colour, with its icon).
#[derive(Clone)]
pub enum Note {
    Hint(SharedString),
    Error(SharedString),
}

/// A form field: its label over the control (a press on the label puts the focus in the control, whose focus is
/// `focus`), then a hint or an error under it, if `note` has one.
pub fn field(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, focus: FocusHandle, control: AnyElement, note: Option<Note>) -> AnyElement {
    let note = note.map(|note| match note {
        Note::Hint(text) => div().text_xs().text_color(p.text_secondary).child(text).into_any_element(),
        Note::Error(text) => h_flex().gap_1().text_xs().text_color(p.danger).child(Icon::new(L::CircleAlert).size(px(12.)).flex_shrink_0()).child(text).into_any_element(),
    });
    v_flex()
        .w_full()
        .gap_1()
        .child(
            div()
                .id(id)
                .role(Role::Label)
                .text_sm()
                .font_weight(FontWeight::MEDIUM)
                .cursor_pointer()
                .child(label.into())
                .on_click(move |_, window, cx| window.focus(&focus, cx)),
        )
        .child(control)
        .children(note)
        .into_any_element()
}

/// A single-line text field around `state`, named `name` for assistive technology: its placeholder is the state's;
/// `invalid` draws its edge in the danger colour, `disabled` greys it and refuses the focus. Put it in [`field`] for
/// its label, hint and error.
pub fn text_input(p: &Palette, state: &Entity<InputState>, name: impl Into<SharedString>, invalid: bool, disabled: bool) -> AnyElement {
    h_flex()
        .w_full()
        .h(px(32.))
        .px_1()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .border_1()
        .border_color(if invalid { p.danger } else { p.field_edge })
        .when(disabled, |d| d.opacity(0.5))
        .child(Input::new(state).appearance(false).cleanable(!disabled).disabled(disabled).aria_label(name).context_menu(crate::field_menu!(state)))
        .into_any_element()
}
