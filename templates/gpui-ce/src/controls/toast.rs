//! Toasts: notifications that go away by themselves. [`toast`] shows one at the foot of the window, on glass, with
//! its tone's icon, an optional action and a close button; it leaves after a few seconds, and waits while the pointer
//! rests on it. A toast never takes the focus; the stack is a polite live region, so assistive technology reads each
//! one as it comes. Put [`toast_layer`] once at the window's root.

use std::time::{Duration, Instant};

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::*;

use super::button::{ButtonKind, button_of, icon_button};
use super::common::MenuRun;
use super::tone::Tone;
use crate::i18n::tr;
use crate::theme::{self, Glass, Palette};

/// How long a toast stays when nothing holds it.
pub const TOAST_LIFE: Duration = Duration::from_secs(5);

/// A toast on screen.
#[derive(Clone)]
pub struct Toast {
    id: u64,
    tone: Tone,
    title: SharedString,
    text: Option<SharedString>,
    action: Option<(SharedString, MenuRun)>,
    /// The time it has left, as of `since` (None while the pointer holds it).
    left: Duration,
    since: Option<Instant>,
}

impl Toast {
    /// The time it has left at `now`. Pure.
    fn left_at(&self, now: Instant) -> Duration {
        match self.since {
            Some(since) => self.left.saturating_sub(now.saturating_duration_since(since)),
            None => self.left,
        }
    }

    /// The pointer rests on it (the clock stops) or leaves it (the clock runs again). Pure.
    fn hold(&mut self, held: bool, now: Instant) {
        if held && self.since.is_some() {
            self.left = self.left_at(now);
            self.since = None;
        } else if !held && self.since.is_none() {
            self.since = Some(now);
        }
    }
}

/// The toasts on screen, the last one's number, and whether their clock runs.
#[derive(Default)]
struct Toasts {
    on_screen: Vec<Toast>,
    last: u64,
    clock: bool,
}

impl Global for Toasts {}

fn toasts(cx: &mut App) -> &mut Toasts {
    cx.default_global::<Toasts>()
}

/// Shows a toast: a title, an optional line, and an optional action (its label and what it does).
pub fn toast(tone: Tone, title: impl Into<SharedString>, text: Option<SharedString>, action: Option<(SharedString, MenuRun)>, window: &mut Window, cx: &mut App) {
    let t = toasts(cx);
    t.last += 1;
    let id = t.last;
    t.on_screen.push(Toast { id, tone, title: title.into(), text, action, left: TOAST_LIFE, since: Some(Instant::now()) });
    // (at most four at once: the oldest leaves first)
    if t.on_screen.len() > 4 {
        t.on_screen.remove(0);
    }
    if !t.clock {
        t.clock = true;
        // a clock that takes the toasts whose time is up away, and stops with the last one
        window
            .spawn(cx, async move |cx| {
                loop {
                    cx.background_executor().timer(Duration::from_millis(200)).await;
                    let more = cx
                        .update(|window, cx| {
                            let now = Instant::now();
                            let t = toasts(cx);
                            let before = t.on_screen.len();
                            t.on_screen.retain(|t| !t.left_at(now).is_zero());
                            let more = !t.on_screen.is_empty();
                            t.clock = more;
                            if t.on_screen.len() != before {
                                window.refresh();
                            }
                            more
                        })
                        .unwrap_or(false);
                    if !more {
                        break;
                    }
                }
            })
            .detach();
    }
    window.refresh();
}

fn close(id: u64, window: &mut Window, cx: &mut App) {
    toasts(cx).on_screen.retain(|t| t.id != id);
    window.refresh();
}

/// The toasts on screen, stacked at the foot of the window, over the page (and the dialog).
pub fn toast_layer(p: &Palette, cx: &mut App) -> AnyElement {
    let on_screen = toasts(cx).on_screen.clone();
    let cards = on_screen.into_iter().map(|t| {
        let id = t.id;
        let tint = t.tone.color(p);
        let action = t.action.map(|(label, run)| {
            button_of(("toast-action", id as usize), p, ButtonKind::Subtle, None, label, move |window, cx| {
                run(window, cx);
                close(id, window, cx);
            })
        });
        theme::glass(h_flex(), p, Glass::Menu)
            .id(("toast", id as usize))
            .occlude()
            .w(px(360.))
            .max_w_full()
            .pl_4()
            .pr_2()
            .py_2()
            .gap_3()
            .items_center()
            .rounded(theme::radius())
            .rounded_smoothing(theme::smoothing())
            .text_color(p.text)
            .on_hover(move |held, _, cx| {
                if let Some(t) = toasts(cx).on_screen.iter_mut().find(|t| t.id == id) {
                    t.hold(*held, Instant::now());
                }
            })
            .child(Icon::new(t.tone.icon()).size(px(16.)).flex_shrink_0().text_color(tint))
            .child(
                v_flex()
                    .flex_1()
                    .min_w_0()
                    .py_1()
                    .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(t.title))
                    .children(t.text.map(|text| div().text_xs().text_color(p.text_secondary).child(text))),
            )
            .children(action)
            .child(icon_button(("toast-close", id as usize), p, L::X, tr("Close"), move |window, cx| close(id, window, cx)))
    });
    deferred(
        v_flex()
            .id("toasts")
            .role(Role::Status)
            .aria_live(accesskit::Live::Polite)
            .absolute()
            .bottom(px(16.))
            .right(px(16.))
            .gap_2()
            .items_end()
            .children(cards),
    )
    .priority(4)
    .into_any_element()
}

#[cfg(test)]
mod tests {
    use std::time::{Duration, Instant};

    use super::{TOAST_LIFE, Toast, Tone};

    #[test]
    fn a_toast_waits_while_the_pointer_holds_it() {
        let start = Instant::now();
        let mut t = Toast { id: 1, tone: Tone::Info, title: "x".into(), text: None, action: None, left: TOAST_LIFE, since: Some(start) };
        assert_eq!(t.left_at(start + Duration::from_secs(2)), Duration::from_secs(3));
        t.hold(true, start + Duration::from_secs(2));
        assert_eq!(t.left_at(start + Duration::from_secs(60)), Duration::from_secs(3), "held, the clock stops");
        t.hold(false, start + Duration::from_secs(60));
        assert_eq!(t.left_at(start + Duration::from_secs(62)), Duration::from_secs(1));
        assert!(t.left_at(start + Duration::from_secs(70)).is_zero());
    }
}
