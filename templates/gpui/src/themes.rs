//! Theme folders: colours of the user's own over the built-in palette.
//!
//! A theme is a folder in `<settings folder>\themes\` (Settings > Appearance > Theme folder picks one) with a
//! `theme.toml`: a `[dark]` and a `[light]` table (one is enough), each key a colour of the palette (`accent`, `text`,
//! `window_bg` ...: [`COLOR_KEYS`]) and each value `#RRGGBB` or `#RRGGBBAA`.
//!
//! Read when the setting changes; a theme that cannot be read is no theme (and says why in the log). `docs/themes.md`
//! has an example. From rustyfiles (`rf-app/src/themes.rs`, MIT), without its icon packs.

use std::path::{Path, PathBuf};
use std::sync::{Arc, RwLock};

use gpui_kit::Hsla;

use crate::theme::Palette;

/// The palette's colours a theme may set, by their names in `theme.toml`.
pub const COLOR_KEYS: &[&str] = &[
    "window_bg", "titlebar_bg", "sidebar_bg", "content_bg", "card_bg", "bar_bg", "tile_bg", "tile_hover", "border", "divider", "text",
    "text_secondary", "text_tertiary", "accent", "accent_text", "hover", "pressed", "selection", "selection_border", "tab_active",
    "danger", "success", "warning",
];

#[derive(Default, Debug)]
pub struct Theme {
    pub name: String,
    dark: Vec<(String, Hsla)>,
    light: Vec<(String, Hsla)>,
}

static CURRENT: RwLock<Option<Arc<Theme>>> = RwLock::new(None);

/// `<settings folder>\themes`.
pub fn dir() -> Option<PathBuf> {
    crate::settings::app_dir().map(|d| d.join("themes"))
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
    let theme = (!name.is_empty()).then(|| dir().map(|d| load(&d.join(name), name))).flatten().map(Arc::new);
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

/// Reads a theme folder. Colours that cannot be read are left out and logged.
pub fn load(folder: &Path, name: &str) -> Theme {
    let mut t = Theme { name: name.to_string(), ..Default::default() };
    if let Ok(text) = std::fs::read_to_string(folder.join("theme.toml")) {
        match parse_colors(&text) {
            Ok((dark, light)) => (t.dark, t.light) = (dark, light),
            Err(e) => log::warn!("theme {name}: theme.toml: {e}"),
        }
    }
    t
}

/// `[dark]` and `[light]` of a `theme.toml`. Pure.
pub fn parse_colors(text: &str) -> Result<(Vec<(String, Hsla)>, Vec<(String, Hsla)>), String> {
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
    Ok((part("dark"), part("light")))
}

/// `#RRGGBB` or `#RRGGBBAA`. Pure.
pub fn parse_hex(s: &str) -> Option<Hsla> {
    let h = s.trim().strip_prefix('#')?;
    let v = u32::from_str_radix(h, 16).ok()?;
    match h.len() {
        6 => Some(gpui_kit::rgb(v).into()),
        8 => Some(gpui_kit::rgba(v).into()),
        _ => None,
    }
}

/// Puts the theme's colours over a palette (its dark or light set, as the palette is).
pub fn apply(p: &mut Palette) {
    let Some(t) = current() else { return };
    let set = if p.dark { &t.dark } else { &t.light };
    for (k, c) in set {
        if let Some(slot) = field(p, k) {
            *slot = *c;
        }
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
        "danger" => &mut p.danger,
        "success" => &mut p.success,
        "warning" => &mut p.warning,
        _ => return None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn colours_are_read_by_the_palettes_names() {
        let (dark, light) = parse_colors("[dark]\naccent = \"#88C0D0\"\nwindow_bg = \"#2E3440CC\"\nnot_a_colour = \"#FFFFFF\"\ntext = \"blue\"\n[light]\naccent = \"#5E81AC\"\n").unwrap();
        let keys: Vec<&str> = dark.iter().map(|(k, _)| k.as_str()).collect();
        assert_eq!(keys, ["accent", "window_bg"], "unknown keys and colours that are no #RRGGBB are left out");
        assert_eq!(light.len(), 1);
        assert!((dark[1].1.a - 0.8).abs() < 0.01, "#RRGGBBAA keeps its alpha");
        assert!(parse_colors("[dark\n").is_err());
    }
}
