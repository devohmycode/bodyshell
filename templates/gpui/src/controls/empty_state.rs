//! The empty state: what a page shows while it has nothing yet.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::component::empty::{Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::theme::Palette;

/// What a page shows while it has nothing yet: an icon, a title, a line of text and an optional action.
/// gpui-component's `Empty`.
pub fn empty_state(p: &Palette, icon: L, title: impl Into<SharedString>, text: impl Into<SharedString>, action: Option<AnyElement>) -> AnyElement {
    let header = EmptyHeader::new()
        .media(EmptyMedia::new().child(Icon::new(icon).size(px(20.)).text_color(p.text_secondary)))
        .title(EmptyTitle::new().child(title.into()))
        .description(EmptyDescription::new().child(text.into()));
    Empty::new().w_full().header(header).when_some(action, |e, action| e.content(EmptyContent::new().child(action))).into_any_element()
}
