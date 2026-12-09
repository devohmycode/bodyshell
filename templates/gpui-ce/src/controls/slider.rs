//! The slider: a value within a range, by steps, a thin track filled up to a round thumb. The mouse, the arrows,
//! Page Up and Page Down, Home and End move it.

use std::rc::Rc;

use gpui_kit::*;

use super::common::knob_lift;
use super::focus_of;
use crate::theme::{self, Palette};

const SLIDER_W: f32 = 220.;
const THUMB: f32 = 16.;

/// The position (0..=`max`) under the pointer: `left` and `width` are the slider's box, the thumb's centre travels from
/// half a thumb inside the left edge to half a thumb inside the right one. Pure.
fn slider_position_at(x: f32, left: f32, width: f32, max: u8) -> u8 {
    let run = (width - THUMB).max(1.0);
    (((x - left - THUMB / 2.0) / run).clamp(0.0, 1.0) * f32::from(max)).round() as u8
}

/// What a key does to a slider's value: the arrows move it by one step (by `big` with Shift), Page Up and Page Down by
/// `big`, Home and End go to the ends.
fn slider_key(value: u8, key: &str, shift: bool, max: u8, big: u8) -> Option<u8> {
    let (big, step) = (big.max(1), if shift { big.max(1) } else { 1 });
    match key {
        "left" | "down" => Some(value.saturating_sub(step)),
        "right" | "up" => Some(value.saturating_add(step).min(max)),
        "pagedown" => Some(value.saturating_sub(big)),
        "pageup" => Some(value.saturating_add(big).min(max)),
        "home" => Some(0),
        "end" => Some(max),
        _ => None,
    }
}

struct SliderDrag(&'static str);

struct SliderGhost;
impl Render for SliderGhost {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div()
    }
}

/// A slider over the positions 0..=`max` (each one a step): a thin track filled up to a round thumb. A click puts the
/// thumb there, a drag moves it; while it has the focus the arrows move it by a step, Page Up and Page Down by a tenth,
/// Home and End to the ends. `apply` is called with every new position; show the value beside it.
pub fn slider(id: &'static str, p: &Palette, value: u8, max: u8, apply: impl Fn(u8, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let max = max.max(1);
    let value = value.min(max);
    let frac = f32::from(value) / f32::from(max);
    let focus = focus_of(id, cx);
    let apply = Rc::new(apply);
    let bounds = Rc::new(std::cell::Cell::new(Bounds::<Pixels>::default()));
    let (apply_down, apply_drag, apply_key) = (apply.clone(), apply.clone(), apply);
    let (b_down, b_drag, b_probe) = (bounds.clone(), bounds.clone(), bounds);
    let f_down = focus.clone();
    let accent = p.accent;
    div()
        .id(id)
        .role(Role::Slider)
        .aria_numeric_value(f64::from(value))
        .aria_min_numeric_value(0.)
        .aria_max_numeric_value(f64::from(max))
        .aria_numeric_value_step(1.)
        .relative()
        .w(px(SLIDER_W))
        .h(px(24.))
        .flex_shrink_0()
        .cursor_pointer()
        .rounded(px(12.))
        .border_1()
        .border_color(transparent_black())
        .track_focus(&focus)
        .focus(move |s| s.border_color(accent))
        // (the probe records where the slider is; the mouse events do not carry the element's box)
        .child(canvas(move |b, _, _| b_probe.set(b), |_, _, _, _| {}).absolute().top_0().left_0().size_full())
        .child(
            // the track, filled up to the thumb
            div()
                .absolute()
                .left(px(THUMB / 2.0))
                .right(px(THUMB / 2.0))
                .top(px(10.))
                .h(px(4.))
                .rounded_full()
                .bg(p.switch_track)
                .child(div().h_full().rounded_full().bg(p.accent).w(relative(frac))),
        )
        .child(
            // the thumb's lane is the slider's inner width less one thumb, and the thumb sits at a share of it
            div().absolute().top(px(4.)).left_0().right(px(THUMB)).h(px(THUMB)).child(
                div()
                    .absolute()
                    .top_0()
                    .left(relative(frac))
                    .size(px(THUMB))
                    .rounded_full()
                    // (a white knob, the switch's: a hairline holds its edge on a pale window)
                    .bg(white())
                    .border_1()
                    .border_color(theme::hex8(0x0000001F))
                    .shadow(knob_lift()),
            ),
        )
        .on_mouse_down(MouseButton::Left, move |e, window, cx| {
            window.focus(&f_down, cx);
            let b = b_down.get();
            apply_down(slider_position_at(f32::from(e.position.x), f32::from(b.left()), f32::from(b.size.width), max), cx);
            cx.stop_propagation();
        })
        .on_drag(SliderDrag(id), |_, _, _, cx| cx.new(|_| SliderGhost))
        .on_drag_move(move |e: &DragMoveEvent<SliderDrag>, _, cx| {
            if e.drag(cx).0 == id {
                // the same box as a click uses, so a click and a drag agree on the value under the pointer
                let b = b_drag.get();
                apply_drag(slider_position_at(f32::from(e.event.position.x), f32::from(b.left()), f32::from(b.size.width), max), cx);
            }
        })
        .capture_key_down(move |ev: &KeyDownEvent, _, cx| {
            if let Some(v) = slider_key(value, ev.keystroke.key.as_str(), ev.keystroke.modifiers.shift, max, (max / 10).max(1)) {
                apply_key(v, cx);
                cx.stop_propagation();
            }
        })
        .into_any_element()
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{slider_key, slider_position_at};

    #[test]
    fn a_click_and_the_ends_of_a_slider_agree() {
        // the thumb's centre runs from 8 px to width - 8 px
        assert_eq!(slider_position_at(0., 0., 220., 100), 0);
        assert_eq!(slider_position_at(8., 0., 220., 100), 0);
        assert_eq!(slider_position_at(110., 0., 220., 100), 50);
        assert_eq!(slider_position_at(212., 0., 220., 100), 100);
        assert_eq!(slider_position_at(500., 0., 220., 100), 100);
        assert_eq!(slider_position_at(110., 0., 220., 3), 2, "four positions: the middle rounds up");
    }

    #[test]
    fn the_keys_move_a_slider_within_its_ends() {
        assert_eq!(slider_key(5, "right", false, 10, 3), Some(6));
        assert_eq!(slider_key(9, "right", true, 10, 3), Some(10));
        assert_eq!(slider_key(1, "left", true, 10, 3), Some(0));
        assert_eq!(slider_key(4, "home", false, 10, 3), Some(0));
        assert_eq!(slider_key(4, "end", false, 10, 3), Some(10));
        assert_eq!(slider_key(4, "pageup", false, 10, 3), Some(7));
        assert_eq!(slider_key(2, "pagedown", false, 10, 3), Some(0));
        assert_eq!(slider_key(4, "a", false, 10, 3), None);
    }
}
