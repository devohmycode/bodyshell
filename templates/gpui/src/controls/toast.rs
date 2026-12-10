//! The toast: a notification at the bottom right of the window that goes away by itself.

use std::rc::Rc;
use std::time::{Duration, Instant};

use gpui_kit::assets::IconName as L;
use gpui_kit::component::live_region::LiveRegion;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::*;

use super::tone::Severity;
use crate::i18n::tr;
use crate::theme::{self, Palette};

/// A notification that goes away by itself, at the bottom right of the window ([`toast`]).
#[derive(Clone)]
pub struct Toast {
    id: u64,
    kind: Severity,
    title: Option<SharedString>,
    text: SharedString,
    action: Option<(SharedString, Rc<dyn Fn(&mut Window, &mut App)>)>,
    /// When it goes, unless the pointer is on it.
    until: Instant,
    hovered: bool,
}

impl Toast {
    pub fn new(kind: Severity, text: impl Into<SharedString>) -> Self {
        Self { id: 0, kind, title: None, text: text.into(), action: None, until: Instant::now(), hovered: false }
    }

    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = Some(title.into());
        self
    }

    /// A button in the toast; pressing it runs `run` and closes the toast.
    pub fn action(mut self, label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.action = Some((label.into(), Rc::new(run)));
        self
    }
}

/// The toasts on screen, oldest first, and the number the next one takes.
#[derive(Default)]
struct Toasts {
    list: Vec<Toast>,
    next: u64,
}

impl Global for Toasts {}

fn toasts(cx: &mut App) -> &mut Toasts {
    cx.default_global::<Toasts>()
}

/// How long a toast stays, and how long after the pointer leaves it.
const TOAST_FOR: Duration = Duration::from_secs(5);
const TOAST_AFTER_HOVER: Duration = Duration::from_secs(2);
/// The most toasts on screen at once: a new one pushes the oldest out.
const TOASTS_MAX: usize = 4;

/// Shows a toast. It never takes the focus, assistive technology reads it, and it goes after a few seconds: later while
/// the pointer is on it.
pub fn toast(toast: Toast, cx: &mut App) {
    let shown = toasts(cx);
    shown.next += 1;
    let id = shown.next;
    shown.list.push(Toast { id, until: Instant::now() + TOAST_FOR, ..toast });
    if shown.list.len() > TOASTS_MAX {
        shown.list.remove(0);
    }
    cx.refresh_windows();
    // its clock: it looks four times a second whether the toast is due
    cx.spawn(async move |cx| {
        loop {
            cx.background_executor().timer(Duration::from_millis(250)).await;
            let (gone, removed) = cx.update(|cx| {
                let toasts = &mut self::toasts(cx).list;
                match toasts.iter().position(|t| t.id == id) {
                    None => (true, false),
                    Some(i) if !toasts[i].hovered && Instant::now() >= toasts[i].until => {
                        toasts.remove(i);
                        (true, true)
                    }
                    Some(_) => (false, false),
                }
            });
            if removed {
                cx.update(|cx| cx.refresh_windows());
            }
            if gone {
                break;
            }
        }
    })
    .detach();
}

fn close_toast(id: u64, window: &mut Window, cx: &mut App) {
    toasts(cx).list.retain(|t| t.id != id);
    window.refresh();
}

/// The toasts on screen, stacked at the bottom right over everything else; none when there are none. Draw it last in
/// the window's root.
pub fn toast_layer(p: &Palette, cx: &mut App) -> Option<AnyElement> {
    let toasts = self::toasts(cx).list.clone();
    if toasts.is_empty() {
        return None;
    }
    let cards = toasts.into_iter().map(|t| {
        let tint = t.kind.color(p);
        let id = t.id;
        // (what assistive technology reads: the title and the text, in a polite live region)
        let said: SharedString = match &t.title {
            Some(title) => format!("{title}. {}", t.text).into(),
            None => t.text.clone(),
        };
        let action = t.action.clone().map(|(label, run)| {
            let hover = p.hover;
            div()
                .id(("toast-action", id))
                .role(Role::Button)
                .aria_label(label.clone())
                .h(px(28.))
                .px_3()
                .flex()
                .items_center()
                .rounded(theme::RADIUS_SM)
                .border_1()
                .border_color(p.border)
                .text_sm()
                .cursor_pointer()
                .hover(move |s| s.bg(hover))
                .child(label)
                .on_click(move |_, window, cx| {
                    run(window, cx);
                    close_toast(id, window, cx);
                })
        });
        let pressed = p.pressed;
        let close = div()
            .id(("toast-close", id))
            .role(Role::Button)
            .aria_label(tr("Close"))
            .size(px(24.))
            .flex()
            .flex_shrink_0()
            .items_center()
            .justify_center()
            .rounded(theme::RADIUS_SM)
            .cursor_pointer()
            .hover(move |s| s.bg(pressed))
            .child(Icon::new(L::Close).size(px(12.)).text_color(p.text_secondary))
            .on_click(move |_, window, cx| close_toast(id, window, cx));
        h_flex()
            .id(("toast", id))
            .occlude()
            .w_full()
            .p_3()
            .gap_3()
            .items_start()
            .rounded(theme::RADIUS)
            .bg(p.popup_fill())
            .border_1()
            .border_color(p.border)
            .shadow_lg()
            .text_color(p.text)
            .on_hover(move |hovered: &bool, window, cx| {
                if let Some(t) = self::toasts(cx).list.iter_mut().find(|t| t.id == id) {
                    t.hovered = *hovered;
                    if !*hovered {
                        t.until = Instant::now() + TOAST_AFTER_HOVER;
                    }
                }
                window.refresh();
            })
            .child(Icon::new(t.kind.icon()).size(px(16.)).flex_shrink_0().mt(px(2.)).text_color(tint))
            .child(
                v_flex()
                    .flex_1()
                    .min_w_0()
                    .gap_1()
                    .children(t.title.clone().map(|title| div().text_sm().font_weight(FontWeight::SEMIBOLD).child(title)))
                    .child(div().text_sm().text_color(p.text_secondary).child(t.text.clone()))
                    .children(action.map(|a| h_flex().pt_1().child(a)))
                    .child(LiveRegion::new(("toast-said", id), said).absolute().size_0().overflow_hidden()),
            )
            .child(close)
    });
    Some(deferred(div().absolute().right(px(16.)).bottom(px(16.)).w(px(360.)).max_w_full().flex().flex_col().gap_2().children(cards)).with_priority(3).into_any_element())
}
