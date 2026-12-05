//! Settings > Appearance: the theme, the accent colour, the window's material, animations, the font and its size, and
//! the theme folder. Every control writes to the settings (`settings::update`), which applies and saves them.
//!
//! The settings and their choices come from rustyfiles (`rf-app/src/settings_view.rs`, MIT).

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::accent;
use crate::app::{Shell, act};
use crate::controls::{self, ButtonKind};
use crate::i18n::{Lang, tr, tr_key, tr_with};
use crate::settings::{self, AnimPref, BackdropPref, FONT_SCALES, Settings, ThemePref};
use crate::theme::{self, Palette};
use crate::themes;

/// The accent colours offered beside the system's own (Windows 11's palette).
pub const ACCENT_CHOICES: [(u32, &str); 9] = [
    (0x0078D4, tr_key("Blue")),
    (0x8764B8, tr_key("Purple")),
    (0xE3008C, tr_key("Magenta")),
    (0xE81123, tr_key("Red")),
    (0xF7630C, tr_key("Orange")),
    (0xFFB900, tr_key("Yellow")),
    (0x107C10, tr_key("Green")),
    (0x00B7C3, tr_key("Turquoise")),
    (0x69797E, tr_key("Grey")),
];

const THEMES: [(ThemePref, &str); 4] = [(ThemePref::System, tr_key("Follow the system")), (ThemePref::Light, tr_key("Light")), (ThemePref::Dark, tr_key("Dark")), (ThemePref::Black, tr_key("Black (OLED)"))];
const BACKDROPS: [(BackdropPref, &str); 4] = [(BackdropPref::Mica, "Mica"), (BackdropPref::MicaAlt, "Mica Alt"), (BackdropPref::Acrylic, tr_key("Acrylic")), (BackdropPref::Solid, tr_key("Solid"))];
const ANIMATIONS: [(AnimPref, &str); 3] = [(AnimPref::System, tr_key("Follow the system")), (AnimPref::On, tr_key("Enabled")), (AnimPref::Off, tr_key("Disabled"))];

/// The choices' names, in the language of the interface (a name with no translation, like Mica, stays as it is).
fn labels<T>(choices: &[(T, &'static str)]) -> Vec<SharedString> {
    choices.iter().map(|(_, label)| SharedString::from(tr(*label))).collect()
}

/// The round swatches of the accent colours; the one in use wears a ring.
fn swatches(p: &Palette, current: Option<u32>, cx: &mut App) -> AnyElement {
    let (ring, accent) = (p.text, p.accent);
    let mut swatches = Vec::new();
    for (i, (color, name)) in ACCENT_CHOICES.iter().enumerate() {
        let color = *color;
        let selected = current == Some(color);
        let swatch = controls::with_tooltip(div().id(("accent-swatch", i)), tr(*name), cx)
            .size(px(28.))
            .flex()
            .items_center()
            .justify_center()
            .rounded_full()
            .border_2()
            .border_color(if selected { ring } else { transparent_black() })
            .cursor_pointer()
            .focus_visible(move |s| s.border_color(accent))
            .child(div().size(px(20.)).rounded_full().bg(theme::hex(color)))
            .on_click(move |_, _, cx| settings::update(cx, |s| s.accent_color = accent::to_hex(color)));
        swatches.push(swatch);
    }
    h_flex().flex_wrap().gap_2().children(swatches).into_any_element()
}

/// The palette's colours by their names in `theme.toml`, as small labelled swatches.
fn tokens(p: &Palette) -> AnyElement {
    h_flex()
        .flex_wrap()
        .px_4()
        .py_3()
        .gap_x_4()
        .gap_y_2()
        .children(themes::COLOR_KEYS.iter().filter_map(|key| {
            let color = themes::color_of(p, key)?;
            Some(
                h_flex()
                    .w(px(180.))
                    .gap_2()
                    .items_center()
                    .child(div().size(px(18.)).flex_shrink_0().rounded(px(4.)).border_1().border_color(p.border).bg(color))
                    .child(div().text_xs().text_color(p.text_secondary).child(*key)),
            )
        }))
        .into_any_element()
}

pub fn render(shell: &mut Shell, p: &Palette, _window: &mut Window, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let s = settings::get(cx).clone();
    let materials = settings::materials_available();

    // ---- theme
    let theme_at = THEMES.iter().position(|(t, _)| *t == s.theme).unwrap_or(0);
    let theme_card = controls::card(
        p,
        L::SunMoon,
        tr("Application theme"),
        Some(tr("Light, dark, or pure black for OLED screens")),
        controls::dropdown("set-theme", p, theme_at, labels(&THEMES), |i, _, cx| settings::update(cx, |s| s.theme = THEMES[i].0), cx),
    );

    // ---- accent colour
    let follows_system = s.accent_color.is_empty();
    let system_word = if cfg!(windows) { tr("Use the Windows colour") } else { tr("Use the default colour") };
    let current = accent::override_color();
    let preview = h_flex()
        .gap_2()
        .items_center()
        .child(div().text_sm().text_color(p.text_secondary).child(if follows_system { tr("System").to_string() } else { s.accent_color.clone() }))
        .child(div().size(px(20.)).rounded_full().border_1().border_color(p.border).bg(p.accent))
        .into_any_element();
    let hex_field = shell.hex_input.clone();
    let apply_hex = act(cx, |this, cx| this.apply_hex(cx));
    let accent_card = controls::expander(
        "set-accent",
        p,
        L::Droplet,
        tr("Accent colour"),
        Some(tr("The colour of the main buttons, of selections and of switches")),
        Some(preview),
        |cx| {
            vec![
                controls::sub(
                    p,
                    system_word,
                    Some(tr("Follows the colour chosen in the system's settings")),
                    controls::switch("set-accent-system", p, follows_system, move |_, cx| {
                        // off: the colour in use becomes the app's own, to be changed below
                        let own = if follows_system { accent::to_hex(accent::color()) } else { String::new() };
                        settings::update(cx, |s| s.accent_color = own.clone());
                    }),
                ),
                controls::sub(p, tr("Suggested colours"), None, swatches(p, current, cx)),
                controls::sub(
                    p,
                    tr("Custom colour"),
                    Some(tr("As #RRGGBB, then Enter")),
                    h_flex().gap_2().items_center().child(div().w(px(130.)).child(controls::text_field(p, &hex_field))).child(controls::button("set-accent-apply", p, tr("Apply"), apply_hex)).into_any_element(),
                ),
            ]
        },
        cx,
    );

    // ---- window material
    let black = s.theme == ThemePref::Black;
    let backdrop_card = if !materials {
        controls::card(p, L::Layers, tr("Window material"), Some(tr("Mica and Acrylic need Windows 11 22H2 or later: the window is solid here")), controls::disabled_button(p, tr("Solid")))
    } else if black {
        controls::card(p, L::Layers, tr("Window material"), Some(tr("The black theme is always solid: nothing must show through")), controls::disabled_button(p, tr("Solid")))
    } else {
        let at = BACKDROPS.iter().position(|(b, _)| *b == s.backdrop).unwrap_or(0);
        controls::card(
            p,
            L::Layers,
            tr("Window material"),
            Some(tr("What shows through the window: the wallpaper (Mica), what is under it (Acrylic), or nothing (Solid)")),
            controls::dropdown("set-backdrop", p, at, labels(&BACKDROPS), |i, _, cx| settings::update(cx, |s| s.backdrop = BACKDROPS[i].0), cx),
        )
    };

    // ---- animations
    let anim_at = ANIMATIONS.iter().position(|(a, _)| *a == s.animations).unwrap_or(0);
    let anim_card = controls::card(
        p,
        L::Sparkles,
        tr("Animations"),
        Some(tr("The pane that folds, the page that comes in. The system has its own setting, followed by default.")),
        controls::dropdown("set-animations", p, anim_at, labels(&ANIMATIONS), |i, _, cx| settings::update(cx, |s| s.animations = ANIMATIONS[i].0), cx),
    );

    // ---- language
    let lang_at = Lang::ALL.iter().position(|(l, _)| *l == s.language).unwrap_or(0);
    let language_card = controls::card(
        p,
        L::Languages,
        tr("Language of the interface"),
        Some(tr("English or French, for every text of the application")),
        controls::dropdown("set-language", p, lang_at, Lang::ALL.iter().map(|(_, name)| SharedString::from(*name)).collect(), |i, _, cx| settings::update(cx, |s| s.language = Lang::ALL[i].0), cx),
    );

    // ---- text
    let mut font_labels: Vec<SharedString> = vec![tr("System font").into()];
    font_labels.extend(shell.fonts.iter().cloned());
    let font_at = s.font.as_ref().and_then(|f| shell.fonts.iter().position(|name| name.as_ref() == f.as_str())).map_or(0, |i| i + 1);
    let fonts = shell.fonts.clone();
    let font_card = controls::card(
        p,
        L::Type,
        tr("Font"),
        Some(tr("A font installed on this PC, for the whole interface")),
        controls::dropdown("set-font", p, font_at, font_labels, move |i, _, cx| {
            let font = i.checked_sub(1).and_then(|i| fonts.get(i)).map(|f| f.to_string());
            settings::update(cx, |s| s.font = font.clone());
        }, cx),
    );
    let scale_at = FONT_SCALES.iter().position(|(percent, _)| *percent == s.font_scale).unwrap_or(2);
    let scale_card = controls::card(
        p,
        L::ALargeSmall,
        tr("Text size"),
        Some(tr("Makes the text, and the spacing that follows it, larger or smaller")),
        controls::dropdown("set-font-scale", p, scale_at, FONT_SCALES.iter().map(|(percent, name)| SharedString::from(tr_with("{name} ({percent}%)", &[("name", &tr(*name)), ("percent", percent)]))).collect(), |i, _, cx| {
            settings::update(cx, |s| s.font_scale = FONT_SCALES[i].0)
        }, cx),
    );

    // ---- theme folder
    let folders = themes::list();
    let mut folder_labels: Vec<SharedString> = vec![tr("None").into()];
    folder_labels.extend(folders.iter().map(|f| SharedString::from(f.clone())));
    let folder_at = folders.iter().position(|f| *f == s.theme_folder).map_or(0, |i| i + 1);
    let folder_card = controls::expander(
        "set-theme-folder",
        p,
        L::SwatchBook,
        tr("Theme folder"),
        Some(tr("Your own colours over the palette, in a theme.toml file")),
        Some(controls::dropdown("set-theme-folder-list", p, folder_at, folder_labels, move |i, _, cx| {
            let folder = i.checked_sub(1).and_then(|i| folders.get(i)).cloned().unwrap_or_default();
            settings::update(cx, |s| s.theme_folder = folder.clone());
        }, cx)),
        |_| {
            vec![
                controls::sub(
                    p,
                    tr("Themes folder"),
                    Some(tr("Each subfolder is a theme. docs/themes.md gives an example.")),
                    h_flex()
                        .gap_2()
                        .child(controls::button_of("set-theme-open", p, ButtonKind::Standard, Some(L::FolderOpen), tr("Open"), |_, cx| super::open_folder(themes::dir(), cx)))
                        .child(controls::button_of("set-theme-reload", p, ButtonKind::Standard, Some(L::RotateCcw), tr("Reload"), |_, cx| {
                            // the files were edited: read them again, then redraw (the list of folders with it)
                            themes::reload();
                            cx.refresh_windows();
                        }))
                        .into_any_element(),
                ),
            ]
        },
        cx,
    );
    let tokens_card = controls::expander("set-tokens", p, L::PaintBucket, tr("Palette colours"), Some(tr("The names to use in theme.toml, with their current colour")), None, |_| vec![tokens(p)], cx);

    // ---- reset
    let reset_card = controls::card(
        p,
        L::RotateCcw,
        tr("Restore the default appearance"),
        Some(tr("Theme, colour, material, animations, font and text size")),
        controls::button("set-reset", p, tr("Restore"), |_, cx| {
            // (the fold of the navigation pane and the language are not appearance settings: they stay)
            settings::update(cx, |s| *s = Settings { sidebar_collapsed: s.sidebar_collapsed, language: s.language, ..Default::default() })
        }),
    );

    let sample = v_flex()
        .w_full()
        .p_4()
        .gap_2()
        .rounded(theme::RADIUS)
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.border)
        .child(div().text_xs().text_color(p.text_tertiary).child(tr("Preview")))
        .child(div().text_lg().font_weight(FontWeight::SEMIBOLD).child(tr("The quick brown fox jumps over the lazy dog")))
        .child(div().text_sm().text_color(p.text_secondary).child(tr("Secondary text, on a card of the content layer.")))
        .child(
            h_flex()
                .gap_2()
                .items_center()
                .child(controls::button_of("sample-accent", p, ButtonKind::Accent, Some(L::Check), tr("Main action"), |_, _| {}))
                .child(controls::button("sample-standard", p, tr("Secondary action"), |_, _| {}))
                .child(controls::badge(p, tr("Accent")))
                .when(!p.dark, |d| d.child(Icon::new(L::Sun).size(px(16.)).text_color(p.text_secondary)))
                .when(p.dark, |d| d.child(Icon::new(L::Moon).size(px(16.)).text_color(p.text_secondary))),
        );

    vec![
        controls::page_header(p, tr("Appearance"), tr("These settings apply at once and are kept from one session to the next.")),
        sample.into_any_element(),
        controls::section(p, tr("Theme and colours")),
        theme_card,
        accent_card,
        controls::section(p, tr("Window")),
        backdrop_card,
        anim_card,
        controls::section(p, tr("Text")),
        font_card,
        scale_card,
        controls::section(p, tr("Language")),
        language_card,
        controls::section(p, tr("Custom theme")),
        folder_card,
        tokens_card,
        controls::section(p, tr("Back to defaults")),
        reset_card,
    ]
}
