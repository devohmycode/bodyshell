//! What the app is, what it is built with, and where it keeps its files.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::*;

use crate::app::Shell;
use crate::controls;
use crate::theme::{self, Palette};
use crate::i18n::{tr, tr_with};

pub fn render(_shell: &mut Shell, p: &Palette, _cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let identity = h_flex()
        .w_full()
        .p_5()
        .gap_5()
        .items_center()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.divider)
        .child(div().size(px(56.)).flex_shrink_0().flex().items_center().justify_center().rounded(theme::radius()).rounded_smoothing(theme::smoothing()).bg(p.accent).child(Icon::new(L::Shapes).size(px(28.)).text_color(p.accent_text)))
        .child(
            v_flex()
                .flex_1()
                .min_w_0()
                .gap_1()
                .child(h_flex().gap_2().items_center().child(div().text_lg().font_weight(FontWeight::SEMIBOLD).child(crate::APP_NAME)).child(controls::chip(p, tr_with("Version {version}", &[("version", &env!("CARGO_PKG_VERSION"))]))))
                .child(div().text_sm().text_color(p.text_secondary).child(tr("A trial of the GPUI template on gpui-ce: the Graphite look, a library of themes and frosted glass inside the window."))),
        );
    let settings_dir = crate::settings::app_dir();
    let shown = settings_dir.as_ref().map(|d| d.display().to_string()).unwrap_or_else(|| tr("Not found on this system").into());

    vec![
        controls::page_header(p, tr("About"), tr("The app, what it is made of and where it keeps its files.")),
        identity.into_any_element(),
        controls::section(p, tr("Technology")),
        controls::card(p, L::Component, tr("Rust and gpui-ce"), Some(tr("Edition 2024. GPUI Community Edition draws the interface on the GPU, background blur included.")), controls::chip(p, "gpui-ce 0.3")),
        controls::card(p, L::Blocks, tr("GPUI Kit for gpui-ce"), Some(tr("The gpui-ce organisation's port of GPUI Kit: fields, tooltips, title bar, Lucide icons")), controls::chip(p, "gpui_ce_kit 0.3")),
        controls::card(p, L::Paintbrush, tr("Look and fonts"), Some(tr("Graphite, Bodyshell's own, and a library of themes. Instrument Sans and JetBrains Mono (SIL OFL 1.1). The agent components follow Zeron (MIT).")), controls::chip(p, "OFL, MIT")),
        controls::card(p, L::Settings, tr("Settings and themes"), Some(tr("Taken from rustyfiles, under the MIT licence")), controls::chip(p, "MIT")),
        controls::section(p, tr("Files")),
        controls::card(
            p,
            L::FolderOpen,
            tr("Settings folder"),
            Some(&shown),
            controls::button("about-open-settings", p, tr("Open"), move |_, cx| super::open_folder(settings_dir.clone(), cx)),
        ),
        controls::section(p, tr("Licences")),
        controls::info_bar(p, L::Info, tr("The licence texts are in LICENSE and THIRD_PARTY_NOTICES, beside the installed app and at the root of its project."), false),
    ]
}
