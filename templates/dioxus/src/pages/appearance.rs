//! The Appearance page: theme, accent colour, frosted veil and language, applied at once and saved in
//! `settings.toml`; the settings folder; and a way back to the default appearance.

use dioxus::prelude::*;

use crate::components::{Button, Choice, Dialog, IconName, PageHeader, Slider, SettingCard, Swatches, Switch, TextField, ToastKind, notify};
use crate::i18n::{Lang, tr};
use crate::settings::{self, SETTINGS, ThemePref, VEIL_MAX};
use crate::theme::{ACCENTS, normalize_hex};

/// The swatch of the theme's own accent (an empty `accent_color`).
const THEME_ACCENT: &str = "theme";

#[component]
pub fn Appearance() -> Element {
    let s = SETTINGS.read().clone();
    let mut confirm_restore = use_signal(|| false);
    // the free colour as it is typed, before it is a colour
    let mut typed = use_signal(|| if ACCENTS.iter().any(|(hex, _)| *hex == s.accent_color) { String::new() } else { s.accent_color.clone() });
    let typed_now = typed();
    let typed_invalid = !typed_now.trim().is_empty() && normalize_hex(&typed_now).is_none();

    let themes: Vec<(String, String)> = ThemePref::ALL.iter().map(|t| (t.key().to_string(), t.label().to_string())).collect();
    let languages: Vec<(String, String)> = Lang::ALL.iter().map(|(l, name)| (l.key().to_string(), name.to_string())).collect();
    let mut swatches: Vec<(String, String, String)> = vec![(THEME_ACCENT.to_string(), tr("The theme's own").to_string(), String::new())];
    swatches.extend(ACCENTS.iter().map(|(hex, name)| (hex.to_string(), tr(name).to_string(), hex.to_string())));
    let chosen_swatch = if s.accent_color.is_empty() { THEME_ACCENT.to_string() } else { s.accent_color.clone() };
    let folder = settings::dir().map(|d| d.display().to_string()).unwrap_or_default();

    rsx! {
        div { class: "page",
            PageHeader { title: tr("Appearance"), subtitle: tr("Every change applies at once and is kept for the next launch.") }
            SettingCard {
                icon: IconName::Contrast,
                title: tr("Application theme"),
                description: tr("Light, dark, or the system's choice"),
                Choice {
                    name: "theme",
                    label: tr("Application theme"),
                    options: themes,
                    selected: s.theme.key(),
                    onchange: move |key: String| {
                        if let Some(theme) = ThemePref::ALL.into_iter().find(|t| t.key() == key) {
                            settings::update(|s| s.theme = theme);
                        }
                    },
                }
            }
            SettingCard {
                icon: IconName::Droplet,
                title: tr("Accent colour"),
                description: tr("Buttons, switches, the chosen item and the focus ring"),
                below: rsx! {
                    Swatches {
                        name: "accent",
                        label: tr("Suggested colours"),
                        options: swatches,
                        selected: chosen_swatch,
                        onchange: move |value: String| {
                            typed.set(String::new());
                            settings::update(|s| s.accent_color = if value == THEME_ACCENT { String::new() } else { value });
                        },
                    }
                    TextField {
                        label: tr("Custom colour"),
                        value: typed_now,
                        placeholder: "#RRGGBB",
                        hint: if typed_invalid { tr("As #RRGGBB, for instance #3B6FB6") } else { tr("Any colour, as #RRGGBB") },
                        invalid: typed_invalid,
                        oninput: move |text: String| {
                            if let Some(hex) = normalize_hex(&text) {
                                settings::update(|s| s.accent_color = hex);
                            }
                            typed.set(text);
                        },
                    }
                },
            }
            SettingCard {
                icon: IconName::Layers,
                title: tr("Frosted veil"),
                description: tr("A misty, blurred layer over the whole window, as in the Vue template"),
                below: rsx! {
                    div { class: "card__heading",
                        span { class: "muted", {tr("Strength")} }
                        Slider {
                            label: tr("Strength of the veil"),
                            value: s.veil_strength,
                            max: VEIL_MAX,
                            suffix: " %",
                            disabled: !s.veil,
                            oninput: move |v| settings::preview(|s| s.veil_strength = v),
                            onchange: move |_| settings::commit(),
                        }
                    }
                },
                Switch { label: if s.veil { tr("On") } else { tr("Off") }, checked: s.veil, onchange: move |on| settings::update(|s| s.veil = on) }
            }
            SettingCard {
                icon: IconName::Languages,
                title: tr("Language"),
                description: tr("English or French, for every text of the application"),
                Choice {
                    name: "language",
                    label: tr("Language of the interface"),
                    options: languages,
                    selected: s.language.key(),
                    onchange: move |key: String| {
                        if let Some((lang, _)) = Lang::ALL.into_iter().find(|(l, _)| l.key() == key) {
                            settings::update(|s| s.language = lang);
                        }
                    },
                }
            }
            SettingCard { icon: IconName::Folder, title: tr("Settings folder"), description: folder,
                Button { label: tr("Open the folder"), onclick: move |_| settings::open_dir() }
            }
            SettingCard {
                icon: IconName::Reset,
                title: tr("Restore the default appearance"),
                description: tr("The language and the fold of the pane stay as they are"),
                Button { label: tr("Restore"), onclick: move |_| confirm_restore.set(true) }
            }
            Dialog {
                open: confirm_restore(),
                title: tr("Restore the default appearance?"),
                confirm: tr("Restore"),
                cancel: tr("Cancel"),
                danger: true,
                onconfirm: move |_| {
                    confirm_restore.set(false);
                    typed.set(String::new());
                    settings::update(|s| *s = s.restored());
                    notify(ToastKind::Success, tr("The default appearance is back"));
                },
                oncancel: move |_| confirm_restore.set(false),
                p { {tr("The theme, the accent colour and the frosted veil go back to their defaults.")} }
            }
        }
    }
}
