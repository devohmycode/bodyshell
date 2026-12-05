//! The window's title bar and its menu.
//!
//! On Windows the bar is drawn here and the system does the rest: the bar is a caption (`WindowControlArea::Drag`),
//! so the system moves the window, snaps it to the screen's edges and shows the snap layouts over the maximize
//! button; the three buttons are the system's own (`Min`, `Max`, `Close`), so a press anywhere in their box counts.
//! gpui-kit's `TitleBar` also moves the window itself after a press and the slightest move, which on Windows starts
//! a move over the system's own handling: a press on the close button that moved by a pixel moved the window instead
//! of closing it (the button stayed red), and a double click never reached the system. Here a double click on the
//! bar maximizes or restores the window, and a right click opens the window's menu.
//!
//! Elsewhere the bar is gpui-kit's `TitleBar` (Linux has no system caption to lean on), with the same menu.

use gpui_kit::assets::IconName as L;
use gpui_kit::*;

use crate::controls::{ContextMenuExt as _, MenuItem};
use crate::theme::{self, Palette};
use crate::i18n::tr;

/// The menu of the window, as the system's menu of a title bar: restore, minimize, maximize, `extra`, close.
pub fn window_menu(window: &Window, extra: Vec<MenuItem>) -> Vec<MenuItem> {
    let maximized = window.is_maximized();
    let mut items = vec![
        MenuItem::new(tr("Restore"), |window, _| window.zoom_window()).icon(L::WindowRestore).disabled(!maximized),
        MenuItem::new(tr("Minimize"), |window, _| window.minimize_window()).icon(L::WindowMinimize),
        MenuItem::new(tr("Maximize"), |window, _| window.zoom_window()).icon(L::WindowMaximize).disabled(maximized),
        MenuItem::separator(),
    ];
    items.extend(extra);
    items.push(MenuItem::separator());
    items.push(MenuItem::new(tr("Close"), |window, _| window.remove_window()).icon(L::WindowClose).keys("Alt+F4"));
    items
}

/// The title bar: `left` and `right` at its ends, the window's buttons after them (not on macOS, whose own lights
/// sit over the bar). A right click on the bar opens `menu`.
pub fn title_bar(p: &Palette, left: AnyElement, right: AnyElement, menu: impl Fn(&mut Window, &mut App) -> Vec<MenuItem> + 'static, window: &mut Window, cx: &mut App) -> AnyElement {
    let content = div()
        .id("title-content")
        .size_full()
        .flex()
        .items_center()
        .justify_between()
        .child(left)
        .child(right)
        .context_menu(menu)
        // (the system would answer the release with its own menu, over ours)
        .on_mouse_up(MouseButton::Right, |_, _, cx| cx.stop_propagation());
    bar(p, content, window, cx)
}

#[cfg(target_os = "windows")]
fn bar(p: &Palette, content: Stateful<Div>, window: &mut Window, cx: &mut App) -> AnyElement {
    use gpui_kit::component::h_flex;
    use gpui_kit::prelude::FluentBuilder as _;

    // (a double click on a caption reaches the app as a second press: the app answers it, the system never sees it)
    let content = content.on_mouse_down(MouseButton::Left, |event, window, cx| {
        if event.click_count == 2 {
            cx.stop_propagation();
            window.zoom_window();
        }
    });
    let maximized = window.is_maximized();
    div()
        .flex_shrink_0()
        .child(
            h_flex()
                .id("title-bar")
                .h(theme::titlebar_h())
                .pl(px(12.))
                .items_center()
                .justify_between()
                .bg(p.titlebar_bg)
                .child(
                    h_flex()
                        .id("bar")
                        .h_full()
                        .flex_1()
                        .min_w_0()
                        .window_control_area(WindowControlArea::Drag)
                        .when(window.is_fullscreen(), |d| d.pl_3())
                        .child(content),
                )
                .child(
                    h_flex()
                        .id("window-controls")
                        .h_full()
                        .flex_shrink_0()
                        .child(control("minimize", L::WindowMinimize, WindowControlArea::Min, false, cx))
                        .child(if maximized {
                            control("restore", L::WindowRestore, WindowControlArea::Max, false, cx)
                        } else {
                            control("maximize", L::WindowMaximize, WindowControlArea::Max, false, cx)
                        })
                        .child(control("close", L::WindowClose, WindowControlArea::Close, true, cx)),
                ),
        )
        .into_any_element()
}

/// One of the window's buttons: the system's own (a press anywhere in its box goes to the system, which minimizes,
/// maximizes or closes on the release), with gpui-kit's look.
#[cfg(target_os = "windows")]
fn control(id: &'static str, icon: L, area: WindowControlArea, close: bool, cx: &App) -> impl IntoElement {
    use gpui_kit::component::{ActiveTheme as _, Icon, Sizable as _};

    let t = cx.theme();
    let (hover_bg, hover_fg, active_bg) = if close { (t.danger, t.danger_foreground, t.danger_active) } else { (t.secondary_hover, t.secondary_foreground, t.secondary_active) };
    div()
        .id(id)
        .flex()
        .w(px(34.))
        .h_full()
        .flex_shrink_0()
        .justify_center()
        .items_center()
        .text_color(t.foreground)
        .hover(move |s| s.bg(hover_bg).text_color(hover_fg))
        .active(move |s| s.bg(active_bg).text_color(hover_fg))
        .window_control_area(area)
        .child(Icon::new(icon).small())
}

#[cfg(not(target_os = "windows"))]
fn bar(p: &Palette, content: Stateful<Div>, _: &mut Window, _: &mut App) -> AnyElement {
    use gpui_kit::component::TitleBar;

    TitleBar::new().h(theme::titlebar_h()).bg(p.titlebar_bg).border_color(transparent_black()).child(content).into_any_element()
}
