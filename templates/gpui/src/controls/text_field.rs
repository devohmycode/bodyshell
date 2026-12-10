//! The text field: one line of text under its label, with a hint or an error under it.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::input::{Input, InputState};
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::theme::{self, Palette};

/// What a field says under it: a hint, or an error in its place.
#[derive(Clone, Default)]
pub enum Note {
    #[default]
    None,
    Hint(SharedString),
    Error(SharedString),
}

/// A single-line text field around an [`InputState`] (kept by the caller, so the text survives a redraw).
pub fn text_field(p: &Palette, state: &Entity<InputState>) -> AnyElement {
    field_box(p, false, false).h(px(32.)).px_1().child(Input::new(state).appearance(false).cleanable(true)).into_any_element()
}

/// A single-line text field under its label, with a hint or an error under it. A press on the label puts the focus in
/// the field; a disabled field shows its text but takes none.
pub fn labelled_text_field(id: &'static str, p: &Palette, label: impl Into<SharedString>, state: &Entity<InputState>, note: Note, disabled: bool) -> AnyElement {
    let label: SharedString = label.into();
    let invalid = matches!(note, Note::Error(_));
    let input = Input::new(state).appearance(false).cleanable(!disabled).disabled(disabled).aria_label(label.clone());
    let control = field_box(p, invalid, disabled).h(px(32.)).px_1().child(input).into_any_element();
    let state = state.clone();
    field_frame(id, p, label, note, control, move |window, cx| state.update(cx, |s, cx| s.focus(window, cx)))
}

/// The frame of a field's input: the danger colour when its text is wrong, no fill when it is disabled.
pub(super) fn field_box(p: &Palette, invalid: bool, disabled: bool) -> Div {
    h_flex()
        .w_full()
        .items_center()
        .rounded(theme::RADIUS_SM)
        .border_1()
        .border_color(if invalid { p.danger } else { p.border })
        .when(!disabled, |d| d.bg(p.tile_bg))
        .when(disabled, |d| d.text_color(p.text_tertiary))
}

/// A field's label over its input and its note under it.
pub(super) fn field_frame(id: &'static str, p: &Palette, label: SharedString, note: Note, control: AnyElement, focus: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let note = match note {
        Note::None => None,
        Note::Hint(text) => Some(div().text_xs().text_color(p.text_secondary).child(text).into_any_element()),
        Note::Error(text) => Some(h_flex().gap_1().items_center().text_xs().text_color(p.danger).child(Icon::new(L::CircleAlert).size(px(12.))).child(text).into_any_element()),
    };
    v_flex()
        .w_full()
        .gap_1()
        .child(div().id(id).text_sm().cursor_pointer().child(label).on_click(move |_, window, cx| focus(window, cx)))
        .child(control)
        .children(note)
        .into_any_element()
}
