//! What the app is, what it is built with, and where it keeps its files.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::*;

use crate::app::Shell;
use crate::controls;
use crate::i18n::tr;
use crate::theme::{self, Palette};

pub fn render(_shell: &mut Shell, p: &Palette, _cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let identity = h_flex()
        .w_full()
        .p_5()
        .gap_5()
        .items_center()
        .rounded(theme::RADIUS)
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.border)
        .child(div().size(px(56.)).flex_shrink_0().flex().items_center().justify_center().rounded(theme::RADIUS).bg(p.accent).child(Icon::new(L::Shapes).size(px(28.)).text_color(p.accent_text)))
        .child(
            v_flex()
                .flex_1()
                .min_w_0()
                .gap_1()
                .child(h_flex().gap_2().items_center().child(div().text_lg().font_weight(FontWeight::SEMIBOLD).child(crate::APP_NAME)).child(controls::chip(p, format!("Version {}", env!("CARGO_PKG_VERSION")))))
                .child(div().text_sm().text_color(p.text_secondary).child(tr("A desktop application template: window, theme and appearance settings."))),
        );
    let settings_dir = crate::settings::app_dir();
    let shown = settings_dir.as_ref().map(|d| d.display().to_string()).unwrap_or_else(|| tr("Not found on this system").into());

    vec![
        controls::page_header(p, tr("About"), tr("The application, what it is made of and where it keeps its files.")),
        identity.into_any_element(),
        controls::section(p, tr("Technical stack")),
        controls::card(p, L::Component, tr("Rust and GPUI"), Some(tr("Edition 2024. GPUI draws the interface on the graphics processor.")), controls::chip(p, "gpui-kit 0.12")),
        controls::card(p, L::Shapes, tr("Lucide icons"), Some(tr("Shipped with gpui-kit, under the ISC licence")), controls::chip(p, "ISC")),
        controls::card(p, L::Paintbrush, tr("Theme and settings"), Some(tr("Taken from rustyfiles, under the MIT licence")), controls::chip(p, "MIT")),
        controls::section(p, tr("Files")),
        controls::card(
            p,
            L::FolderOpen,
            tr("Settings folder"),
            Some(&shown),
            controls::button("about-open-settings", p, tr("Open"), move |_, cx| super::open_folder(settings_dir.clone(), cx)),
        ),
        controls::section(p, tr("Licences")),
        controls::info_bar(p, L::Info, tr("The text of the licences is in LICENSE and THIRD_PARTY_NOTICES.md, at the root of the project."), false),
    ]
}
