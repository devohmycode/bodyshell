//! A line of text that may be cut: it ends with "…" where the room runs out, and its whole text is then in a tooltip,
//! for the pointer and for the keyboard.

use gpui_kit::*;

use super::common::focus_ring;
use super::{explained, tip};
use crate::theme::{self, Palette};

/// The room between the text and the ring of the keyboard, at each end.
const ENDS: f32 = 3.;

/// `text` on one line, cut where the room runs out, in the size and the colour of what holds it. While it is cut, its
/// whole text shows on hover, and the Tab key reaches it, which shows it too. A text that fits is plain text.
///
/// The room is that of its place: in a row, put it in a `div().flex_1().min_w_0()`.
pub fn clipped(id: impl Into<ElementId>, p: &Palette, text: impl Into<SharedString>) -> AnyElement {
    ClippedText { id: id.into(), text: text.into(), alone: true, p: *p }.into_any_element()
}

/// The same in a control that the Tab key reaches already (the row of a list, a button): only the pointer shows the whole
/// text here. Give it to the control as its name too, for assistive technology.
pub fn clipped_inside(id: impl Into<ElementId>, p: &Palette, text: impl Into<SharedString>) -> AnyElement {
    ClippedText { id: id.into(), text: text.into(), alone: false, p: *p }.into_any_element()
}

/// See [`clipped`].
#[derive(IntoElement)]
struct ClippedText {
    id: ElementId,
    text: SharedString,
    /// Whether the text is a stop of the Tab key of its own while it is cut.
    alone: bool,
    p: Palette,
}

impl RenderOnce for ClippedText {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let line = one_line(&self.text);
        // (known once the line has its room: the draw that finds it changed asks for another)
        let state = window.use_keyed_state((self.id.clone(), "cut"), cx, |_, _| false);
        let cut = *state.read(cx);
        let words = line.clone();
        let probe = canvas(
            move |room, window, cx| {
                let now = is_cut(&words, room.size.width, window);
                if now != cut {
                    window.defer(cx, move |window, cx| {
                        state.update(cx, |cut, _| *cut = now);
                        window.refresh();
                    });
                }
            },
            |_, _, _, _| {},
        );
        let face = div()
            .id(self.id)
            .relative()
            .min_w_0()
            // (the ring of the keyboard goes round the text, which stays where it is)
            .my(px(-1.))
            .mx(px(-1. - ENDS))
            .px(px(ENDS))
            .border_1()
            .border_color(transparent_black())
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .child(div().truncate().child(line))
            .child(probe.absolute().top_0().bottom_0().left(px(ENDS)).right(px(ENDS)));
        match (cut, self.alone) {
            (false, _) => face.into_any_element(),
            (true, false) => face.tooltip(tip(self.text)).into_any_element(),
            (true, true) => {
                let ring = focus_ring(&self.p);
                let face = face.role(Role::Label).aria_label(self.text.clone()).focus_visible(move |s| s.border_color(ring));
                div().min_w_0().child(explained(face, &self.p, self.text)).into_any_element()
            }
        }
    }
}

/// `text` without its line breaks. Pure.
fn one_line(text: &SharedString) -> SharedString {
    if text.contains(['\r', '\n']) { text.split(['\r', '\n']).filter(|line| !line.is_empty()).collect::<Vec<_>>().join(" ").into() } else { text.clone() }
}

/// Whether `line` is wider than `room`, in the style of the element being laid out.
fn is_cut(line: &SharedString, room: Pixels, window: &Window) -> bool {
    let style = window.text_style();
    let size = style.font_size.to_pixels(window.rem_size());
    let wide = window.text_system().layout_line(line, size, &[style.to_run(line.len())]).width;
    // (half a pixel of rounding does not cut anything)
    wide > room + px(0.5)
}

#[cfg(test)]
mod tests {
    use super::one_line;

    #[test]
    fn a_text_of_several_lines_is_drawn_on_one() {
        assert_eq!(one_line(&"Notes of the\r\nlast meeting\n".into()), "Notes of the last meeting");
        assert_eq!(one_line(&"One line".into()), "One line");
    }
}
