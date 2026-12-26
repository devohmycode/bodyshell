//! AI agents > Artifacts: the documents, slides, mock-ups, dashboards and code that you and the agents make, as in
//! Claude's desktop app. The gallery ([`gallery`]) lists them, makes new ones from six kinds, searches and filters
//! them; the editor ([`editor`]) shows one as it reads (an HTML page in the system's web view), its code, or both side
//! by side, with its versions, its attachments, and its export. What it all shows and changes is
//! `crate::artifacts::state`.

mod editor;
mod gallery;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::*;

use crate::ai::{look, provider};
use crate::app::Shell;
use crate::artifacts::Kind;
use crate::theme::{self, Palette};
use crate::i18n::tr;

pub fn render(shell: &mut Shell, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
    if shell.artifacts.current().is_some() { editor::render(shell, p, window, cx) } else { gallery::render(shell, p, window, cx) }
}

/// A handler for an element's event, from a control's.
fn handler<E>(run: impl Fn(&mut Window, &mut App) + 'static) -> impl Fn(&E, &mut Window, &mut App) + 'static {
    move |_, window, cx| run(window, cx)
}

/// Who wrote something: an agent's mark on its tile, or your initial.
fn author(p: &Palette, who: &str, size: f32, colored: bool) -> AnyElement {
    let id = match who {
        "Claude" => Some("claude"),
        "Codex" => Some("codex"),
        _ => None,
    };
    match id {
        Some(id) => provider::tile(p, provider::find(id), size, colored).into_any_element(),
        None => div()
            .size(px(size))
            .flex_shrink_0()
            .rounded_full()
            .bg(p.accent)
            .flex()
            .items_center()
            .justify_center()
            .text_size(px(size * 0.5))
            .font_weight(FontWeight::SEMIBOLD)
            .text_color(p.accent_text)
            .child(tr(crate::artifacts::YOU).chars().next().unwrap_or('Y').to_string())
            .into_any_element(),
    }
}

/// A kind's icon on a square washed with its hue.
fn kind_mark(p: &Palette, kind: Kind, size: f32) -> Div {
    let tone = look::tone(p, kind.hue());
    div()
        .size(px(size))
        .flex_shrink_0()
        .rounded(px((size * 0.26).round()))
        .bg(tone.wash)
        .border_1()
        .border_color(tone.edge)
        .flex()
        .items_center()
        .justify_center()
        .child(Icon::new(kind.icon()).size(px((size * 0.5).round())).text_color(tone.ink))
}

/// A small "Beta" label.
fn beta(p: &Palette) -> Div {
    div()
        .h(px(18.))
        .px(px(6.))
        .flex()
        .flex_shrink_0()
        .items_center()
        .rounded(px(5.))
        .border_1()
        .border_color(p.border)
        .text_size(px(10.))
        .font_weight(FontWeight::MEDIUM)
        .text_color(p.text_secondary)
        .child(tr("Beta"))
}

/// The word at the page's foot (an attachment joined, a version kept, a failure), when there is one.
fn notice(shell: &Shell, p: &Palette) -> Option<AnyElement> {
    let (text, failure) = shell.artifacts.notice.clone()?;
    let tint = if failure { p.danger } else { p.info };
    Some(
        theme::glass(gpui_kit::component::h_flex(), p, theme::Glass::Island)
            .occlude()
            .max_w(px(640.))
            .px_3()
            .py_2()
            .gap_2()
            .items_center()
            .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
            .text_color(p.text)
            .child(crate::controls::toasts_above())
            .child(Icon::new(if failure { L::CircleAlert } else { L::Info }).size(px(15.)).text_color(tint))
            .child(div().text_sm().min_w_0().child(text))
            .into_any_element(),
    )
}
