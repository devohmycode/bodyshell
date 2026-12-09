//! The drop-down menu: a button that opens a menu of actions, in a glass popup under it.

use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex};
use gpui_kit::*;

use super::common::MenuRun;
use super::context_menu::{MenuItem, tidy};
use super::popup::{Pick, PopKind, PopRow, with_popup};
use crate::theme::{self, Palette};

/// One row of a dropdown list or a menu.
#[derive(Clone)]
pub struct Choice {
    pub label: SharedString,
    pub icon: Option<L>,
    pub selected: bool,
}

impl Choice {
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self { label: label.into(), icon: None, selected: false }
    }

    pub fn icon(mut self, icon: L) -> Self {
        self.icon = Some(icon);
        self
    }
}

/// The face of a button that opens a menu.
fn menu_face(p: &Palette, label: SharedString) -> Div {
    h_flex()
        .h(px(32.))
        .px_3()
        .gap_2()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.secondary_bg)
        .border_1()
        .border_color(transparent_black())
        .text_sm()
        .font_weight(FontWeight::MEDIUM)
        .child(label)
        .child(Icon::new(L::ChevronDown).size(px(14.)).text_color(p.text_secondary))
}

/// A button that opens a menu of actions.
pub fn menu_button(id: &'static str, p: &Palette, label: impl Into<SharedString>, items: Vec<Choice>, pick: impl Fn(usize, &mut Window, &mut App) + 'static, cx: &mut App) -> AnyElement {
    let (label, rows): (SharedString, _) = (label.into(), items.into_iter().map(|c| PopRow::of(c.label, c.icon, c.selected)).collect());
    with_popup(id, p, menu_face(p, label.clone()), label, PopKind::Menu, rows, None, Rc::new(pick), cx)
}

/// A button that opens a menu of [`MenuItem`]s: actions with their icon, their keys, ticked or disabled, and lines
/// between groups. The arrows move in it (past the lines and the disabled rows), Enter chooses, Escape closes it; the
/// focus stays on the button all along.
pub fn dropdown_menu(id: &'static str, p: &Palette, label: impl Into<SharedString>, items: Vec<MenuItem>, cx: &mut App) -> AnyElement {
    let items = tidy(items);
    let mut runs: Vec<Option<MenuRun>> = Vec::with_capacity(items.len());
    let rows = items
        .into_iter()
        .map(|item| match item {
            MenuItem::Separator => {
                runs.push(None);
                PopRow { line: true, ..PopRow::of(SharedString::default(), None, false) }
            }
            MenuItem::Action { label, icon, keys, checked, danger, disabled, run } => {
                runs.push(Some(run));
                PopRow { keys, danger, disabled, ..PopRow::of(label, icon, checked) }
            }
        })
        .collect();
    let pick: Pick = Rc::new(move |i, window, cx| {
        if let Some(Some(run)) = runs.get(i) {
            run(window, cx);
        }
    });
    let label: SharedString = label.into();
    with_popup(id, p, menu_face(p, label.clone()), label, PopKind::Menu, rows, None, pick, cx)
}
