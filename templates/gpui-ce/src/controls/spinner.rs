//! The spinner: something is going on, for how long nobody knows. It turns while the system wants animations and only
//! breathes where it asks for less motion (the Animations setting, read by `controls::begin_frame`). Its label names
//! it to assistive technology; the caller stops drawing it when the task ends.

use std::time::Duration;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::*;

use crate::theme::Palette;

/// The working ring: a loader in the text's secondary ink, `size` px wide. `id` keeps its turn going across draws;
/// `label` is what assistive technology reads ("Loading", "Working").
pub fn spinner(id: impl Into<ElementId>, p: &Palette, size: f32, label: impl Into<SharedString>) -> AnyElement {
    spinner_at(super::WAITING_FPS, id, p, size, label)
}

/// A [`spinner`] that turns in steps, ten a second, for a mark that may stay for minutes: each step draws the whole
/// window again.
pub fn slow_spinner(id: impl Into<ElementId>, p: &Palette, size: f32, label: impl Into<SharedString>) -> AnyElement {
    spinner_at(10., id, p, size, label)
}

fn spinner_at(fps: f32, id: impl Into<ElementId>, p: &Palette, size: f32, label: impl Into<SharedString>) -> AnyElement {
    let ring = Icon::new(L::LoaderCircle).size(px(size)).text_color(p.text_secondary);
    let ring = if super::animate() {
        ring.with_animation("turn", Animation::new(Duration::from_millis(900)).repeat().with_max_fps(fps), |icon, t| icon.rotate(percentage(t))).into_any_element()
    } else {
        // (less motion: the ring stays still and breathes slowly)
        ring.with_animation("breathe", Animation::new(Duration::from_millis(1800)).repeat().with_max_fps(fps).with_easing(pulsating_between(0.45, 1.0)), |icon, t| icon.opacity(t))
            .into_any_element()
    };
    div().id(id).flex_shrink_0().role(Role::ProgressIndicator).aria_label(label).child(ring).into_any_element()
}
