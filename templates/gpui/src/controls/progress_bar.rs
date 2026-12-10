//! The progress bar: how far a task has gone, or a stretch that runs along the track when the total is unknown.

use std::time::Duration;

use gpui_kit::*;

use crate::theme::Palette;

/// A progress bar filled to `frac` (0 to 1).
pub fn progress(p: &Palette, frac: f32) -> AnyElement {
    div().w_full().h(px(4.)).rounded_full().bg(p.pressed).child(div().h_full().rounded_full().bg(p.accent).w(relative(frac.clamp(0., 1.)))).into_any_element()
}

/// A progress bar for a task whose total is not known: a short stretch runs along the track. It stands still, in the
/// middle, where the animations are off (`moving`).
pub fn progress_indeterminate(id: impl Into<ElementId>, p: &Palette, label: impl Into<SharedString>, moving: bool) -> AnyElement {
    let bar = div().absolute().top_0().h_full().w(relative(0.3)).rounded_full().bg(p.accent);
    let bar = if moving {
        bar.with_animation("run", Animation::new(Duration::from_millis(1400)).repeat().with_easing(ease_in_out), |bar, t| bar.left(relative(t * 1.3 - 0.3)))
            .into_any_element()
    } else {
        bar.left(relative(0.35)).into_any_element()
    };
    div().id(id).role(Role::ProgressIndicator).aria_label(label).relative().w_full().h(px(4.)).overflow_hidden().rounded_full().bg(p.pressed).child(bar).into_any_element()
}
