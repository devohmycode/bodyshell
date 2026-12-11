//! A short text about a control, which the keyboard shows too.

use eframe::egui::{Key, Response};

/// A short text about a control: egui's tooltip, shown when the pointer rests on the control, and shown too when the
/// keyboard brings the focus to it, after the same delay. Escape hides it until the pointer and the focus leave.
/// Assistive technology reads it as the control's description.
pub fn tooltip(response: Response, text: &str) -> Response {
    let ctx = response.ctx.clone();
    ctx.accesskit_node_builder(response.id, |node| node.set_description(text));
    let hidden = response.id.with("tooltip hidden");
    let since = response.id.with("focused since");
    let focused = response.has_focus();
    if !focused && !response.hovered() {
        ctx.data_mut(|d| {
            d.remove::<bool>(hidden);
            d.remove::<f64>(since);
        });
        return response;
    }
    if ctx.input(|i| i.key_pressed(Key::Escape)) {
        ctx.data_mut(|d| d.insert_temp(hidden, true));
    }
    if ctx.data(|d| d.get_temp::<bool>(hidden)).unwrap_or(false) {
        return response;
    }
    if response.hovered() {
        return response.on_hover_text(text);
    }
    let now = ctx.input(|i| i.time);
    let delay = f64::from(ctx.global_style().interaction.tooltip_delay);
    let waited = now - ctx.data_mut(|d| *d.get_temp_mut_or_insert_with(since, || now));
    if waited >= delay {
        response.show_tooltip_text(text);
    } else {
        ctx.request_repaint_after_secs((delay - waited) as f32);
    }
    response
}

#[cfg(test)]
mod tests {
    use eframe::egui::{Key, Role, pos2};
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    #[test]
    fn the_tooltip_shows_for_the_pointer_and_for_the_keyboard_and_escape_hides_it() {
        let mut harness = Harness::builder().with_step_dt(0.05).build_ui(|ui| {
            _ = ui.button("Before");
            _ = tooltip(ui.button("Share"), "Send a link");
        });
        let wait = |harness: &mut Harness<'_>| {
            for _ in 0..20 {
                harness.step();
            }
        };
        let shown = |harness: &Harness<'_>| harness.query_by_role_and_label(Role::Label, "Send a link").is_some();
        let share = harness.get_by_role_and_label(Role::Button, "Share").accesskit_node().description();
        assert_eq!(share.as_deref(), Some("Send a link"), "assistive technology reads it as a description");
        assert!(!shown(&harness));

        // the pointer rests on the button; Escape hides the tooltip
        harness.get_by_role_and_label(Role::Button, "Share").hover();
        wait(&mut harness);
        assert!(shown(&harness), "the pointer shows it");
        harness.key_press(Key::Escape);
        wait(&mut harness);
        assert!(!shown(&harness), "Escape hides it");

        // the keyboard brings the focus to the button
        harness.hover_at(pos2(300.0, 300.0));
        harness.get_by_role_and_label(Role::Button, "Before").focus();
        harness.step();
        harness.key_press(Key::Tab);
        harness.step();
        assert!(harness.get_by_role_and_label(Role::Button, "Share").is_focused());
        assert!(!shown(&harness), "not at once");
        wait(&mut harness);
        assert!(shown(&harness), "the keyboard shows it, after the same delay");
        harness.key_press(Key::Escape);
        wait(&mut harness);
        assert!(!shown(&harness));
    }
}
