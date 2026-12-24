//! Themes: colours and shapes over the built-in look, Graphite.
//!
//! A theme is a `theme.toml`, built into the app ([`BUILT_IN`], the library: Verre teinté, Vice City, Nord, Catppuccin,
//! Rosé Pine, Dracula, Gruvbox, Solarized, Tokyo Night, Everforest, Kanagawa, One, Ayu, GitHub, Night Owl, Nightfox,
//! Oxocarbon, from `assets/themes/`) or in a folder of `<settings folder>\themes\`; Settings > Appearance > Theme >
//! Look picks one, and a folder named as a theme of the library takes its place. A `theme.toml` holds
//! a `[dark]` and a `[light]` table (one is enough; a `[black]` one goes over `[dark]` for the OLED
//! theme), each key a colour of the palette (`accent`, `text`, `window_bg` ...: [`COLOR_KEYS`]) and each value
//! `#RRGGBB` or `#RRGGBBAA`; and a `[style]` table for the fonts,
//! the shapes and the details ([`STYLE_KEYS`]: corners, blur, shadows, titles, rows, the navigation pane ...). The
//! user's settings come over both (`theme::StyleOverrides`).
//!
//! Read when the setting changes; a theme that cannot be read is no theme (and says why in the log). `docs/themes.md`
//! has an example. From rustyfiles (`rf-app/src/themes.rs`, MIT), without its icon packs.

use std::path::{Path, PathBuf};
use std::sync::{Arc, RwLock};

use gpui_kit::Hsla;

use crate::theme::{self, Palette, Style, WindowGradient};

/// The palette's colours a theme may set, by their names in `theme.toml`.
pub const COLOR_KEYS: &[&str] = &[
    "window_bg", "window_opaque", "titlebar_bg", "sidebar_bg", "content_bg", "card_bg", "bar_bg", "tile_bg", "tile_hover", "border", "divider", "text",
    "text_secondary", "text_tertiary", "accent", "accent_text", "hover", "pressed", "selection", "selection_border", "tab_active",
    "danger", "info", "success", "warning", "primary_bg", "primary_text", "secondary_bg", "secondary_hover", "destructive_bg", "field_bg", "field_edge",
    "switch_track", "menu_tint", "island_tint", "scrim", "shadow", "island_shadow",
];

/// The keys of a theme's `[style]` table.
pub const STYLE_KEYS: &[&str] = &[
    "theme", "backdrop", "window_tint", "glass", "card_glass", "animations", "font_scale", "provider_colors", "prompt_frost",
    "font", "mono", "radius", "radius_small", "radius_dialog", "smoothing", "page_card", "sheen", "blur_menu", "blur_island",
    "menu_depth", "island_depth", "title_font", "title_size", "title_weight", "title_tracking", "nav_selected", "accent_button",
    "row_height", "titlebar_height", "sidebar_width", "page_padding",
];

#[derive(Default, Debug)]
pub struct Theme {
    pub name: String,
    dark: Vec<(String, Hsla)>,
    light: Vec<(String, Hsla)>,
    /// Over `dark`, for the pure black theme.
    black: Vec<(String, Hsla)>,
    dark_gradient: Option<WindowGradient>,
    light_gradient: Option<WindowGradient>,
    style: Style,
}

static CURRENT: RwLock<Option<Arc<Theme>>> = RwLock::new(None);

/// The library: the themes built into the app, by name, with their `theme.toml`.
pub const BUILT_IN: &[(&str, &str)] = &[
    ("Verre teinté", include_str!("../assets/themes/tinted-glass.toml")),
    ("Vice City", include_str!("../assets/themes/vice-city.toml")),
    ("Nord", include_str!("../assets/themes/nord.toml")),
    ("Catppuccin", include_str!("../assets/themes/catppuccin.toml")),
    ("Rosé Pine", include_str!("../assets/themes/rose-pine.toml")),
    ("Dracula", include_str!("../assets/themes/dracula.toml")),
    ("Gruvbox", include_str!("../assets/themes/gruvbox.toml")),
    ("Solarized", include_str!("../assets/themes/solarized.toml")),
    ("Tokyo Night", include_str!("../assets/themes/tokyo-night.toml")),
    ("Everforest", include_str!("../assets/themes/everforest.toml")),
    ("Kanagawa", include_str!("../assets/themes/kanagawa.toml")),
    ("One", include_str!("../assets/themes/one.toml")),
    ("Ayu", include_str!("../assets/themes/ayu.toml")),
    ("GitHub", include_str!("../assets/themes/github.toml")),
    ("Night Owl", include_str!("../assets/themes/night-owl.toml")),
    ("Nightfox", include_str!("../assets/themes/nightfox.toml")),
    ("Oxocarbon", include_str!("../assets/themes/oxocarbon.toml")),
];

/// The colours a theme does not lay over an accent the user chose (Appearance > Theme > Accent colour): the palette
/// works them out from that colour.
const ACCENT_KEYS: &[&str] = &["accent", "accent_text", "primary_bg", "primary_text", "selection", "selection_border"];

/// `<settings folder>\themes`.
pub fn dir() -> Option<PathBuf> {
    crate::settings::app_dir().map(|d| d.join("themes"))
}

/// Every theme that can be chosen, by name: the library's, then the user's folders that do not take the place of one.
pub fn choices() -> Vec<String> {
    let mut v: Vec<String> = BUILT_IN.iter().map(|(name, _)| name.to_string()).collect();
    v.extend(list().into_iter().filter(|f| !BUILT_IN.iter().any(|(name, _)| name == f)));
    v
}

/// The theme folders there, by name.
pub fn list() -> Vec<String> {
    let Some(d) = dir() else { return Vec::new() };
    let mut v: Vec<String> = std::fs::read_dir(d)
        .into_iter()
        .flatten()
        .flatten()
        .filter(|e| e.file_type().is_ok_and(|t| t.is_dir()))
        .map(|e| e.file_name().to_string_lossy().into_owned())
        .collect();
    v.sort_by_key(|s| s.to_lowercase());
    v
}

/// The theme in use (`""`: none). Called when the settings change.
pub fn set(name: &str) {
    let now = CURRENT.read().ok().and_then(|c| c.as_ref().map(|t| t.name.clone())).unwrap_or_default();
    if now == name && !name.is_empty() {
        return;
    }
    let theme = (!name.is_empty()).then(|| find(name)).flatten().map(Arc::new);
    theme::set_style(theme.as_ref().map(|t| t.style.clone()).unwrap_or_default());
    if let Ok(mut c) = CURRENT.write() {
        *c = theme;
    }
}

/// Reads the theme in use again, after its files were edited.
pub fn reload() {
    let name = CURRENT.read().ok().and_then(|c| c.as_ref().map(|t| t.name.clone())).unwrap_or_default();
    if name.is_empty() {
        return;
    }
    if let Ok(mut c) = CURRENT.write() {
        *c = None;
    }
    set(&name);
}

fn current() -> Option<Arc<Theme>> {
    CURRENT.read().ok()?.clone()
}

/// The theme of that name: the user's folder if there is one with a `theme.toml`, else the library's.
fn find(name: &str) -> Option<Theme> {
    let folder = dir().map(|d| d.join(name)).filter(|f| f.join("theme.toml").is_file());
    match folder {
        Some(folder) => Some(load(&folder, name)),
        None => BUILT_IN.iter().find(|(n, _)| *n == name).map(|(_, text)| from_text(text, name)),
    }
}

/// Reads a theme folder. Colours and shapes that cannot be read are left out and logged.
pub fn load(folder: &Path, name: &str) -> Theme {
    match std::fs::read_to_string(folder.join("theme.toml")) {
        Ok(text) => from_text(&text, name),
        Err(_) => Theme { name: name.to_string(), ..Default::default() },
    }
}

/// Reads a `theme.toml`. Colours and shapes that cannot be read are left out and logged.
fn from_text(text: &str, name: &str) -> Theme {
    let mut t = Theme { name: name.to_string(), ..Default::default() };
    match parse_colors(text) {
        Ok(Colors { dark, light, black }) => (t.dark, t.light, t.black) = (dark, light, black),
        Err(e) => log::warn!("theme {name}: theme.toml: {e}"),
    }
    if let Ok((dg, lg)) = parse_gradients(text) {
        t.dark_gradient = dg;
        t.light_gradient = lg;
    }
    if let Ok(style) = parse_style(text) {
        t.style = style;
    }
    t
}

/// The `[style]` of a `theme.toml` over the built-in style: what it leaves out, or cannot be read, stays as built in.
/// Pure.
pub fn parse_style(text: &str) -> Result<Style, String> {
    let table: toml::Table = text.parse().map_err(|e: toml::de::Error| e.to_string())?;
    let mut style = Style::default();
    let Some(toml::Value::Table(t)) = table.get("style") else { return Ok(style) };
    let number = |v: &toml::Value| v.as_float().or_else(|| v.as_integer().map(|i| i as f64)).map(|n| n as f32);
    let within = |v: &toml::Value, range: std::ops::RangeInclusive<f32>| number(v).filter(|n| range.contains(n));
    let text = |v: &toml::Value| v.as_str().map(str::trim).filter(|f| !f.is_empty()).map(str::to_string);
    let depth = |v: &toml::Value| -> Option<theme::Depth> {
        let a = v.as_array().filter(|a| a.len() == 3)?;
        let n: Vec<f32> = a.iter().filter_map(|x| within(x, theme::bounds::DEPTH)).collect();
        (n.len() == 3 && n[1] >= 0.).then(|| theme::Depth(n[0], n[1], n[2]))
    };
    for (k, v) in t {
        use theme::bounds as b;
        let ok = match k.as_str() {
            "theme" => match v.as_str() {
                Some("system") => Some(theme::ThemePref::System),
                Some("light") => Some(theme::ThemePref::Light),
                Some("dark") => Some(theme::ThemePref::Dark),
                Some("black") => Some(theme::ThemePref::Black),
                _ => None,
            }
            .map(|x| style.theme = x)
            .is_some(),
            "backdrop" => match v.as_str() {
                Some("mica") => Some(theme::BackdropPref::Mica),
                Some("micaalt") => Some(theme::BackdropPref::MicaAlt),
                Some("acrylic") => Some(theme::BackdropPref::Acrylic),
                Some("solid") => Some(theme::BackdropPref::Solid),
                _ => None,
            }
            .map(|x| style.backdrop = x)
            .is_some(),
            "window_tint" => within(v, b::WINDOW_TINT).map(|n| style.window_tint = Some(n.round() as u8)).is_some(),
            "glass" => v.as_bool().map(|x| style.glass = x).is_some(),
            "card_glass" => v.as_bool().map(|x| style.card_glass = x).is_some(),
            "animations" => match v.as_str() {
                Some("system") => Some(theme::AnimPref::System),
                Some("on") => Some(theme::AnimPref::On),
                Some("off") => Some(theme::AnimPref::Off),
                _ => None,
            }
            .map(|x| style.animations = x)
            .is_some(),
            "font_scale" => within(v, b::FONT_SCALE).map(|n| style.font_scale = n.round() as u32).is_some(),
            "provider_colors" => v.as_bool().map(|x| style.provider_colors = x).is_some(),
            "prompt_frost" => v.as_bool().map(|x| style.prompt_frost = x).is_some(),
            "font" => text(v).map(|f| style.font = f).is_some(),
            "mono" => text(v).map(|f| style.mono = f).is_some(),
            "radius" => within(v, b::RADIUS).map(|n| style.radius = n).is_some(),
            "radius_small" => within(v, b::RADIUS).map(|n| style.radius_small = n).is_some(),
            "radius_dialog" => within(v, b::RADIUS).map(|n| style.radius_dialog = n).is_some(),
            "smoothing" => within(v, b::SMOOTHING).map(|n| style.smoothing = n).is_some(),
            "page_card" => v.as_bool().map(|x| style.page_card = x).is_some(),
            "sheen" => v.as_bool().map(|x| style.sheen = x).is_some(),
            "blur_menu" => within(v, b::BLUR).map(|n| style.blur_menu = n).is_some(),
            "blur_island" => within(v, b::BLUR).map(|n| style.blur_island = n).is_some(),
            "menu_depth" => depth(v).map(|d| style.menu_depth = d).is_some(),
            "island_depth" => depth(v).map(|d| style.island_depth = d).is_some(),
            "title_font" => text(v).map(|f| style.title_font = f).is_some(),
            "title_size" => within(v, b::TITLE_SIZE).map(|n| style.title_size = n).is_some(),
            "title_weight" => within(v, b::TITLE_WEIGHT).map(|n| style.title_weight = n).is_some(),
            "title_tracking" => within(v, b::TITLE_TRACKING).map(|n| style.title_tracking = n).is_some(),
            "nav_selected" => match v.as_str() {
                Some("accent") => Some(theme::NavSelected::Accent),
                Some("text") => Some(theme::NavSelected::Text),
                _ => None,
            }
            .map(|x| style.nav_selected = x)
            .is_some(),
            "accent_button" => match v.as_str() {
                Some("wash") => Some(theme::AccentButton::Wash),
                Some("solid") => Some(theme::AccentButton::Solid),
                _ => None,
            }
            .map(|x| style.accent_button = x)
            .is_some(),
            "row_height" => within(v, b::ROW_HEIGHT).map(|n| style.row_height = n).is_some(),
            "titlebar_height" => within(v, b::TITLEBAR_HEIGHT).map(|n| style.titlebar_height = n).is_some(),
            "sidebar_width" => within(v, b::SIDEBAR_WIDTH).map(|n| style.sidebar_width = n).is_some(),
            "page_padding" => within(v, b::PAGE_PADDING).map(|n| style.page_padding = n).is_some(),
            _ => false,
        };
        if !STYLE_KEYS.contains(&k.as_str()) {
            log::warn!("theme: style.{k} is no key of [style]");
        } else if !ok {
            log::warn!("theme: style.{k} cannot be read");
        }
    }
    Ok(style)
}

/// The colour tables of a `theme.toml`, each a list of (key, colour).
#[derive(Debug, Default)]
pub struct Colors {
    pub dark: Vec<(String, Hsla)>,
    pub light: Vec<(String, Hsla)>,
    /// Over `dark`, for the pure black theme.
    pub black: Vec<(String, Hsla)>,
}

/// `[dark]`, `[light]` and `[black]` of a `theme.toml`. Pure.
pub fn parse_colors(text: &str) -> Result<Colors, String> {
    let table: toml::Table = text.parse().map_err(|e: toml::de::Error| e.to_string())?;
    let part = |key: &str| -> Vec<(String, Hsla)> {
        let Some(toml::Value::Table(t)) = table.get(key) else { return Vec::new() };
        t.iter()
            .filter(|(k, _)| COLOR_KEYS.contains(&k.as_str()))
            .filter_map(|(k, v)| match v.as_str().and_then(parse_hex) {
                Some(c) => Some((k.clone(), c)),
                None => {
                    log::warn!("theme: {key}.{k} is no #RRGGBB colour");
                    None
                }
            })
            .collect()
    };
    Ok(Colors { dark: part("dark"), light: part("light"), black: part("black") })
}

/// Optional `[gradient]` table of a `theme.toml`: `angle` (0..=360, default 135) and `dark` / `light`
/// arrays of 2 or 3 `#RRGGBB` / `#RRGGBBAA` hex colours. Pure.
pub fn parse_gradients(text: &str) -> Result<(Option<WindowGradient>, Option<WindowGradient>), String> {
    let table: toml::Table = text.parse().map_err(|e: toml::de::Error| e.to_string())?;
    let Some(toml::Value::Table(g)) = table.get("gradient") else {
        return Ok((None, None));
    };
    let angle = g
        .get("angle")
        .and_then(|v| v.as_float().or_else(|| v.as_integer().map(|i| i as f64)))
        .map(|n| (n as f32).rem_euclid(360.))
        .unwrap_or(135.);
    let stops = |key: &str| -> Option<WindowGradient> {
        let arr = g.get(key)?.as_array()?;
        let colors: Vec<Hsla> = arr.iter().filter_map(|v| v.as_str().and_then(parse_hex)).collect();
        match colors.as_slice() {
            [a, b] => {
                let (ra, rb) = (gpui_kit::hsla_to_rgba(*a), gpui_kit::hsla_to_rgba(*b));
                let mid = gpui_kit::rgb_to_hsla(gpui_kit::Rgba::new(
                    (ra.red + rb.red) * 0.5,
                    (ra.green + rb.green) * 0.5,
                    (ra.blue + rb.blue) * 0.5,
                    (a.alpha + b.alpha) * 0.5,
                ));
                Some(WindowGradient { angle, start: *a, mid, end: *b })
            }
            [a, b, c] => Some(WindowGradient { angle, start: *a, mid: *b, end: *c }),
            _ => None,
        }
    };
    Ok((stops("dark"), stops("light")))
}

/// `#RRGGBB` or `#RRGGBBAA`. Pure.
pub fn parse_hex(s: &str) -> Option<Hsla> {
    let h = s.trim().strip_prefix('#')?;
    let v = u32::from_str_radix(h, 16).ok()?;
    match h.len() {
        6 => Some(gpui_kit::rgb_to_hsla(gpui_kit::rgb(v))),
        8 => Some(gpui_kit::rgb_to_hsla(gpui_kit::rgba(v))),
        _ => None,
    }
}

/// Puts the theme's colours over a palette: its dark or light set, as the palette is, and for the pure black theme
/// its black set over the dark one. An accent the user chose keeps its place ([`ACCENT_KEYS`]). The colours too faint to
/// be read, or seen, are raised (`legible.rs`); the others are the theme's author's.
pub fn apply(p: &mut Palette, black: bool) {
    let Some(t) = current() else { return };
    lay(p, &t, black);
    p.make_legible(black);
}

/// The palettes of every theme of the library in the light, the dark and the black, as their authors wrote them, by
/// name, and whether each is the black one.
#[cfg(test)]
pub fn library_palettes() -> Vec<(String, Palette, bool)> {
    let mut all = Vec::new();
    for (name, text) in BUILT_IN {
        let t = from_text(text, name);
        for (mode, mut p, black) in [("light", Palette::light(), false), ("dark", Palette::dark(), false), ("black", Palette::black(), true)] {
            lay(&mut p, &t, black);
            all.push((format!("{name}, {mode}"), p, black));
        }
    }
    all
}

/// Lays a theme's colours over a palette.
fn lay(p: &mut Palette, t: &Theme, black: bool) {
    let sets: Vec<&Vec<(String, Hsla)>> = match (p.dark, black) {
        (false, _) => vec![&t.light],
        (true, false) => vec![&t.dark],
        (true, true) => vec![&t.dark, &t.black],
    };
    let own_accent = crate::accent::override_color().is_some();
    for (k, c) in sets.iter().flat_map(|set| set.iter()) {
        if own_accent && ACCENT_KEYS.contains(&k.as_str()) {
            continue;
        }
        if let Some(slot) = field(p, k) {
            *slot = *c;
        }
    }
    // a window colour with no solid one beside it: the same colour, made solid, where nothing shows through
    let named = |key: &str| sets.iter().any(|set| set.iter().any(|(k, _)| k == key));
    if named("window_bg") && !named("window_opaque") {
        p.window_opaque = Hsla { alpha: 1.0, ..p.window_bg };
    }
    p.bg_gradient = if black {
        None
    } else if p.dark {
        t.dark_gradient
    } else {
        t.light_gradient
    };
}

/// Sets a palette's colour by its name in `theme.toml`; false for a name the palette has not.
pub fn set_color(p: &mut Palette, key: &str, color: Hsla) -> bool {
    match field(p, key) {
        Some(slot) => {
            *slot = color;
            true
        }
        None => false,
    }
}

/// A palette's colour by its name in `theme.toml`.
pub fn color_of(p: &Palette, key: &str) -> Option<Hsla> {
    let mut copy = *p;
    field(&mut copy, key).map(|c| *c)
}

fn field<'a>(p: &'a mut Palette, key: &str) -> Option<&'a mut Hsla> {
    Some(match key {
        "window_bg" => &mut p.window_bg,
        "window_opaque" => &mut p.window_opaque,
        "titlebar_bg" => &mut p.titlebar_bg,
        "sidebar_bg" => &mut p.sidebar_bg,
        "content_bg" => &mut p.content_bg,
        "card_bg" => &mut p.card_bg,
        "bar_bg" => &mut p.bar_bg,
        "tile_bg" => &mut p.tile_bg,
        "tile_hover" => &mut p.tile_hover,
        "border" => &mut p.border,
        "divider" => &mut p.divider,
        "text" => &mut p.text,
        "text_secondary" => &mut p.text_secondary,
        "text_tertiary" => &mut p.text_tertiary,
        "accent" => &mut p.accent,
        "accent_text" => &mut p.accent_text,
        "hover" => &mut p.hover,
        "pressed" => &mut p.pressed,
        "selection" => &mut p.selection,
        "selection_border" => &mut p.selection_border,
        "tab_active" => &mut p.tab_active,
        "info" => &mut p.info,
        "success" => &mut p.success,
        "warning" => &mut p.warning,
        "primary_bg" => &mut p.primary_bg,
        "primary_text" => &mut p.primary_text,
        "secondary_bg" => &mut p.secondary_bg,
        "secondary_hover" => &mut p.secondary_hover,
        "destructive_bg" => &mut p.destructive_bg,
        "field_bg" => &mut p.field_bg,
        "field_edge" => &mut p.field_edge,
        "switch_track" => &mut p.switch_track,
        "menu_tint" => &mut p.menu_tint,
        "island_tint" => &mut p.island_tint,
        "scrim" => &mut p.scrim,
        "shadow" => &mut p.shadow,
        "island_shadow" => &mut p.island_shadow,
        "danger" => &mut p.danger,
        _ => return None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn colours_are_read_by_the_palettes_names() {
        let Colors { dark, light, black } = parse_colors("[dark]\naccent = \"#88C0D0\"\nwindow_bg = \"#2E3440CC\"\nnot_a_colour = \"#FFFFFF\"\ntext = \"blue\"\n[light]\naccent = \"#5E81AC\"\n[black]\ncard_bg = \"#0A0A0A\"\n").unwrap();
        let keys: Vec<&str> = dark.iter().map(|(k, _)| k.as_str()).collect();
        assert_eq!(keys, ["accent", "window_bg"], "unknown keys and colours that are no #RRGGBB are left out");
        assert_eq!(light.len(), 1);
        assert_eq!(black.len(), 1, "the black set is read beside the dark one");
        assert!((dark[1].1.alpha - 0.8).abs() < 0.01, "#RRGGBBAA keeps its alpha");
        assert!(parse_colors("[dark\n").is_err());
    }

    #[test]
    fn every_theme_of_the_library_is_read_whole() {
        for (name, text) in BUILT_IN {
            let table: toml::Table = text.parse().unwrap_or_else(|e| panic!("{name}: {e}"));
            for (part, value) in &table {
                let toml::Value::Table(t) = value else { panic!("{name}: {part} is no table") };
                for (key, v) in t {
                    if part == "style" {
                        assert!(STYLE_KEYS.contains(&key.as_str()), "{name}: style.{key} is no key of [style]");
                    } else if part == "gradient" {
                        match key.as_str() {
                            "angle" => assert!(v.as_float().or_else(|| v.as_integer().map(|i| i as f64)).is_some(), "{name}: gradient.angle must be a number"),
                            "dark" | "light" => {
                                let arr = v.as_array().unwrap_or_else(|| panic!("{name}: gradient.{key} must be an array"));
                                assert!(matches!(arr.len(), 2 | 3), "{name}: gradient.{key} must have 2 or 3 colours");
                                for item in arr {
                                    assert!(item.as_str().and_then(parse_hex).is_some(), "{name}: gradient.{key} has non-hex colour");
                                }
                            }
                            _ => panic!("{name}: gradient.{key} is not a known gradient key"),
                        }
                    } else {
                        assert!(["dark", "light", "black"].contains(&part.as_str()), "{name}: [{part}] is no table of a theme");
                        assert!(COLOR_KEYS.contains(&key.as_str()), "{name}: {part}.{key} is no colour of the palette");
                        assert!(v.as_str().and_then(parse_hex).is_some(), "{name}: {part}.{key} is no #RRGGBB colour");
                    }
                }
            }
            let Colors { dark, light, .. } = parse_colors(text).unwrap();
            assert!(!dark.is_empty() && !light.is_empty(), "{name} has a dark and a light set");
        }
        let names: Vec<&str> = BUILT_IN.iter().map(|(n, _)| *n).collect();
        assert!(names.contains(&"Verre teinté"), "the look this template first wore stays in the library");
        assert!(names.contains(&"Vice City"), "Vice City is registered in the theme library");
        assert!(!names.contains(&"Zeron"), "Zeron theme is removed from the library");
        let vice = BUILT_IN.iter().find(|(n, _)| *n == "Vice City").unwrap().1;
        let (dg, lg) = parse_gradients(vice).unwrap();
        assert!(dg.is_some() && lg.is_some(), "Vice City defines both dark and light gradients");
        assert_eq!(parse_style(vice).unwrap().title_font, "Barlow Condensed");
    }

    #[test]
    fn a_style_table_changes_only_what_it_names() {
        let built_in = Style::default();
        assert_eq!(parse_style("[dark]\naccent = \"#88C0D0\"\n").unwrap(), built_in, "no [style]: the built-in look");
        let custom = parse_style("[style]\nfont = \"Barlow\"\ntitle_font = \"Barlow Condensed\"\nradius = 12\nradius_small = 8.0\nsmoothing = 0\npage_card = true\nsheen = false\n").unwrap();
        assert_eq!(custom.font, "Barlow");
        assert_eq!(custom.title_font, "Barlow Condensed");
        assert_eq!((custom.radius, custom.radius_small, custom.radius_dialog), (12., 8., built_in.radius_dialog));
        assert_eq!((custom.smoothing, custom.page_card, custom.sheen), (0., true, false));
        assert_eq!(custom.mono, built_in.mono, "a key left out keeps the built-in value");
        let odd = parse_style("[style]\nradius = \"big\"\nsmoothing = 3\nfont = \"\"\ncolour = 1\nbackdrop = \"wood\"\nwindow_tint = 150\nfont_scale = 20\ntheme = \"sepia\"\nanimations = \"fast\"\n").unwrap();
        assert_eq!(odd, built_in, "values that cannot be read, and unknown keys, are left out");
        let appearance = parse_style(
            "[style]\ntheme = \"dark\"\nbackdrop = \"mica\"\nwindow_tint = 65\nglass = false\ncard_glass = true\nanimations = \"off\"\nfont_scale = 115\nprovider_colors = false\nprompt_frost = true\n",
        )
        .unwrap();
        assert_eq!(appearance.theme, theme::ThemePref::Dark);
        assert_eq!(appearance.backdrop, theme::BackdropPref::Mica);
        assert_eq!(appearance.window_tint, Some(65));
        assert!(!appearance.glass);
        assert!(appearance.card_glass);
        assert_eq!(appearance.animations, theme::AnimPref::Off);
        assert_eq!(appearance.font_scale, 115);
        assert!(!appearance.provider_colors);
        assert!(appearance.prompt_frost);
    }
}
