//! The progress bar: how far a task has gone, or a stretch that runs along it while the total is unknown.

use std::time::Duration;

use gpui_kit::*;

use super::{WAITING_FPS, animate};
use crate::theme::Palette;

/// A progress bar named `name` for assistive technology: filled to `value` (0 to 1), or, with None, a stretch that
/// runs along it while the total is unknown (where the system asks for less motion, the bar breathes in place).
pub fn progress_bar(id: impl Into<ElementId>, p: &Palette, value: Option<f32>, name: impl Into<SharedString>) -> AnyElement {
    let track = div().id(id).role(Role::ProgressIndicator).aria_label(name).relative().w_full().h(px(4.)).rounded_full().overflow_hidden().bg(p.border);
    let accent = p.accent;
    match value {
        Some(v) => {
            let v = v.clamp(0., 1.);
            track
                .aria_numeric_value(f64::from(v * 100.))
                .aria_min_numeric_value(0.)
                .aria_max_numeric_value(100.)
                .child(div().h_full().rounded_full().bg(accent).w(relative(v)))
        }
        None if animate() => track.child(
            div()
                .absolute()
                .top_0()
                .h_full()
                .w(relative(0.3))
                .rounded_full()
                .bg(accent)
                .with_animation("run", Animation::new(Duration::from_millis(1400)).repeat().with_max_fps(WAITING_FPS).with_easing(ease_in_out), |d, t| d.left(relative(-0.3 + 1.3 * t))),
        ),
        None => track.child(
            div()
                .size_full()
                .rounded_full()
                .bg(accent)
                .with_animation("breathe", Animation::new(Duration::from_millis(1800)).repeat().with_max_fps(WAITING_FPS).with_easing(pulsating_between(0.25, 0.7)), |d, t| d.opacity(t)),
        ),
    }
    .into_any_element()
}
