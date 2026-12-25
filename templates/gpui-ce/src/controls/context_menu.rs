//! The context menu a right click opens where the pointer is, and the Menu key or Shift+F10 under the element that has
//! the keyboard; and the edit menu of a text field. Its rows are [`MenuItem`]s, which the drop-down menu takes too.

use std::cell::Cell;
use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::MenuRun;
use super::keys::{move_in, typed_row};
use super::ui;
use crate::i18n::tr;
use crate::theme::{self, Glass, Palette};

/// One row of a context menu: an action, or a line between two groups of them.
#[derive(Clone)]
pub enum MenuItem {
    Action {
        label: SharedString,
        icon: Option<L>,
        /// The keys that do the same, written at the end of the row ("Ctrl+C").
        keys: Option<SharedString>,
        /// A setting the action turns on and off, ticked while on.
        checked: bool,
        danger: bool,
        disabled: bool,
        run: MenuRun,
    },
    Separator,
}

impl MenuItem {
    pub fn new(label: impl Into<SharedString>, run: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        Self::Action { label: label.into(), icon: None, keys: None, checked: false, danger: false, disabled: false, run: Rc::new(run) }
    }

    pub fn separator() -> Self {
        Self::Separator
    }

    pub fn icon(mut self, with: L) -> Self {
        if let Self::Action { icon, .. } = &mut self {
            *icon = Some(with);
        }
        self
    }

    pub fn keys(mut self, with: &'static str) -> Self {
        if let Self::Action { keys, .. } = &mut self {
            *keys = Some(with.into());
        }
        self
    }

    /// A setting that is on: its row is ticked.
    pub fn checked(mut self, on: bool) -> Self {
        if let Self::Action { checked, .. } = &mut self {
            *checked = on;
        }
        self
    }

    /// An action that destroys something: its row is red.
    pub fn danger(mut self) -> Self {
        if let Self::Action { danger, .. } = &mut self {
            *danger = true;
        }
        self
    }

    /// Greyed, and does nothing, when `off`.
    pub fn disabled(mut self, off: bool) -> Self {
        if let Self::Action { disabled, .. } = &mut self {
            *disabled = off;
        }
        self
    }
}

/// A menu a right click opened: its rows, and the point of the window it hangs from.
#[derive(Clone)]
pub struct ContextMenu {
    pub position: Point<Pixels>,
    pub items: Rc<Vec<MenuItem>>,
}

/// The context menu last opened (on screen while `Ui::context` says so), and the row the keyboard is on in it: none
/// until an arrow moves, for a menu the pointer opened.
#[derive(Default)]
struct Opened {
    menu: Option<ContextMenu>,
    at: Option<usize>,
    /// Whether the menu's hold on the keys is installed (see [`hold_keys`]).
    keys_held: bool,
}

impl Global for Opened {}

/// Opens a context menu at `position` (in the window), in place of any other menu or list that is open. Lines at the
/// start, at the end or twice in a row are left out; with no action at all, nothing opens.
pub fn open_context_menu(position: Point<Pixels>, items: Vec<MenuItem>, window: &mut Window, cx: &mut App) {
    let items = tidy(items);
    let menu = (!items.is_empty()).then(|| ContextMenu { position, items: Rc::new(items) });
    let u = ui(cx);
    u.popup = None;
    u.context = menu.is_some();
    let opened = cx.default_global::<Opened>();
    opened.menu = menu;
    opened.at = None;
    if !std::mem::replace(&mut opened.keys_held, true) {
        hold_keys(cx);
    }
    window.refresh();
}

/// Opens a context menu for the keyboard: under `near` (at the height of a line for a tall element), on its first row.
pub(super) fn open_from_keyboard(near: Bounds<Pixels>, items: Vec<MenuItem>, window: &mut Window, cx: &mut App) {
    let position = point(near.left() + px(24.), near.bottom().min(near.top() + px(64.)));
    open_context_menu(position, items, window, cx);
    let opened = cx.default_global::<Opened>();
    opened.at = opened.menu.as_ref().and_then(|menu| choosable(&menu.items).iter().position(|on| *on));
}

/// Which rows can be chosen: the actions that are not greyed. Pure.
fn choosable(items: &[MenuItem]) -> Vec<bool> {
    items.iter().map(|item| matches!(item, MenuItem::Action { disabled: false, .. })).collect()
}

/// While a context menu is open the keys are its own: the arrows, Home, End and the first letters move in it, Enter
/// and Space choose, Escape closes it, Tab closes it and goes on. The focus stays where it was. (Taken before the
/// key bindings: in a text field, the arrows and Enter are actions of the field.)
fn hold_keys(cx: &mut App) {
    cx.intercept_keystrokes(|ev, window, cx| {
        let k = &ev.keystroke;
        if !ui(cx).context || k.modifiers.control || k.modifiers.alt || k.modifiers.platform {
            return;
        }
        let opened = cx.default_global::<Opened>();
        let (Some(menu), at) = (opened.menu.clone(), opened.at) else { return };
        window.refresh();
        match k.key.as_str() {
            "tab" => {
                close_context_menu(cx);
                return;
            }
            "escape" => {
                close_context_menu(cx);
            }
            "enter" | "space" => {
                if let Some(MenuItem::Action { disabled: false, run, .. }) = at.and_then(|i| menu.items.get(i)) {
                    close_context_menu(cx);
                    run(window, cx);
                }
            }
            key => {
                let rows = choosable(&menu.items);
                let to = move_in(&rows, at.unwrap_or(usize::MAX), key).or_else(|| {
                    let labels: Vec<SharedString> = menu
                        .items
                        .iter()
                        .map(|item| match item {
                            MenuItem::Action { label, .. } => label.clone(),
                            MenuItem::Separator => SharedString::default(),
                        })
                        .collect();
                    // (with no row yet, the search starts from the first)
                    typed_row(k, &labels, at.unwrap_or(rows.len() - 1), cx).filter(|i| rows[*i])
                });
                if to.is_some() {
                    cx.default_global::<Opened>().at = to;
                }
            }
        }
        cx.stop_propagation();
    })
    .detach();
}

/// Closes the context menu, if one is open. Whether one was.
pub fn close_context_menu(cx: &mut App) -> bool {
    cx.default_global::<Opened>().menu = None;
    std::mem::take(&mut ui(cx).context)
}

/// The rows without a line at the start, at the end or after another line. Pure.
pub(super) fn tidy(items: Vec<MenuItem>) -> Vec<MenuItem> {
    let mut out: Vec<MenuItem> = Vec::with_capacity(items.len());
    for item in items {
        let line = matches!(item, MenuItem::Separator);
        if line && out.last().is_none_or(|last| matches!(last, MenuItem::Separator)) {
            continue;
        }
        out.push(item);
    }
    if matches!(out.last(), Some(MenuItem::Separator)) {
        out.pop();
    }
    out
}

/// Whether a key asks for the context menu: the Menu key, or Shift+F10. Pure.
pub(super) fn asks_for_menu(k: &Keystroke) -> bool {
    let m = &k.modifiers;
    !(m.control || m.alt || m.platform) && (k.key == "menu" || (k.key == "f10" && m.shift))
}

/// What opens an element's context menu, which `items` builds. The press or the key stays with the element (a card's
/// menu does not also open the page's).
pub trait ContextMenuExt: InteractiveElement + ParentElement + Sized {
    /// A right click opens the menu where the pointer is; the Menu key and Shift+F10 open it under the element, while the
    /// focus is on it or on a control inside it.
    fn context_menu(self, items: impl Fn(&mut Window, &mut App) -> Vec<MenuItem> + 'static) -> Self {
        let (items, place) = (Rc::new(items), Rc::new(Cell::new(Bounds::default())));
        let (build, seen) = (items.clone(), place.clone());
        self.on_mouse_down(MouseButton::Right, move |event, window, cx| {
            cx.stop_propagation();
            let items = items(window, cx);
            open_context_menu(event.position, items, window, cx);
        })
        .on_key_down(move |event: &KeyDownEvent, window, cx| {
            if !asks_for_menu(&event.keystroke) {
                return;
            }
            cx.stop_propagation();
            let items = build(window, cx);
            open_from_keyboard(place.get(), items, window, cx);
        })
        // (where the element is, for the menu to hang from: a key event does not tell)
        .child(canvas(move |bounds, _, _| seen.set(bounds), |_, _, _, _| {}).absolute().inset_0())
    }
}

impl<E: InteractiveElement + ParentElement> ContextMenuExt for E {}

/// The open context menu, drawn over everything else in the window (deferred) and never leaving it (anchored): a
/// glass panel like the other menus, with a wash under the pointer and under the keyboard's row. A press outside,
/// Escape or a choice closes it. Put it once at the window's root.
pub fn context_menu_layer(p: &Palette, cx: &mut App) -> Option<AnyElement> {
    if !ui(cx).context {
        return None;
    }
    let opened = cx.default_global::<Opened>();
    let (menu, at) = (opened.menu.clone()?, opened.at);
    let (hover, danger, muted, keys) = (p.hover, p.danger, p.text_tertiary, p.text_tertiary);
    let rows = menu.items.iter().enumerate().map(|(i, item)| match item {
        MenuItem::Separator => div().mx_1().my(px(3.)).h(px(1.)).bg(p.divider).into_any_element(),
        MenuItem::Action { label, icon, keys: shortcut, checked, danger: red, disabled, run } => {
            let (run, off, red) = (run.clone(), *disabled, *red);
            let ink = if off { muted } else if red { danger } else { p.text };
            h_flex()
                .id(("context-menu", i))
                .role(if *checked { Role::MenuItemCheckBox } else { Role::MenuItem })
                .aria_label(label.clone())
                .aria_disabled(off)
                .when(*checked, |d| d.aria_toggled(Toggled::True))
                .h(theme::row_h())
                .px_2()
                .gap_2()
                .items_center()
                .rounded(px(5.))
                .text_sm()
                .text_color(ink)
                .when(at == Some(i), |d| d.bg(hover).aria_active_descendant())
                .when(!off, |d| d.cursor_pointer().hover(move |s| s.bg(hover)))
                .child(div().w(px(15.)).flex_shrink_0().children(if *checked { Some(L::Check) } else { *icon }.map(|icon| Icon::new(icon).size(px(15.)).text_color(if off || red { ink } else { p.text_secondary }))))
                .child(div().flex_1().min_w_0().whitespace_nowrap().child(label.clone()))
                .children(shortcut.clone().map(|k| div().pl_4().text_xs().text_color(keys).whitespace_nowrap().child(k)))
                .when(!off, |d| {
                    d.on_click(move |_, window, cx| {
                        close_context_menu(cx);
                        run(window, cx);
                        window.refresh();
                    })
                })
                .into_any_element()
        }
    });
    let panel = theme::glass(v_flex(), p, Glass::Menu)
        .id("context-menu")
        .role(Role::Menu)
        .occlude()
        .min_w(px(200.))
        .p_1()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .text_color(p.text)
        .children(rows)
        // (a right click on the menu itself opens nothing under it)
        .on_mouse_down(MouseButton::Right, |_, _, cx| cx.stop_propagation())
        .on_mouse_down_out(|_, window, cx| {
            if close_context_menu(cx) {
                window.refresh();
            }
        });
    Some(deferred(anchored().position(menu.position).snap_to_window_with_margin(px(8.)).child(panel)).priority(3).into_any_element())
}

/// The French edit menu of a text field (an `InputState`, `TextareaState` or `EditorState` entity), for the field's
/// `context_menu`: it opens [`edit_menu`] as a context menu where the pointer is (once gpui-kit is done with the field), in place of gpui-kit's own (English,
/// and native on Windows), and gives gpui-kit an empty menu, which shows nothing.
#[macro_export]
macro_rules! field_menu {
    ($state:expr) => {{
        let state = $state.clone();
        move |menu, window: &mut ::gpui_kit::Window, cx: &mut ::gpui_kit::App| {
            // (called while the field itself is being updated: it is read once that is over)
            let (state, position) = (state.clone(), window.mouse_position());
            window.defer(cx, move |window, cx| {
                let (focus, selected, editable, empty) = {
                    let s = state.read(cx);
                    let can = s.context_menu_capabilities();
                    (::gpui_kit::Focusable::focus_handle(s, cx), can.is_copyable(), can.is_editable(), s.text().len() == 0)
                };
                $crate::controls::open_context_menu(position, $crate::controls::edit_menu(focus, selected, editable, empty), window, cx);
            });
            menu
        }
    }};
}

/// The rows of a text field's menu: cut, copy, paste, select all, sent to the field as its own actions (so its keys
/// and its undo see them the same way).
pub fn edit_menu(focus: FocusHandle, selected: bool, editable: bool, empty: bool) -> Vec<MenuItem> {
    use gpui_kit::component::input::{Copy, Cut, Paste, SelectAll};
    let send = |action: Box<dyn Action>| {
        let focus = focus.clone();
        move |window: &mut Window, cx: &mut App| {
            window.focus(&focus, cx);
            focus.dispatch_action(action.as_ref(), window, cx);
        }
    };
    vec![
        MenuItem::new(tr("Cut"), send(Box::new(Cut))).icon(L::Scissors).keys("Ctrl+X").disabled(!(selected && editable)),
        MenuItem::new(tr("Copy"), send(Box::new(Copy))).icon(L::Copy).keys("Ctrl+C").disabled(!selected),
        MenuItem::new(tr("Paste"), send(Box::new(Paste))).icon(L::ClipboardPaste).keys("Ctrl+V").disabled(!editable),
        MenuItem::separator(),
        MenuItem::new(tr("Select all"), send(Box::new(SelectAll))).keys("Ctrl+A").disabled(empty),
    ]
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{MenuItem, asks_for_menu, choosable, tidy};
    use gpui_kit::Keystroke;

    #[test]
    fn tidies_the_lines_of_a_menu() {
        let action = |label: &'static str| MenuItem::new(label, |_, _| {});
        let lines = |items: &[MenuItem]| items.iter().map(|i| matches!(i, MenuItem::Separator)).collect::<Vec<_>>();
        let menu = tidy(vec![MenuItem::separator(), action("a"), MenuItem::separator(), MenuItem::separator(), action("b"), MenuItem::separator()]);
        assert_eq!(lines(&menu), [false, true, false]);
        assert!(tidy(vec![MenuItem::separator(), MenuItem::separator()]).is_empty());
    }

    #[test]
    fn only_the_menu_key_and_shift_f10_ask_for_the_menu() {
        let asks = |keys: &str| asks_for_menu(&Keystroke::parse(keys).unwrap());
        assert!(asks("menu") && asks("shift-f10"));
        assert!(!asks("f10") && !asks("ctrl-shift-f10") && !asks("shift-f9") && !asks("enter"));
    }

    #[test]
    fn the_keyboard_skips_lines_and_greyed_rows() {
        let action = |off: bool| MenuItem::new("a", |_, _| {}).disabled(off);
        assert_eq!(choosable(&[action(true), MenuItem::separator(), action(false)]), [false, false, true]);
    }
}
