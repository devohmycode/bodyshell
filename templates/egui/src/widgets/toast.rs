//! Toasts: notifications that go away by themselves, at the bottom right of the window.

use eframe::egui::accesskit::Live;
use eframe::egui::{self, Align, Align2, Id, Layout, Margin, Role, Sense, Ui, UiBuilder, vec2};

use super::{Tone, quiet_button};
use crate::icons;
use crate::theme::Look;

/// How long a toast stays, in seconds, unless the pointer rests on it.
pub const TOAST_SECONDS: f64 = 5.0;

/// A notification on its way.
struct Toast {
    number: u64,
    tone: Tone,
    text: String,
    action: Option<&'static str>,
    /// When it goes; none until it is first shown.
    until: Option<f64>,
}

/// The toasts on screen: notifications that go away by themselves, at the bottom right of the window. Keep one in
/// what a page (or the app) keeps between two frames, [`push`](Toasts::push) a toast, and [`show`](Toasts::show)
/// them at every frame.
///
/// A toast stays [`TOAST_SECONDS`], and longer while the pointer rests on it. It never takes the focus: assistive
/// technology announces it as it comes, an error at once, the others when it is quiet.
#[derive(Default)]
pub struct Toasts {
    shown: Vec<Toast>,
    next: u64,
}

impl Toasts {
    /// Shows a toast, with an action when `action` is some. Returns its number, which [`Toasts::show`] gives back
    /// when its action is pressed.
    pub fn push(&mut self, tone: Tone, text: impl Into<String>, action: Option<&'static str>) -> u64 {
        self.next += 1;
        self.shown.push(Toast { number: self.next, tone, text: text.into(), action, until: None });
        self.next
    }

    /// Draws the toasts, newest at the bottom, and lets go of those whose time is up. Returns the number of the
    /// toast whose action was just pressed; that toast goes.
    pub fn show(&mut self, ctx: &egui::Context, look: &Look) -> Option<u64> {
        let now = ctx.input(|i| i.time);
        self.shown.retain(|toast| toast.until.is_none_or(|until| until > now));
        if self.shown.is_empty() {
            return None;
        }
        let mut acted = None;
        let area = egui::Area::new(Id::unique("toasts"))
            .order(egui::Order::Foreground)
            .anchor(Align2::RIGHT_BOTTOM, vec2(-16.0, -16.0));
        area.show(ctx, |ui| {
            for toast in &mut self.shown {
                let hovered = toast_ui(ui, look, toast, &mut acted);
                let until = toast.until.get_or_insert(now + TOAST_SECONDS);
                if hovered {
                    *until = now + TOAST_SECONDS;
                }
            }
        });
        if let Some(number) = acted {
            self.shown.retain(|toast| toast.number != number);
        }
        if let Some(next) = self.shown.iter().filter_map(|toast| toast.until).reduce(f64::min) {
            ctx.request_repaint_after_secs((next - now).max(0.0) as f32);
        }
        acted
    }
}

/// One toast; returns whether the pointer rests on it.
fn toast_ui(ui: &mut Ui, look: &Look, toast: &Toast, acted: &mut Option<u64>) -> bool {
    let (role, live) = match toast.tone {
        Tone::Danger => (Role::Alert, Live::Assertive),
        _ => (Role::Status, Live::Polite),
    };
    let builder = UiBuilder::new()
        .id_salt(("toast", toast.number))
        .accessibility_role(role)
        .accessibility_label(toast.text.as_str());
    let frame = ui.scope_builder(builder, |ui| {
        ui.ctx().accesskit_node_builder(ui.unique_id(), |node| node.set_live(live));
        egui::Frame::popup(ui.style()).inner_margin(Margin::same(12)).show(ui, |ui| {
            ui.set_width(300.0);
            ui.horizontal_top(|ui| {
                let (icon, _) = ui.allocate_exact_size(vec2(16.0, 18.0), Sense::hover());
                icons::paint(ui.painter(), icon, toast.tone.icon(), toast.tone.colour(look));
                ui.add(egui::Label::new(toast.text.as_str()).wrap());
            });
            if let Some(action) = toast.action {
                ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                    if quiet_button(ui, look, action).clicked() {
                        *acted = Some(toast.number);
                    }
                });
            }
        })
    });
    ui.rect_contains_pointer(frame.inner.response.rect)
}

#[cfg(test)]
mod tests {
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    #[test]
    fn a_toast_goes_by_itself_stays_while_hovered_and_never_takes_the_focus() {
        // (the toasts, the number of the toast whose action was pressed)
        let mut harness = Harness::builder().with_size(vec2(600.0, 400.0)).build_ui_state(
            |ui, (toasts, acted): &mut (Toasts, Option<u64>)| {
                _ = ui.button("Before");
                if let Some(number) = toasts.show(ui.ctx(), &look()) {
                    *acted = Some(number);
                }
            },
            (Toasts::default(), None),
        );
        // (the default step is a quarter of a second)
        let wait = |harness: &mut Harness<'_, (Toasts, Option<u64>)>, seconds: f64| {
            for _ in 0..(seconds * 4.0) as usize {
                harness.step();
            }
        };
        harness.get_by_role_and_label(Role::Button, "Before").focus();
        harness.run();

        harness.state_mut().0.push(Tone::Success, "The file is sent.", None);
        harness.run();
        let toast = harness.get_by_role_and_label(Role::Status, "The file is sent.");
        assert_eq!(toast.accesskit_node().live(), Live::Polite, "announced when it is quiet");
        assert!(harness.get_by_role_and_label(Role::Button, "Before").is_focused(), "a toast never takes the focus");
        wait(&mut harness, TOAST_SECONDS - 1.0);
        assert!(harness.query_by_role_and_label(Role::Status, "The file is sent.").is_some());
        wait(&mut harness, 2.0);
        assert!(harness.query_by_role_and_label(Role::Status, "The file is sent.").is_none(), "it goes by itself");

        // an error is announced at once; it stays while the pointer rests on it
        let number = harness.state_mut().0.push(Tone::Danger, "Not sent.", Some("Try again"));
        harness.run();
        let toast = harness.get_by_role_and_label(Role::Alert, "Not sent.");
        assert_eq!(toast.accesskit_node().live(), Live::Assertive);
        harness.get_by_role_and_label(Role::Label, "Not sent.").hover();
        wait(&mut harness, TOAST_SECONDS + 2.0);
        assert!(harness.query_by_role_and_label(Role::Alert, "Not sent.").is_some(), "it stays while hovered");
        // its action: pressed, it gives back the toast's number, and the toast goes
        harness.get_by_role_and_label(Role::Button, "Try again").click();
        harness.run();
        assert_eq!(harness.state().1, Some(number));
        assert!(harness.query_by_role_and_label(Role::Alert, "Not sent.").is_none());
    }
}
