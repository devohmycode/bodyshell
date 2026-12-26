//! The password field: a text field that hides what is typed in it, with a button that shows it, then hides it again.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::h_flex;
use gpui_kit::component::input::{Input, InputContentType, InputState};
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::button::bar_face;
use super::common::with_field_edge;
use super::focus::tab_stop;
use crate::i18n::tr;
use crate::theme::{self, Palette};

/// A field for a password round `state`, an [`InputState`] made with `masked(true)` and kept by the caller, named `name`
/// for assistive technology, which is never given what is typed. `invalid` draws its edge in the danger colour,
/// `disabled` greys it and takes nothing. What is hidden cannot be cut nor copied. Put it in [`field`](super::field) for
/// its label, hint and error.
pub fn password_field(p: &Palette, state: &Entity<InputState>, name: impl Into<SharedString>, invalid: bool, disabled: bool) -> AnyElement {
    let input = Input::new(state)
        .appearance(false)
        .disabled(disabled)
        .content_type(InputContentType::Password)
        .aria_label(name)
        .context_menu(crate::field_menu!(state));
    let face = h_flex()
        .w_full()
        .h(px(32.))
        .px_1()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.field_bg)
        .when(disabled, |d| d.opacity(0.5))
        .child(div().flex_1().min_w_0().child(input))
        .children((!disabled).then(|| Reveal { state: state.clone(), p: *p }));
    with_field_edge(p, face, state, invalid)
}

/// The button that shows what is typed in the field of `state`, or hides it.
#[derive(IntoElement)]
struct Reveal {
    state: Entity<InputState>,
    p: Palette,
}

impl RenderOnce for Reveal {
    fn render(self, _: &mut Window, cx: &mut App) -> impl IntoElement {
        let (state, told) = (self.state.clone(), self.state);
        let hidden = is_hidden(&state, cx);
        let face = bar_face(("reveal", state.entity_id()), &self.p, if hidden { L::Eye } else { L::EyeOff }, reveal_name(hidden).into())
            // (read as it is drawn: after a quick press, the tooltip comes with the state already changed)
            .tooltip(move |window, cx| {
                let state = told.clone();
                Tooltip::element(move |_, cx| reveal_name(is_hidden(&state, cx))).build(window, cx)
            })
            .on_click(move |_, window, cx| {
                state.update(cx, |state, cx| state.set_masked(!hidden, window, cx));
                // (after a press of the pointer, the person goes on typing)
                if !window.last_input_was_keyboard() {
                    let field = state.read(cx).focus_handle(cx);
                    window.focus(&field, cx);
                }
            });
        tab_stop(face)
    }
}

/// Whether what is typed in the field of `state` is hidden.
fn is_hidden(state: &Entity<InputState>, cx: &App) -> bool {
    state.read(cx).presentation().is_masked()
}

/// What the button does.
fn reveal_name(hidden: bool) -> &'static str {
    if hidden { tr("Show the password") } else { tr("Hide the password") }
}
