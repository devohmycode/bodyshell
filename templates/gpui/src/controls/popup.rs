//! The popup list that the drop-down list and the drop-down menu open under their button, and its rows.

use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::focus_ring;
use super::ui;
use crate::theme::{self, Palette};

/// One row of a dropdown list or a menu.
#[derive(Clone)]
pub struct Choice {
    pub label: SharedString,
    pub icon: Option<L>,
    pub selected: bool,
    /// A menu item that is on (a tick before it).
    pub checked: bool,
    /// Shown, but cannot be chosen.
    pub disabled: bool,
    /// The keys that run it elsewhere, shown at the right (the menu does not bind them).
    pub shortcut: Option<SharedString>,
    /// A line between two groups of items, not an item.
    pub separator: bool,
}

impl Choice {
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self { label: label.into(), icon: None, selected: false, checked: false, disabled: false, shortcut: None, separator: false }
    }

    /// A line between two groups of a menu's items.
    pub fn separator() -> Self {
        Self { separator: true, ..Self::new("") }
    }

    pub fn icon(mut self, icon: L) -> Self {
        self.icon = Some(icon);
        self
    }

    pub fn checked(mut self, checked: bool) -> Self {
        self.checked = checked;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn shortcut(mut self, keys: impl Into<SharedString>) -> Self {
        self.shortcut = Some(keys.into());
        self
    }

    pub(super) fn can_choose(&self) -> bool {
        !self.separator && !self.disabled
    }
}

/// Where a key moves the highlighted row of an open list: the arrows to the next row that can be chosen, Home and End
/// to the first and the last such row; letters to the next row whose label starts with them. Pure.
fn popup_key(choices: &[Choice], current: usize, key: &str, typed: Option<&str>) -> Option<usize> {
    let open: Vec<usize> = (0..choices.len()).filter(|&i| choices[i].can_choose()).collect();
    let (first, last) = (*open.first()?, *open.last()?);
    match key {
        "down" => open.iter().copied().find(|&i| i > current).or(Some(current.clamp(first, last))),
        "up" => open.iter().rev().copied().find(|&i| i < current).or(Some(current.clamp(first, last))),
        "home" | "pageup" => Some(first),
        "end" | "pagedown" => Some(last),
        _ => {
            let letter = typed.filter(|t| t.chars().count() == 1 && !t.trim().is_empty())?.to_lowercase();
            let n = choices.len();
            (1..=n).map(|k| (current + k) % n).find(|&i| choices[i].can_choose() && choices[i].label.to_lowercase().starts_with(&letter))
        }
    }
}

fn open_popup(key: &SharedString, at: usize, cx: &mut App) {
    let u = ui(cx);
    u.popup = Some(key.clone());
    u.popup_cursor = at;
}

/// `face`, which opens a list of `choices` under it when pressed. The list is drawn over everything else in the window
/// (deferred) and never leaves it (anchored); a press outside, Escape or a choice closes it. The focus stays on the face,
/// which takes the keys of the open list. `start` is the row highlighted when it opens.
#[allow(clippy::too_many_arguments)]
pub(super) fn with_popup(id: &'static str, p: &Palette, face: Div, menu: bool, start: usize, choices: Vec<Choice>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let key: SharedString = id.into();
    let open = ui(cx).popup.as_ref() == Some(&key);
    let cursor = ui(cx).popup_cursor;
    let (pressed, ring) = (p.pressed, focus_ring(p));
    let pick = Rc::new(pick);
    let choices = Rc::new(choices);
    let (click_key, click_pick, click_choices) = (key.clone(), pick.clone(), choices.clone());
    let (key_key, key_choices) = (key.clone(), choices.clone());
    let face = face
        .id(id)
        .role(if menu { Role::Button } else { Role::ComboBox })
        .aria_expanded(open)
        .cursor_pointer()
        .tab_index(0)
        .hover(move |s| s.bg(pressed))
        .focus_visible(move |s| s.border_color(ring))
        .on_click(move |e, window, cx| {
            let u = ui(cx);
            let was_open = u.popup.as_ref() == Some(&click_key);
            let at = u.popup_cursor;
            if was_open && e.is_keyboard() {
                // Enter or Space in an open list chooses the highlighted row
                ui(cx).popup = None;
                if click_choices.get(at).is_some_and(Choice::can_choose) {
                    click_pick(at, window, cx);
                }
            } else if was_open {
                ui(cx).popup = None;
            } else {
                open_popup(&click_key, start, cx);
            }
            window.refresh();
        })
        .on_key_down(move |ev: &KeyDownEvent, window, cx| {
            let k = &ev.keystroke;
            let is_open = ui(cx).popup.as_ref() == Some(&key_key);
            if !is_open {
                if k.modifiers.alt && k.key == "down" {
                    open_popup(&key_key, start, cx);
                    window.refresh();
                    cx.stop_propagation();
                }
                return;
            }
            let at = ui(cx).popup_cursor;
            if let Some(to) = popup_key(&key_choices, at, k.key.as_str(), k.key_char.as_deref().filter(|_| !k.modifiers.control && !k.modifiers.alt)) {
                ui(cx).popup_cursor = to;
                window.refresh();
                cx.stop_propagation();
            }
        });
    let mut root = div().relative().child(face);
    if open {
        let (hover, accent) = (p.hover, p.accent);
        let ticks = choices.iter().any(|c| c.checked);
        let rows = choices.iter().cloned().enumerate().map(|(i, c)| {
            if c.separator {
                return div().h(px(1.)).mx_1().my_1().bg(p.divider).into_any_element();
            }
            let pick = pick.clone();
            let enabled = !c.disabled;
            h_flex()
                .id((id, i))
                .role(match (menu, ticks) {
                    (false, _) => Role::ListBoxOption,
                    (true, true) => Role::MenuItemCheckBox,
                    (true, false) => Role::MenuItem,
                })
                .aria_label(c.label.clone())
                .aria_selected(i == cursor)
                .when(menu && ticks, |d| d.aria_toggled(if c.checked { Toggled::True } else { Toggled::False }))
                .relative()
                .h(theme::ROW_H)
                .px_3()
                .gap_2()
                .items_center()
                .rounded(theme::RADIUS_SM)
                .text_sm()
                .when(!enabled, |d| d.text_color(p.text_tertiary))
                .when(enabled, |d| d.cursor_pointer().hover(move |s| s.bg(hover)))
                .when(i == cursor && enabled, |d| d.bg(hover))
                .when(c.selected, |d| d.bg(hover).child(div().absolute().left_0().top(px(8.)).bottom(px(8.)).w(px(3.)).rounded_full().bg(accent)))
                // (a menu with ticks keeps their column, ticked or not)
                .when(ticks, |d| d.child(div().w(px(14.)).flex_shrink_0().when(c.checked, |d| d.child(Icon::new(L::Check).size(px(14.)).text_color(p.text)))))
                .children(c.icon.map(|icon| Icon::new(icon).size(px(14.)).text_color(if enabled { p.text_secondary } else { p.text_tertiary })))
                .child(div().flex_1().child(c.label))
                .children(c.shortcut.map(|keys| div().pl_4().text_xs().text_color(p.text_tertiary).child(keys)))
                .when(enabled, |d| {
                    d.on_click(move |_, window, cx| {
                        ui(cx).popup = None;
                        pick(i, window, cx);
                        window.refresh();
                    })
                })
                .into_any_element()
        });
        let list = v_flex()
            .id((id, usize::MAX))
            .role(if menu { Role::Menu } else { Role::ListBox })
            .occlude()
            .min_w(px(180.))
            // (a long list, such as the installed fonts, scrolls)
            .max_h(px(320.))
            .overflow_y_scroll()
            .p_1()
            .gap_0p5()
            .rounded(theme::RADIUS)
            .bg(p.popup_fill())
            .border_1()
            .border_color(p.border)
            .shadow_lg()
            .text_color(p.text)
            .children(rows)
            .on_mouse_down_out(|_, window, cx| {
                ui(cx).popup = None;
                window.refresh();
            });
        root = root.child(div().absolute().top(px(36.)).left_0().child(deferred(anchored().snap_to_window_with_margin(px(8.)).child(list)).with_priority(1)));
    }
    root.into_any_element()
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{Choice, popup_key};

    #[test]
    fn the_keys_of_an_open_menu_pass_over_separators_and_disabled_items() {
        let items = [Choice::new("Copy"), Choice::separator(), Choice::new("Cut").disabled(true), Choice::new("Paste"), Choice::new("Print")];
        assert_eq!(popup_key(&items, 0, "down", None), Some(3));
        assert_eq!(popup_key(&items, 3, "up", None), Some(0));
        assert_eq!(popup_key(&items, 0, "up", None), Some(0), "the first item stays the first");
        assert_eq!(popup_key(&items, 0, "end", None), Some(4));
        assert_eq!(popup_key(&items, 0, "p", Some("p")), Some(3), "a letter goes to the next item that starts with it");
        assert_eq!(popup_key(&items, 3, "p", Some("P")), Some(4));
        assert_eq!(popup_key(&items, 0, "c", Some("c")), Some(0), "Cut cannot be chosen: back round to Copy");
        assert_eq!(popup_key(&items, 0, "escape", None), None);
    }
}
