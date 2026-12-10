//! The dialog: a window over the app with a title, a text and its actions, which keeps the focus while it is open.

use gpui_kit::base::FocusTrapElement as _;
use gpui_kit::component::{h_flex, v_flex};
use gpui_kit::*;

use super::{DialogFocus, ui};
use crate::theme::{self, Palette};

/// A modal dialog over the whole window: a scrim that takes every press, and a card with a title, a text and its
/// buttons (`actions`, the main one last). Draw it last in the window's root, one at a time, between `begin_frame` and
/// `end_frame`: it takes the focus on its first button, Tab and Shift+Tab go round its buttons without leaving it,
/// and once it closes the focus goes back to what had it (gpui-base's focus trap, run by the window's `Root`).
pub fn dialog(p: &Palette, title: &str, text: &str, actions: Vec<AnyElement>, dismiss: impl Fn(&mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    ui(cx).dialog_drawn = true;
    let trap = match ui(cx).dialog.as_ref() {
        Some(dialog) => dialog.trap.clone(),
        None => {
            let trap = cx.focus_handle();
            ui(cx).dialog = Some(DialogFocus { trap: trap.clone(), back: None, entered: false });
            trap
        }
    };
    let card = v_flex()
        .id("dialog-card")
        .role(Role::Dialog)
        .aria_label(title.to_string())
        .occlude()
        .w(px(420.))
        .max_w_full()
        .rounded(theme::RADIUS)
        .bg(p.popup_fill())
        .border_1()
        .border_color(p.border)
        .shadow_lg()
        .text_color(p.text)
        .child(
            v_flex()
                .p_6()
                .gap_3()
                .child(div().text_xl().font_weight(FontWeight::SEMIBOLD).child(title.to_string()))
                .child(div().text_sm().text_color(p.text_secondary).child(text.to_string())),
        )
        .child(div().h(px(1.)).bg(p.divider))
        .child(h_flex().p_4().gap_2().justify_end().children(actions))
        .on_mouse_down_out(move |_, window, cx| dismiss(window, cx))
        .focus_trap("dialog-trap", &trap);
    deferred(div().id("dialog-scrim").occlude().absolute().top_0().left_0().size_full().flex().items_center().justify_center().p_6().bg(theme::hexa(0x000000, 0.45)).child(card))
        .with_priority(2)
        .into_any_element()
}

/// The dialog driven with the keys in GPUI's headless window (gpui-kit's `test-support`).
#[cfg(test)]
mod driven {
    // (named, not globbed: with `test-support`, GPUI's glob brings a `test` macro of its own)
    use gpui_kit::test::TestWindowExt as _;
    use gpui_kit::{AnyWindowHandle, App, AppContext as _, Context, Entity, FocusHandle, InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _, Render, Styled as _, TestAppContext, Window, WindowOptions, div};

    use super::dialog;
    use crate::controls::{begin_frame, button, end_frame, ui};
    use crate::theme::Palette;

    /// A row of buttons, the middle one opening a dialog of two; each part wears a focus of its own, not a stop of the
    /// Tab key, to tell where the focus is.
    struct Probe {
        open: bool,
        opener: FocusHandle,
        cancel: FocusHandle,
        ok: FocusHandle,
    }

    fn set_open(open: bool, cx: &Context<Probe>) -> impl Fn(&mut Window, &mut App) + 'static {
        let probe = cx.entity().downgrade();
        move |_, cx| {
            let _ = probe.update(cx, |probe, cx| {
                probe.open = open;
                cx.notify();
            });
        }
    }

    impl Render for Probe {
        fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
            begin_frame(window, cx);
            let p = Palette::light();
            let row = div()
                .flex()
                .gap_2()
                .child(button("before", &p, "Before", |_, _| {}))
                .child(div().track_focus(&self.opener).child(button("opener", &p, "Open", set_open(true, cx))))
                .child(button("after", &p, "After", |_, _| {}));
            let actions = vec![
                div().track_focus(&self.cancel).child(button("cancel", &p, "Cancel", set_open(false, cx))).into_any_element(),
                div().track_focus(&self.ok).child(button("ok", &p, "OK", set_open(false, cx))).into_any_element(),
            ];
            let shown = self.open.then(|| dialog(&p, "Title", "Text", actions, set_open(false, cx), cx));
            end_frame(window, cx);
            div()
                .size_full()
                .on_key_down(cx.listener(|this, event: &KeyDownEvent, _, cx| {
                    if event.keystroke.key == "escape" {
                        this.open = false;
                        cx.notify();
                    }
                }))
                .child(row)
                .children(shown)
        }
    }

    fn open(cx: &mut TestAppContext) -> (AnyWindowHandle, Entity<Probe>) {
        cx.update(|cx| {
            gpui_kit::init(cx);
            gpui_kit::open_window(WindowOptions::default(), cx, |_, cx| cx.new(|cx| Probe { open: false, opener: cx.focus_handle(), cancel: cx.focus_handle(), ok: cx.focus_handle() }))
                .expect("the window opens")
        })
    }

    fn press(cx: &mut TestAppContext, window: AnyWindowHandle, key: &str) {
        cx.update_window(window, |_, window, cx| window.press(key, cx)).unwrap();
        // (what the press deferred, then the draw that shows it)
        cx.update_window(window, |_, window, cx| window.render_frame(cx)).unwrap();
    }

    /// Whether the focus is inside the part `of` names.
    fn focus_in(cx: &mut TestAppContext, window: AnyWindowHandle, probe: &Entity<Probe>, of: fn(&Probe) -> &FocusHandle) -> bool {
        cx.update_window(window, |_, window, cx| of(probe.read(cx)).contains_focused(window, cx)).unwrap()
    }

    fn in_dialog(cx: &mut TestAppContext, window: AnyWindowHandle) -> bool {
        cx.update_window(window, |_, window, cx| {
            let trap = ui(cx).dialog.as_ref().map(|d| d.trap.clone());
            trap.is_some_and(|trap| trap.contains_focused(window, cx))
        })
        .unwrap()
    }

    #[gpui_kit::test]
    fn a_dialog_keeps_the_focus_and_gives_it_back(cx: &mut TestAppContext) {
        let (window, probe) = open(cx);
        for _ in 0..6 {
            if focus_in(cx, window, &probe, |p| &p.opener) {
                break;
            }
            press(cx, window, "tab");
        }
        assert!(focus_in(cx, window, &probe, |p| &p.opener), "Tab reaches the opener");

        press(cx, window, "enter");
        assert!(probe.read_with(cx, |p, _| p.open), "Enter opens the dialog");
        assert!(focus_in(cx, window, &probe, |p| &p.cancel), "the focus goes to the dialog's first button");
        press(cx, window, "tab");
        assert!(focus_in(cx, window, &probe, |p| &p.ok));
        for key in ["tab", "tab", "tab", "shift-tab", "shift-tab", "shift-tab"] {
            press(cx, window, key);
            assert!(in_dialog(cx, window), "{key} stays in the dialog");
        }
        assert!(focus_in(cx, window, &probe, |p| &p.ok));
        press(cx, window, "tab");
        assert!(focus_in(cx, window, &probe, |p| &p.cancel), "Tab goes round, from the last button to the first");

        press(cx, window, "escape");
        assert!(!probe.read_with(cx, |p, _| p.open), "Escape closes the dialog");
        assert!(focus_in(cx, window, &probe, |p| &p.opener), "the focus goes back to what opened the dialog");

        press(cx, window, "enter");
        press(cx, window, "tab");
        press(cx, window, "enter");
        assert!(!probe.read_with(cx, |p, _| p.open), "a button closes the dialog");
        assert!(focus_in(cx, window, &probe, |p| &p.opener), "and the focus goes back again");
    }
}
