//! The tooltip: a short text about a control, on hover and when the keys bring the focus to it; Escape hides it
//! (`escape_hides_tooltips`, which `begin_frame` installs).

use std::time::Duration;

use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::*;

use super::ui;

/// How long the focus stays on a control before its tooltip shows, the last fifth fading in (GPUI waits as long under
/// the pointer).
const FOCUS_TIP_DELAY: Duration = Duration::from_millis(600);

/// Gives `control` a tooltip, gpui-component's `Tooltip`: it shows after a short delay when the pointer rests on the
/// control and when the keys bring the focus to it, and Escape hides it. The control takes its focus (a stop of the
/// Tab key) from here, in place of `.tab_index(0)`; its id names that focus, so keep it from one draw to the next.
pub fn with_tooltip(control: Stateful<Div>, text: impl Into<SharedString>, cx: &mut App) -> Stateful<Div> {
    let text: SharedString = text.into();
    let focus = focusable_by_id(&control, cx);
    let owner = focus.downgrade();
    let control = control.relative().track_focus(&focus).tooltip(hover_tip(text.clone(), Some(owner.clone())));
    let shown = {
        let ui = ui(cx);
        ui.by_keys && ui.focused.as_ref() == Some(&owner) && ui.tip_hidden_on.as_ref() != Some(&owner)
    };
    if !shown {
        return control;
    }
    ui(cx).focus_tip_live = true;
    let tip: AnyView = cx.new(|_| Tooltip::new(text)).into();
    let bubble = div().child(tip).with_animation("focus-tip", Animation::new(FOCUS_TIP_DELAY), |bubble, t| bubble.opacity(((t - 0.8) * 5.).clamp(0., 1.)));
    // (under the control, and kept inside the window)
    control.child(div().absolute().top_full().left_0().child(deferred(anchored().snap_to_window_with_margin(px(8.)).child(bubble)).with_priority(4)))
}

/// Takes the focus of a control from here, by its id, in place of `.tab_index(0)`: the same handle from one draw to
/// the next, which `with_tooltip` asks whether the focus is on it. For a control that has a tooltip only at times.
pub fn focusable(control: Stateful<Div>, cx: &mut App) -> Stateful<Div> {
    let focus = focusable_by_id(&control, cx);
    control.track_focus(&focus)
}

fn focusable_by_id(control: &Stateful<Div>, cx: &mut App) -> FocusHandle {
    let id = Element::id(control).expect("a stateful element has an id");
    if let Some(f) = ui(cx).tip_focus.get(&id) {
        return f.clone();
    }
    let f = cx.focus_handle().tab_stop(true);
    ui(cx).tip_focus.insert(id, f.clone());
    f
}

/// The tooltip GPUI shows while the pointer rests on a control that the keys do not reach: `.tooltip(tooltip_on_hover(text))`.
/// Escape hides it.
pub fn tooltip_on_hover(text: impl Into<SharedString>) -> impl Fn(&mut Window, &mut App) -> AnyView + 'static {
    hover_tip(text.into(), None)
}

fn hover_tip(text: SharedString, owner: Option<WeakFocusHandle>) -> impl Fn(&mut Window, &mut App) -> AnyView + 'static {
    move |window, cx| {
        ui(cx).hover_tip_hidden = false;
        let tip = Tooltip::new(text.clone()).build(window, cx);
        cx.new(|_| HoverTip { tip, owner: owner.clone() }).into()
    }
}

/// gpui-component's `Tooltip` under the pointer, gone once Escape is pressed.
struct HoverTip {
    tip: AnyView,
    /// The control's focus, when it has one: while the keys keep the focus there, its tooltip shows already.
    owner: Option<WeakFocusHandle>,
}

impl Render for HoverTip {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let ui = ui(cx);
        if ui.hover_tip_hidden || (ui.focus_tip_live && self.owner.is_some() && ui.focused == self.owner) {
            return div();
        }
        ui.hover_tip_live = true;
        div().child(self.tip.clone())
    }
}

/// The tooltip driven with the keys in GPUI's headless window (gpui-kit's `test-support`).
#[cfg(test)]
mod driven {
    // (named, not globbed: with `test-support`, GPUI's glob brings a `test` macro of its own)
    use gpui_kit::test::TestWindowExt as _;
    use gpui_kit::{AnyWindowHandle, AppContext as _, Context, ElementId, Entity, InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _, Render, Styled as _, TestAppContext, Window, WindowOptions, div};

    use super::with_tooltip;
    use crate::controls::{begin_frame, end_frame, ui};

    /// A control with a tooltip between two without one.
    struct Probe {
        /// The presses of Escape that reached the window's root.
        escapes: usize,
    }

    impl Render for Probe {
        fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
            begin_frame(window, cx);
            let row = div()
                .flex()
                .gap_2()
                .child(div().id("before").tab_index(0).child("Before"))
                .child(with_tooltip(div().id("tip").child("i"), "A short text", cx))
                .child(div().id("after").tab_index(0).child("After"));
            end_frame(window, cx);
            div()
                .size_full()
                .on_key_down(cx.listener(|this, event: &KeyDownEvent, _, cx| {
                    if event.keystroke.key == "escape" {
                        this.escapes += 1;
                        cx.notify();
                    }
                }))
                .child(row)
        }
    }

    fn open(cx: &mut TestAppContext) -> (AnyWindowHandle, Entity<Probe>) {
        cx.update(|cx| {
            gpui_kit::init(cx);
            gpui_kit::open_window(WindowOptions::default(), cx, |_, cx| cx.new(|_| Probe { escapes: 0 })).expect("the window opens")
        })
    }

    fn press(cx: &mut TestAppContext, window: AnyWindowHandle, key: &str) {
        cx.update_window(window, |_, window, cx| window.press(key, cx)).unwrap();
        // (what the press deferred, then the draw that shows it)
        cx.update_window(window, |_, window, cx| window.render_frame(cx)).unwrap();
    }

    #[gpui_kit::test]
    fn a_tooltip_shows_on_keyboard_focus_and_escape_hides_it(cx: &mut TestAppContext) {
        let (window, probe) = open(cx);
        let tip_live = |cx: &mut TestAppContext| cx.update(|cx| ui(cx).focus_tip_live);
        let on_tip = |cx: &mut TestAppContext| {
            cx.update_window(window, |_, window, cx| ui(cx).tip_focus.get(&ElementId::from("tip")).is_some_and(|f| f.is_focused(window))).unwrap()
        };
        assert!(!tip_live(cx), "no tooltip before the focus comes");
        for _ in 0..6 {
            if on_tip(cx) {
                break;
            }
            press(cx, window, "tab");
        }
        assert!(on_tip(cx), "Tab reaches the control");
        assert!(tip_live(cx), "the keys bring the focus: the tooltip shows");

        press(cx, window, "escape");
        assert!(!tip_live(cx), "Escape hides it");
        assert_eq!(probe.read_with(cx, |p, _| p.escapes), 0, "and does nothing else");
        press(cx, window, "escape");
        assert_eq!(probe.read_with(cx, |p, _| p.escapes), 1, "a second Escape goes on as usual");

        press(cx, window, "tab");
        assert!(!tip_live(cx), "the next control has no tooltip");
        press(cx, window, "shift-tab");
        assert!(on_tip(cx) && tip_live(cx), "back on the control, the tooltip shows again");
    }
}
