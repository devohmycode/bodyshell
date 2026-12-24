//! What several controls share: the ring a control's border shows while the keyboard's focus is on it, the edge of a
//! field, the shadow that lifts a white knob off its track, the toggled state assistive technology reads, and what a
//! menu's row or a toast's action does.

use std::rc::Rc;

use gpui_kit::*;

use crate::theme::{self, Palette};

/// The colour a control's border takes while the keyboard's focus is on it (Tab reaches it; a click does not show it):
/// the accent at 60 %.
pub fn focus_ring(p: &Palette) -> Hsla {
    p.selection_border
}

/// The `face` of a field with its edge: the danger colour on an error (`invalid`), else the accent while what is typed
/// in it, `state`, has the focus, however it came there.
pub fn with_field_edge<S: Focusable>(p: &Palette, face: Div, state: &Entity<S>, invalid: bool) -> AnyElement {
    let state = state.clone();
    FieldEdge { face, focus: Box::new(move |cx| state.read(cx).focus_handle(cx)), invalid, p: *p }.into_any_element()
}

/// See [`with_field_edge`]: where the focus is, is known once the field is drawn.
#[derive(IntoElement)]
struct FieldEdge {
    face: Div,
    focus: Box<dyn Fn(&App) -> FocusHandle>,
    invalid: bool,
    p: Palette,
}

impl RenderOnce for FieldEdge {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let focused = (self.focus)(cx).is_focused(window);
        self.face.border_1().border_color(match (self.invalid, focused) {
            (true, _) => self.p.danger,
            (false, true) => focus_ring(&self.p),
            (false, false) => self.p.field_edge,
        })
    }
}

/// The shadow that lifts a switch's or a slider's white knob off its track.
pub(super) fn knob_lift() -> Vec<BoxShadow> {
    vec![BoxShadow { color: theme::hex8(0x00000059).into(), offset: point(px(0.), px(1.)), blur_radius: px(2.), spread_radius: px(0.), inset: false }]
}

pub(super) fn toggled(on: bool) -> Toggled {
    if on { Toggled::True } else { Toggled::False }
}

/// What a row of a menu, or the action of a toast, does.
pub type MenuRun = Rc<dyn Fn(&mut Window, &mut App)>;
