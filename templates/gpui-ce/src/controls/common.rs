//! What several controls share: the ring a control's border shows while the keyboard's focus is on it, the edge of a
//! field, the shadow that lifts a white knob off its track, the toggled state assistive technology reads, what a menu's
//! row or a toast's action does, and a message as it is copied and as it is drawn.

use std::rc::Rc;

use gpui_kit::*;

use super::focus::Reached;
use crate::theme::{self, Palette};

/// The colour a control's border takes while the keyboard's focus is on it (Tab reaches it; a click does not show it).
pub fn focus_ring(p: &Palette) -> Hsla {
    p.focus_ring()
}

/// The `face` of a field with its edge: the danger colour on an error (`invalid`), else the accent while what is typed
/// in it, `state`, has the focus, however it came there.
pub fn with_field_edge<S: Focusable>(p: &Palette, face: Div, state: &Entity<S>, invalid: bool) -> AnyElement {
    let state = state.clone();
    FieldEdge { face, id: ElementId::View(state.entity_id()), focus: Rc::new(move |cx| state.read(cx).focus_handle(cx)), invalid, p: *p }.into_any_element()
}

/// See [`with_field_edge`]: where the focus is, is known once the field is drawn.
#[derive(IntoElement)]
struct FieldEdge {
    face: Div,
    id: ElementId,
    focus: Rc<dyn Fn(&App) -> FocusHandle>,
    invalid: bool,
    p: Palette,
}

impl RenderOnce for FieldEdge {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let (focus, focused) = (self.focus.clone(), (self.focus)(cx).is_focused(window));
        self.face.border_1().border_color(match (self.invalid, focused) {
            (true, _) => self.p.danger,
            (false, true) => focus_ring(&self.p),
            (false, false) => self.p.field_edge,
        }).reached(self.id, move |cx| focus(cx))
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

/// A message as it is copied: its title, and its text on the next line. Pure.
pub(super) fn whole(title: &str, text: Option<&str>) -> String {
    match text.filter(|text| !text.is_empty()) {
        Some(text) => format!("{title}\n{text}"),
        None => title.to_string(),
    }
}

/// `text` with invisible places to break its lines, for a card of a fixed width: a line only breaks where the text
/// allows it, and a long path would run out of the card. It may break after each separator, and inside a run too long
/// for a line. For what is drawn only: give assistive technology and the clipboard the text itself. Pure.
pub(super) fn breakable(text: &str) -> SharedString {
    const BREAK: char = '\u{200B}';
    /// The longest run left whole, and how often a longer one may break.
    const WHOLE: usize = 24;
    const STEP: usize = 8;
    // (an accent or a joiner stays with the letter before it)
    let joins = |c: char| matches!(c, '\u{0300}'..='\u{036F}' | '\u{200D}' | '\u{FE00}'..='\u{FE0F}' | '\u{1F3FB}'..='\u{1F3FF}');
    let mut out = String::with_capacity(text.len() + text.len() / 4);
    for run in text.split_inclusive(|c: char| c.is_whitespace() || matches!(c, '\\' | '/')) {
        let long = run.chars().count() > WHOLE;
        let (mut since, mut before) = (0, ' ');
        for c in run.chars() {
            if long && since >= STEP && !joins(c) && before != '\u{200D}' {
                out.push(BREAK);
                since = 0;
            }
            out.push(c);
            since += 1;
            before = c;
        }
        if run.ends_with(['\\', '/']) {
            out.push(BREAK);
        }
    }
    out.into()
}

#[cfg(test)]
mod tests {
    use super::breakable;

    /// The pieces a line can be made of.
    fn pieces(text: &str) -> Vec<String> {
        breakable(text).split('\u{200B}').map(str::to_string).collect()
    }

    #[test]
    fn a_path_breaks_after_its_separators() {
        assert_eq!(pieces(r"C:\Users\me/notes.txt"), [r"C:\", r"Users\", "me/", "notes.txt"]);
        assert_eq!(breakable("Nothing to break here."), "Nothing to break here.");
    }

    #[test]
    fn a_run_too_long_for_a_line_breaks_inside_and_keeps_its_text() {
        let name = "x".repeat(200);
        assert!(pieces(&name).iter().all(|piece| piece.len() <= 8));
        assert_eq!(pieces(&name).concat(), name);
        // a letter and its accent are never apart
        let accents = "e\u{0301}".repeat(40);
        assert!(pieces(&accents).iter().all(|piece| !piece.starts_with('\u{0301}')));
        assert_eq!(pieces(&accents).concat(), accents);
    }
}
