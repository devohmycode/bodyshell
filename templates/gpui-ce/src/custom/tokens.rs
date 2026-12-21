//! Design tokens: the layer's shapes, fonts and colours, in the Design Tokens Community Group format (DTCG 2025.10).
//!
//! `theme/tokens.json` holds the shapes and fonts ([`STYLE_TOKENS`]) and the colours shared by both modes;
//! `theme/tokens.dark.json` and `theme/tokens.light.json` hold colours for one mode only, over the shared ones.
//!
//! A token is an object with a `$value` and a `$type` (its own, or its group's). Groups nest with `.` in names:
//! `{"radius": {"base": {"$type": "dimension", "$value": {"value": 12, "unit": "px"}}}}` is the token `radius.base`.
//! A value may be a reference to another token, `"{palette.amber}"`, in the same file or (for a mode file) in the
//! shared one; tokens the app does not use may exist only to be referenced.
//!
//! Colours are `color.<name>`, the palette's names split at `_`: `color.window.bg` is `window_bg`, `color.text.secondary`
//! is `text_secondary`. A name that is also a group (`accent` beside `accent_text`) is written `color.accent.$root`
//! (`$root` is the DTCG name of a group's own token); `color.text.primary` is `text`. Colour values are
//! `{"colorSpace": "srgb", "components": [r, g, b], "alpha": a, "hex": "#rrggbb"}` (`srgb` with components from 0 to 1,
//! or `hsl`; any other space falls back to `hex`).
//!
//! `boolean` and `string` are not DTCG types: Bodyshell uses them for its few on/off and named choices.

use std::collections::{HashMap, HashSet};
use std::ops::RangeInclusive;

use gpui_kit::Hsla;
use serde_json::Value;

use super::Issue;
use crate::theme::{AccentButton, AnimPref, BackdropPref, Depth, NavSelected, Palette, StyleOverrides, ThemePref, bounds};
use crate::themes;

/// What a token holds, with its bounds in px (or units) where it has some.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Kind {
    Dimension(f32, f32),
    Number(f32, f32),
    FontFamily,
    FontWeight,
    Shadow,
    Boolean,
    Choice(&'static [&'static str]),
}

impl Kind {
    /// The `$type` a token of this kind carries.
    pub fn dtcg_type(self) -> &'static str {
        match self {
            Kind::Dimension(..) => "dimension",
            Kind::Number(..) => "number",
            Kind::FontFamily => "fontFamily",
            Kind::FontWeight => "fontWeight",
            Kind::Shadow => "shadow",
            Kind::Boolean => "boolean",
            Kind::Choice(_) => "string",
        }
    }
}

/// A token the app uses for its style.
#[derive(Clone, Copy, Debug)]
pub struct Spec {
    /// Its name in `tokens.json`.
    pub name: &'static str,
    pub kind: Kind,
    /// Its key in a theme's `[style]` and in the settings' `[style]` (`font` is the settings' own `font`).
    pub key: &'static str,
    /// What it changes, for an agent.
    pub about: &'static str,
}

const fn dim(range: RangeInclusive<f32>) -> Kind {
    Kind::Dimension(*range.start(), *range.end())
}

/// The style's tokens. Their bounds are those of `theme::bounds`.
pub const STYLE_TOKENS: &[Spec] = &[
    Spec { name: "appearance.theme", kind: Kind::Choice(&["system", "light", "dark", "black"]), key: "theme", about: "Light, dark, pure black (OLED), or follow the system" },
    Spec { name: "window.backdrop", kind: Kind::Choice(&["mica", "micaalt", "acrylic", "solid"]), key: "backdrop", about: "The material behind the window (Windows 11): mica, micaalt, acrylic or solid" },
    Spec { name: "window.tint", kind: Kind::Number(0.0, 100.0), key: "window_tint", about: "How much the window's tint hides its material, in percent (0 to 100)" },
    Spec { name: "glass.enabled", kind: Kind::Boolean, key: "glass", about: "Whether menus, dialogs and islands blur what is under them" },
    Spec { name: "glass.cards", kind: Kind::Boolean, key: "card_glass", about: "Whether cards on the page blur what is under them" },
    Spec { name: "motion.animations", kind: Kind::Choice(&["system", "on", "off"]), key: "animations", about: "Whether animations run: system, on or off" },
    Spec { name: "font.scale", kind: Kind::Number(75.0, 175.0), key: "font_scale", about: "Text size in percent of the 13 px default (75 to 175)" },
    Spec { name: "providers.colors", kind: Kind::Boolean, key: "provider_colors", about: "Whether providers and agents wear their own colours" },
    Spec { name: "composer.frost", kind: Kind::Boolean, key: "prompt_frost", about: "Whether frost grows from the corners of the prompt input" },
    Spec { name: "font.body", kind: Kind::FontFamily, key: "font", about: "The interface's font (an installed family, or the built-in Instrument Sans)" },
    Spec { name: "font.mono", kind: Kind::FontFamily, key: "mono", about: "The font of code, paths and figures; \"system\" for the system's own" },
    Spec { name: "radius.base", kind: dim(bounds::RADIUS), key: "radius", about: "Corner of cards and islands; the small and dialog corners follow in proportion unless set" },
    Spec { name: "radius.small", kind: dim(bounds::RADIUS), key: "radius_small", about: "Corner of buttons, fields, rows and menus" },
    Spec { name: "radius.dialog", kind: dim(bounds::RADIUS), key: "radius_dialog", about: "Corner of a dialog" },
    Spec { name: "corner.smoothing", kind: Kind::Number(0.0, 1.0), key: "smoothing", about: "How far corners are smoothed into squircles, 0 (circular) to 1" },
    Spec { name: "surface.pageCard", kind: Kind::Boolean, key: "page_card", about: "Whether the page sits in a card set into the window" },
    Spec { name: "surface.sheen", kind: Kind::Boolean, key: "sheen", about: "Whether glass panels wear a thin line of light along their top edge" },
    Spec { name: "glass.blur.menu", kind: dim(bounds::BLUR), key: "blur_menu", about: "How far menus, lists and dialogs blur what is under them" },
    Spec { name: "glass.blur.island", kind: dim(bounds::BLUR), key: "blur_island", about: "How far islands blur what is under them" },
    Spec { name: "shadow.menu", kind: Kind::Shadow, key: "menu_depth", about: "The shadow under a menu or a dialog (offsetY, blur, spread; its colour is color.shadow)" },
    Spec { name: "shadow.island", kind: Kind::Shadow, key: "island_depth", about: "The shadow under an island (its colour is color.island_shadow)" },
    Spec { name: "title.font", kind: Kind::FontFamily, key: "title_font", about: "A page title's font family (defaults to font.body when unset)" },
    Spec { name: "title.size", kind: dim(bounds::TITLE_SIZE), key: "title_size", about: "A page title's size at the normal text size" },
    Spec { name: "title.weight", kind: Kind::FontWeight, key: "title_weight", about: "A page title's weight, 100 to 900" },
    Spec { name: "title.tracking", kind: dim(bounds::TITLE_TRACKING), key: "title_tracking", about: "The room between a page title's letters (below 0 draws them closer)" },
    Spec { name: "nav.selected", kind: Kind::Choice(&["accent", "text"]), key: "nav_selected", about: "How the navigation pane marks the page shown: in the accent or in the text's ink" },
    Spec { name: "button.accent", kind: Kind::Choice(&["wash", "solid"]), key: "accent_button", about: "How the Accent button is filled: a wash of the accent or the accent itself" },
    Spec { name: "size.row", kind: dim(bounds::ROW_HEIGHT), key: "row_height", about: "Height of a row of the navigation pane, a menu or a list" },
    Spec { name: "size.titlebar", kind: dim(bounds::TITLEBAR_HEIGHT), key: "titlebar_height", about: "Height of the title bar" },
    Spec { name: "size.sidebar", kind: dim(bounds::SIDEBAR_WIDTH), key: "sidebar_width", about: "Width of the navigation pane when it is open" },
    Spec { name: "space.page", kind: dim(bounds::PAGE_PADDING), key: "page_padding", about: "The room at the left and right of the page's text" },
];

/// The token name of a palette colour: `window_bg` → `color.window.bg`, `accent` → `color.accent.$root` (another
/// colour's name starts with it), `text` → `color.text.primary`.
pub fn color_token(key: &str) -> String {
    if key == "text" {
        return "color.text.primary".into();
    }
    let path = format!("color.{}", key.replace('_', "."));
    let prefix = format!("{key}_");
    if themes::COLOR_KEYS.iter().any(|k| k.starts_with(&prefix)) { format!("{path}.$root") } else { path }
}

/// The palette colour a token names, if it is one (the reverse of [`color_token`]; `color.window_bg` works too).
pub fn color_key(path: &str) -> Option<&'static str> {
    let rest = path.strip_prefix("color.")?;
    let rest = rest.strip_suffix(".$root").unwrap_or(rest);
    let key = if rest == "text.primary" { "text".to_string() } else { rest.replace('.', "_") };
    themes::COLOR_KEYS.iter().copied().find(|k| *k == key)
}

/// The layer's tokens as the app uses them.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Tokens {
    /// The interface's font (`font.body`).
    pub font: Option<String>,
    /// The other style tokens.
    pub style: StyleOverrides,
    /// Colours of both modes, then of each mode over them.
    pub shared: Vec<(String, Hsla)>,
    pub dark: Vec<(String, Hsla)>,
    pub light: Vec<(String, Hsla)>,
}

impl Tokens {
    /// Puts the colours over a palette: the shared ones, then those of the palette's mode.
    pub fn apply_colors(&self, p: &mut Palette) {
        let mode = if p.dark { &self.dark } else { &self.light };
        let mut named_window = false;
        let mut named_opaque = false;
        // the accent the person chose in Appearance comes over the layer's (and the ink drawn on it with it)
        let own_accent = crate::accent::override_color().is_some();
        for (k, c) in self.shared.iter().chain(mode.iter()) {
            if own_accent && (k == "accent" || k == "accent_text") {
                continue;
            }
            if themes::set_color(p, k, *c) {
                named_window |= k == "window_bg";
                named_opaque |= k == "window_opaque";
            }
        }
        // a window colour with no solid one beside it: the same colour, made solid, where nothing shows through
        if named_window && !named_opaque {
            p.window_opaque = opaque(p.window_bg);
        }
        // an accent brings what the palette makes of it (the ink on it, the main button, the selection's edge), as the
        // person's own accent does, unless the layer sets those too
        let named = |key: &str| self.shared.iter().chain(mode.iter()).any(|(k, _)| k == key);
        if named("accent") && !own_accent {
            let rgb = crate::theme::hex_of(p.accent);
            let ink = crate::theme::ink_on(rgb);
            let mut derived = vec![("accent_text", ink), ("primary_bg", crate::theme::hex(rgb)), ("primary_text", ink)];
            if p.dark {
                derived.push(("selection", crate::theme::hexa(rgb, 0.15)));
                derived.push(("selection_border", crate::theme::hexa(rgb, 0.6)));
            } else {
                derived.push(("selection_border", crate::theme::hexa(rgb, 0.55)));
            }
            for (key, c) in derived {
                if !named(key) {
                    themes::set_color(p, key, c);
                }
            }
        }
    }

    /// The colours set for a mode (shared, then the mode's), by key.
    pub fn colors_for(&self, dark: bool) -> Vec<(String, Hsla)> {
        let mode = if dark { &self.dark } else { &self.light };
        self.shared.iter().chain(mode.iter()).cloned().collect()
    }
}

/// A token found in a file, its reference not yet followed.
#[derive(Clone, Debug)]
struct Flat {
    path: String,
    ty: Option<String>,
    value: Value,
}

/// The tokens of a file, in their order, with the groups' `$type` handed down.
fn flatten(file: &str, v: &Value, issues: &mut Vec<Issue>) -> Vec<Flat> {
    fn walk(file: &str, node: &serde_json::Map<String, Value>, prefix: &str, inherited: Option<&str>, out: &mut Vec<Flat>, issues: &mut Vec<Issue>) {
        let ty = node.get("$type").and_then(|t| t.as_str()).or(inherited);
        if node.contains_key("$extends") {
            issues.push(Issue::warning(format!("{file}: {prefix}"), "$extends is not supported; the group is read without it"));
        }
        for (name, child) in node {
            if name.starts_with('$') && name != "$root" {
                continue;
            }
            if name.contains(['.', '{', '}']) {
                issues.push(Issue::error(format!("{file}: {prefix}{name}"), "a token or group name may not hold '.', '{' or '}'"));
                continue;
            }
            let path = format!("{prefix}{name}");
            let Value::Object(obj) = child else {
                issues.push(Issue::error(format!("{file}: {path}"), "a token is an object with a $value (a group, an object of tokens)"));
                continue;
            };
            if let Some(value) = obj.get("$value") {
                let ty = obj.get("$type").and_then(|t| t.as_str()).or(ty).map(str::to_string);
                out.push(Flat { path, ty, value: value.clone() });
            } else if obj.contains_key("$ref") {
                issues.push(Issue::warning(format!("{file}: {path}"), "a $ref token is not supported; write its $value as \"{group.token}\""));
            } else if name == "$root" {
                issues.push(Issue::error(format!("{file}: {path}"), "$root must be a token, with a $value"));
            } else {
                walk(file, obj, &format!("{path}."), ty, out, issues);
            }
        }
    }
    let mut out = Vec::new();
    if let Value::Object(root) = v {
        walk(file, root, "", None, &mut out, issues);
    }
    out
}

/// The path a reference names, when a string is one: `"{a.b}"` → `a.b`.
fn reference(s: &str) -> Option<&str> {
    let inner = s.strip_prefix('{')?.strip_suffix('}')?;
    (!inner.is_empty() && !inner.contains(['{', '}'])).then_some(inner)
}

/// Every reference a value holds.
fn references_in(v: &Value, out: &mut HashSet<String>) {
    match v {
        Value::String(s) => {
            if let Some(r) = reference(s) {
                out.insert(r.to_string());
                out.insert(format!("{r}.$root"));
            }
        }
        Value::Array(a) => a.iter().for_each(|x| references_in(x, out)),
        Value::Object(o) => o.values().for_each(|x| references_in(x, out)),
        _ => {}
    }
}

type Table = HashMap<String, (Option<String>, Value)>;

/// A value with each reference it holds replaced by the value it names, and the type of what a whole-value reference
/// names.
fn resolve(v: &Value, table: &Table, depth: u8) -> Result<(Value, Option<String>), String> {
    if depth > 16 {
        return Err("its references go round in a circle".into());
    }
    match v {
        Value::String(s) => match reference(s) {
            Some(r) => {
                let (ty, target) = table.get(r).or_else(|| table.get(&format!("{r}.$root"))).ok_or_else(|| format!("it refers to {{{r}}}, which is no token"))?;
                let (value, inner_ty) = resolve(target, table, depth + 1)?;
                Ok((value, ty.clone().or(inner_ty)))
            }
            None => Ok((v.clone(), None)),
        },
        Value::Array(a) => Ok((Value::Array(a.iter().map(|x| resolve(x, table, depth + 1).map(|r| r.0)).collect::<Result<_, _>>()?), None)),
        Value::Object(o) => {
            let mut m = serde_json::Map::new();
            for (k, x) in o {
                m.insert(k.clone(), resolve(x, table, depth + 1)?.0);
            }
            Ok((Value::Object(m), None))
        }
        _ => Ok((v.clone(), None)),
    }
}

/// A dimension in px: `{"value": 12, "unit": "px"}` (`rem` is the app's text size at its normal size). A bare number,
/// or `"12px"`, is read with a warning.
fn dimension(v: &Value, warn: &mut Option<String>) -> Result<f32, String> {
    let rem = crate::settings::BASE_REM;
    match v {
        Value::Object(o) => {
            let value = o.get("value").and_then(|n| n.as_f64()).ok_or("a dimension needs a numeric \"value\"")? as f32;
            match o.get("unit").and_then(|u| u.as_str()) {
                Some("px") => Ok(value),
                Some("rem") => Ok(value * rem),
                Some(u) => Err(format!("the unit \"{u}\" is not \"px\" or \"rem\"")),
                None => Err("a dimension needs a \"unit\" (\"px\" or \"rem\")".into()),
            }
        }
        Value::Number(n) => {
            *warn = Some("write a dimension as {\"value\": n, \"unit\": \"px\"}".into());
            Ok(n.as_f64().unwrap_or(0.) as f32)
        }
        Value::String(s) => {
            *warn = Some("write a dimension as {\"value\": n, \"unit\": \"px\"}".into());
            let s = s.trim();
            if let Some(n) = s.strip_suffix("px").and_then(|n| n.trim().parse::<f32>().ok()) {
                Ok(n)
            } else if let Some(n) = s.strip_suffix("rem").and_then(|n| n.trim().parse::<f32>().ok()) {
                Ok(n * rem)
            } else {
                Err(format!("\"{s}\" is no dimension"))
            }
        }
        _ => Err("a dimension is {\"value\": n, \"unit\": \"px\"}".into()),
    }
}

/// A font weight: a number from 1 to 1000 or one of DTCG's names.
fn font_weight(v: &Value) -> Result<f32, String> {
    if let Some(n) = v.as_f64() {
        return if (1.0..=1000.0).contains(&n) { Ok(n as f32) } else { Err("a font weight is from 1 to 1000".into()) };
    }
    let name = v.as_str().ok_or("a font weight is a number or a name such as \"bold\"")?;
    Ok(match name {
        "thin" | "hairline" => 100.,
        "extra-light" | "ultra-light" => 200.,
        "light" => 300.,
        "normal" | "regular" | "book" => 400.,
        "medium" => 500.,
        "semi-bold" | "demi-bold" => 600.,
        "bold" => 700.,
        "extra-bold" | "ultra-bold" => 800.,
        "black" | "heavy" => 900.,
        "extra-black" | "ultra-black" => 950.,
        other => return Err(format!("\"{other}\" is no font weight name")),
    })
}

/// A colour: DTCG's object (`srgb` or `hsl`, else its `hex`), or a `#RRGGBB(AA)` string, read with a warning.
pub fn color(v: &Value, warn: &mut Option<String>) -> Result<Hsla, String> {
    if let Value::String(s) = v {
        *warn = Some("write a colour as {\"colorSpace\": \"srgb\", \"components\": [r, g, b], \"hex\": \"#rrggbb\"}".into());
        return themes::parse_hex(s).ok_or_else(|| format!("\"{s}\" is no #RRGGBB colour"));
    }
    let o = v.as_object().ok_or("a colour is {\"colorSpace\", \"components\", \"alpha\"?, \"hex\"?}")?;
    let alpha = match o.get("alpha") {
        None => 1.0,
        Some(a) => a.as_f64().filter(|a| (0.0..=1.0).contains(a)).ok_or("alpha is a number from 0 to 1")? as f32,
    };
    let hex = o.get("hex").and_then(|h| h.as_str());
    let from_hex = |hex: Option<&str>| -> Result<Hsla, String> {
        let h = hex.ok_or("this colour space is not supported, and the colour has no \"hex\" to fall back on")?;
        if h.trim_start_matches('#').len() != 6 {
            return Err("\"hex\" is 6 digits, #rrggbb (the alpha goes in \"alpha\")".into());
        }
        let c = themes::parse_hex(h).ok_or_else(|| format!("\"{h}\" is no #rrggbb colour"))?;
        Ok(Hsla { alpha, ..c })
    };
    let components: Option<Vec<f32>> = o.get("components").and_then(|c| c.as_array()).filter(|c| c.len() == 3).and_then(|c| {
        // ("none", a missing component, counts as 0 here)
        c.iter().map(|x| if x.as_str() == Some("none") { Some(0.0) } else { x.as_f64().map(|n| n as f32) }).collect::<Option<Vec<f32>>>()
    });
    match o.get("colorSpace").and_then(|s| s.as_str()) {
        Some("srgb") => {
            let c = components.ok_or("an srgb colour has three components")?;
            if c.iter().any(|x| !(0.0..=1.0).contains(x)) {
                return Err("srgb components are from 0 to 1".into());
            }
            Ok(gpui_kit::rgb_to_hsla(gpui_kit::Rgba::new(c[0], c[1], c[2], alpha)))
        }
        Some("hsl") => {
            let c = components.ok_or("an hsl colour has three components")?;
            if !(0.0..360.0).contains(&c[0]) || !(0.0..=100.0).contains(&c[1]) || !(0.0..=100.0).contains(&c[2]) {
                return Err("hsl components are a hue from 0 to 360, then a saturation and a lightness from 0 to 100".into());
            }
            Ok(gpui_kit::hsla(c[0] / 360., c[1] / 100., c[2] / 100., alpha))
        }
        Some(_) => from_hex(hex),
        None => Err("a colour needs its \"colorSpace\"".into()),
    }
}

/// A shadow's shape: the first layer's `offsetY`, `blur` and `spread`.
fn shadow(v: &Value, warn: &mut Option<String>) -> Result<Depth, String> {
    let layer = match v {
        Value::Array(a) => {
            if a.len() > 1 {
                *warn = Some("only the first layer of a shadow is drawn".into());
            }
            a.first().ok_or("an empty shadow")?
        }
        other => other,
    };
    let o = layer.as_object().ok_or("a shadow is {\"color\", \"offsetX\", \"offsetY\", \"blur\", \"spread\"}")?;
    let mut ignore = None;
    let mut part = |k: &str| o.get(k).ok_or_else(|| format!("a shadow needs \"{k}\"")).and_then(|d| dimension(d, &mut ignore));
    let (y, blur, spread) = (part("offsetY")?, part("blur")?, part("spread")?);
    if o.get("inset").and_then(|i| i.as_bool()) == Some(true) {
        *warn = Some("an inset shadow is drawn as a drop shadow".into());
    }
    let (lo, hi) = (*bounds::DEPTH.start(), *bounds::DEPTH.end());
    if ![y, blur, spread].iter().all(|n| (lo..=hi).contains(n)) || blur < 0. {
        return Err(format!("a shadow's offsetY, blur and spread are from {lo} to {hi} px, its blur not below 0"));
    }
    Ok(Depth(y, blur, spread))
}

/// A style token's value, read and kept within its bounds.
enum StyleValue {
    Number(f32),
    Bool(bool),
    Text(String),
    Depth(Depth),
}

fn style_value(spec: &Spec, v: &Value, warn: &mut Option<String>) -> Result<StyleValue, String> {
    let within = |n: f32, lo: f32, hi: f32| if (lo..=hi).contains(&n) { Ok(StyleValue::Number(n)) } else { Err(format!("{n} is out of its bounds, {lo} to {hi}")) };
    match spec.kind {
        Kind::Dimension(lo, hi) => within(dimension(v, warn)?, lo, hi),
        Kind::Number(lo, hi) => within(v.as_f64().ok_or("a number")? as f32, lo, hi),
        Kind::FontWeight => {
            let (lo, hi) = (*bounds::TITLE_WEIGHT.start(), *bounds::TITLE_WEIGHT.end());
            within(font_weight(v)?, lo, hi)
        }
        Kind::FontFamily => {
            let name = match v {
                Value::String(s) => Some(s.as_str()),
                // (a list's first family: GPUI draws one family, without fallbacks)
                Value::Array(a) => a.first().and_then(|f| f.as_str()),
                _ => None,
            };
            let name = name.map(str::trim).filter(|n| !n.is_empty()).ok_or("a font family is a name, or a list of names")?;
            Ok(StyleValue::Text(name.to_string()))
        }
        Kind::Shadow => Ok(StyleValue::Depth(shadow(v, warn)?)),
        Kind::Boolean => Ok(StyleValue::Bool(v.as_bool().ok_or("true or false")?)),
        Kind::Choice(choices) => {
            let s = v.as_str().filter(|s| choices.contains(s)).ok_or_else(|| format!("one of {}", choices.join(", ")))?;
            Ok(StyleValue::Text(s.to_string()))
        }
    }
}

fn set_style(t: &mut Tokens, key: &str, v: StyleValue) {
    let o = &mut t.style;
    match (key, v) {
        ("theme", StyleValue::Text(s)) => {
            o.theme = Some(match s.as_str() {
                "light" => ThemePref::Light,
                "dark" => ThemePref::Dark,
                "black" => ThemePref::Black,
                _ => ThemePref::System,
            });
        }
        ("backdrop", StyleValue::Text(s)) => {
            o.backdrop = Some(match s.as_str() {
                "mica" => BackdropPref::Mica,
                "micaalt" => BackdropPref::MicaAlt,
                "solid" => BackdropPref::Solid,
                _ => BackdropPref::Acrylic,
            });
        }
        ("window_tint", StyleValue::Number(n)) => o.window_tint = Some(n.round().clamp(0.0, 100.0) as u8),
        ("glass", StyleValue::Bool(b)) => o.glass = Some(b),
        ("card_glass", StyleValue::Bool(b)) => o.card_glass = Some(b),
        ("animations", StyleValue::Text(s)) => {
            o.animations = Some(match s.as_str() {
                "on" => AnimPref::On,
                "off" => AnimPref::Off,
                _ => AnimPref::System,
            });
        }
        ("font_scale", StyleValue::Number(n)) => o.font_scale = Some(n.round() as u32),
        ("provider_colors", StyleValue::Bool(b)) => o.provider_colors = Some(b),
        ("prompt_frost", StyleValue::Bool(b)) => o.prompt_frost = Some(b),
        ("font", StyleValue::Text(s)) => t.font = Some(s),
        ("mono", StyleValue::Text(s)) => o.mono = Some(s),
        ("radius", StyleValue::Number(n)) => o.radius = Some(n),
        ("radius_small", StyleValue::Number(n)) => o.radius_small = Some(n),
        ("radius_dialog", StyleValue::Number(n)) => o.radius_dialog = Some(n),
        ("smoothing", StyleValue::Number(n)) => o.smoothing = Some(n),
        ("page_card", StyleValue::Bool(b)) => o.page_card = Some(b),
        ("sheen", StyleValue::Bool(b)) => o.sheen = Some(b),
        ("blur_menu", StyleValue::Number(n)) => o.blur_menu = Some(n),
        ("blur_island", StyleValue::Number(n)) => o.blur_island = Some(n),
        ("menu_depth", StyleValue::Depth(d)) => o.menu_depth = Some(d),
        ("island_depth", StyleValue::Depth(d)) => o.island_depth = Some(d),
        ("title_font", StyleValue::Text(s)) => o.title_font = Some(s),
        ("title_size", StyleValue::Number(n)) => o.title_size = Some(n),
        ("title_weight", StyleValue::Number(n)) => o.title_weight = Some(n),
        ("title_tracking", StyleValue::Number(n)) => o.title_tracking = Some(n),
        ("nav_selected", StyleValue::Text(s)) => o.nav_selected = Some(if s == "text" { NavSelected::Text } else { NavSelected::Accent }),
        ("accent_button", StyleValue::Text(s)) => o.accent_button = Some(if s == "solid" { AccentButton::Solid } else { AccentButton::Wash }),
        ("row_height", StyleValue::Number(n)) => o.row_height = Some(n),
        ("titlebar_height", StyleValue::Number(n)) => o.titlebar_height = Some(n),
        ("sidebar_width", StyleValue::Number(n)) => o.sidebar_width = Some(n),
        ("page_padding", StyleValue::Number(n)) => o.page_padding = Some(n),
        _ => {}
    }
}

/// Which file a set of tokens comes from.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Part {
    Shared,
    Dark,
    Light,
}

/// Reads the three token files (each may be missing). What cannot be read is left out, and said.
pub fn parse_files(shared: Option<&str>, dark: Option<&str>, light: Option<&str>) -> (Tokens, Vec<Issue>) {
    let mut issues = Vec::new();
    let mut read = |file: &str, text: Option<&str>| -> Vec<Flat> {
        let Some(text) = text else { return Vec::new() };
        match super::parse_json(file, text) {
            Ok(v) => flatten(file, &v, &mut issues),
            Err(e) => {
                issues.push(e);
                Vec::new()
            }
        }
    };
    let shared = read(super::TOKENS, shared);
    let dark = read(super::TOKENS_DARK, dark);
    let light = read(super::TOKENS_LIGHT, light);
    let mut referenced = HashSet::new();
    for f in shared.iter().chain(&dark).chain(&light) {
        references_in(&f.value, &mut referenced);
    }
    let table_of = |own: &[Flat]| -> Table { shared.iter().chain(own).map(|f| (f.path.clone(), (f.ty.clone(), f.value.clone()))).collect() };
    let mut t = Tokens::default();
    for (part, file, flats) in [(Part::Shared, super::TOKENS, &shared), (Part::Dark, super::TOKENS_DARK, &dark), (Part::Light, super::TOKENS_LIGHT, &light)] {
        let table = table_of(if part == Part::Shared { &[] } else { flats });
        let mut seen: HashSet<&str> = HashSet::new();
        for f in flats.iter() {
            let at = format!("{file}: {}", f.path);
            let (value, alias_ty) = match resolve(&f.value, &table, 0) {
                Ok(r) => r,
                Err(e) => {
                    issues.push(Issue::error(at, e));
                    continue;
                }
            };
            let ty = f.ty.clone().or(alias_ty);
            let mut warn = None;
            if f.path == "color" || f.path.starts_with("color.") {
                let Some(key) = color_key(&f.path) else {
                    if !referenced.contains(&f.path) {
                        issues.push(Issue::warning(at, "the palette has no colour of this name (see ui_describe); it is left out"));
                    }
                    continue;
                };
                if ty.as_deref() != Some("color") {
                    issues.push(Issue::error(at, "a colour token needs \"$type\": \"color\" (its own or its group's)"));
                    continue;
                }
                match color(&value, &mut warn) {
                    Ok(c) => {
                        if !seen.insert(key) {
                            issues.push(Issue::warning(at.clone(), format!("{key} is set twice in this file; the last one wins")));
                        }
                        let set = match part {
                            Part::Shared => &mut t.shared,
                            Part::Dark => &mut t.dark,
                            Part::Light => &mut t.light,
                        };
                        set.retain(|(k, _)| k != key);
                        set.push((key.to_string(), c));
                        if let Some(w) = warn {
                            issues.push(Issue::warning(at, w));
                        }
                    }
                    Err(e) => issues.push(Issue::error(at, e)),
                }
            } else if let Some(spec) = STYLE_TOKENS.iter().find(|s| s.name == f.path) {
                if part != Part::Shared {
                    issues.push(Issue::warning(at, "shapes and fonts belong in theme/tokens.json; this one is left out"));
                    continue;
                }
                match ty.as_deref() {
                    None => {
                        issues.push(Issue::error(at, format!("needs \"$type\": \"{}\" (its own or its group's)", spec.kind.dtcg_type())));
                        continue;
                    }
                    Some(ty) if ty != spec.kind.dtcg_type() => {
                        issues.push(Issue::error(at, format!("is a {}, not a {ty}", spec.kind.dtcg_type())));
                        continue;
                    }
                    _ => {}
                }
                match style_value(spec, &value, &mut warn) {
                    Ok(v) => {
                        set_style(&mut t, spec.key, v);
                        if let Some(w) = warn {
                            issues.push(Issue::warning(at, w));
                        }
                    }
                    Err(e) => issues.push(Issue::error(at, e)),
                }
            } else if !referenced.contains(&f.path) {
                issues.push(Issue::warning(at, "the app uses no token of this name, and no token refers to it (see ui_describe)"));
            }
        }
    }
    (t, issues)
}

/// The colour made opaque.
fn opaque(mut c: Hsla) -> Hsla {
    c.alpha = 1.0;
    c
}

/// WCAG's contrast ratio between two opaque colours, from 1 to 21.
pub fn contrast(a: Hsla, b: Hsla) -> f32 {
    fn luminance(c: Hsla) -> f32 {
        let rgb = gpui_kit::hsla_to_rgba(c);
        let ch = |v: f32| if v <= 0.03928 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) };
        0.2126 * ch(rgb.red) + 0.7152 * ch(rgb.green) + 0.0722 * ch(rgb.blue)
    }
    let (la, lb) = (luminance(a), luminance(b));
    let (hi, lo) = if la > lb { (la, lb) } else { (lb, la) };
    (hi + 0.05) / (lo + 0.05)
}

/// A colour laid over an opaque one, by its alpha.
fn over(top: Hsla, under: Hsla) -> Hsla {
    let (t, u) = (gpui_kit::hsla_to_rgba(top), gpui_kit::hsla_to_rgba(under));
    let a = top.alpha;
    let mix = |x: f32, y: f32| x * a + y * (1. - a);
    gpui_kit::rgb_to_hsla(gpui_kit::Rgba::new(mix(t.red, u.red), mix(t.green, u.green), mix(t.blue, u.blue), 1.0))
}

/// Whether the text stays readable with the layer's colours, in each mode the layer changes: the text on the window
/// below 3:1 is an error, below 4.5:1 a warning; the secondary text and the main button's label below 3:1 are warnings.
pub fn check_contrast(t: &Tokens) -> Vec<Issue> {
    let mut issues = Vec::new();
    for dark in [true, false] {
        let set = t.colors_for(dark);
        if set.is_empty() {
            continue;
        }
        let mut p = if dark { Palette::dark() } else { Palette::light() };
        themes::apply(&mut p, false);
        t.apply_colors(&mut p);
        let mode = if dark { "dark" } else { "light" };
        let touches = |keys: &[&str]| set.iter().any(|(k, _)| keys.contains(&k.as_str()));
        let window = opaque(p.window_opaque);
        let checks: [(&str, &str, Hsla, Hsla, f32, f32); 3] = [
            ("text", "window_opaque", p.text, window, 3.0, 4.5),
            ("text_secondary", "window_opaque", p.text_secondary, window, 0.0, 3.0),
            ("primary_text", "primary_bg", p.primary_text, over(p.primary_bg, window), 0.0, 3.0),
        ];
        for (fg, bg, fg_c, bg_c, refuse, advise) in checks {
            let touched = touches(&[fg, bg]) || (bg == "window_opaque" && touches(&["window_bg"]));
            if !touched {
                continue;
            }
            let ratio = contrast(over(fg_c, bg_c), bg_c);
            let at = format!("{mode} mode: {} on {}", color_token(fg), color_token(bg));
            if ratio < refuse {
                issues.push(Issue::error(at, format!("contrast {ratio:.1}:1 is unreadable (at least {refuse}:1 is required, 4.5:1 advised)")));
            } else if ratio < advise {
                issues.push(Issue::warning(at, format!("contrast {ratio:.1}:1 is low ({advise}:1 advised)")));
            }
        }
    }
    issues
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse(shared: &str) -> (Tokens, Vec<Issue>) {
        parse_files(Some(shared), None, None)
    }

    #[test]
    fn style_tokens_reach_the_style_by_their_names() {
        let (t, issues) = parse(
            r#"{
              "$schema": "https://www.designtokens.org/schemas/2025.10/format.json",
              "radius": { "$type": "dimension", "base": { "$value": { "value": 12, "unit": "px" } }, "small": { "$value": { "value": 0.5, "unit": "rem" } } },
              "font": { "$type": "fontFamily", "body": { "$value": ["Segoe UI Variable", "sans-serif"] } },
              "title": { "weight": { "$type": "fontWeight", "$value": "semi-bold" } },
              "surface": { "$type": "boolean", "pageCard": { "$value": true } },
              "nav": { "selected": { "$type": "string", "$value": "text" } },
              "shadow": { "menu": { "$type": "shadow", "$value": { "color": { "colorSpace": "srgb", "components": [0, 0, 0], "alpha": 0.4 },
                 "offsetX": { "value": 0, "unit": "px" }, "offsetY": { "value": 10, "unit": "px" }, "blur": { "value": 30, "unit": "px" }, "spread": { "value": -2, "unit": "px" } } } }
            }"#,
        );
        assert!(issues.is_empty(), "{issues:?}");
        assert_eq!(t.style.radius, Some(12.));
        assert!((t.style.radius_small.unwrap() - 0.5 * crate::settings::BASE_REM).abs() < 1e-4, "rem is the app's text size");
        assert_eq!(t.font.as_deref(), Some("Segoe UI Variable"), "the first family of a list");
        assert_eq!(t.style.title_weight, Some(600.));
        assert_eq!(t.style.page_card, Some(true));
        assert_eq!(t.style.nav_selected, Some(NavSelected::Text));
        assert_eq!(t.style.menu_depth, Some(Depth(10., 30., -2.)));
    }

    #[test]
    fn colours_take_the_palettes_names_and_references_are_followed() {
        let (t, issues) = parse(
            r##"{
              "palette": { "$type": "color", "amber": { "$value": { "colorSpace": "srgb", "components": [1, 0.5, 0], "hex": "#ff8000" } } },
              "color": { "$type": "color",
                "accent": { "$root": { "$value": "{palette.amber}" }, "text": { "$value": { "colorSpace": "hsl", "components": [0, 0, 0] } } },
                "window": { "bg": { "$value": { "colorSpace": "srgb", "components": [0.1, 0.2, 0.3], "alpha": 0.8 } } },
                "text": { "primary": { "$value": { "colorSpace": "display-p3", "components": [1, 1, 1], "hex": "#ffffff" } } }
              }
            }"##,
        );
        assert!(issues.is_empty(), "{issues:?}");
        let keys: Vec<&str> = t.shared.iter().map(|(k, _)| k.as_str()).collect();
        assert_eq!(keys, ["accent", "accent_text", "window_bg", "text"]);
        assert!((t.shared[2].1.alpha - 0.8).abs() < 1e-4);
        assert_eq!(t.shared[0].1, gpui_kit::rgb_to_hsla(gpui_kit::Rgba::new(1., 0.5, 0., 1.)), "the reference brings the colour it names");
        let mut p = Palette::dark();
        t.apply_colors(&mut p);
        assert_eq!(p.window_opaque.alpha, 1.0, "a window colour alone brings its solid twin");
    }

    #[test]
    fn mode_files_override_the_shared_colours_and_may_refer_to_them() {
        let shared = r#"{ "color": { "$type": "color", "danger": { "$value": "{base.red}" } }, "base": { "red": { "$type": "color", "$value": { "colorSpace": "srgb", "components": [1, 0, 0] } } } }"#;
        let dark = r#"{ "color": { "$type": "color", "danger": { "$value": "{base.red}" }, "info": { "$value": { "colorSpace": "srgb", "components": [0, 0, 1] } } } }"#;
        let (t, issues) = parse_files(Some(shared), Some(dark), None);
        assert!(issues.is_empty(), "{issues:?}");
        assert_eq!(t.colors_for(true).len(), 3);
        assert_eq!(t.colors_for(false).len(), 1);
    }

    #[test]
    fn what_cannot_be_read_is_left_out_and_said() {
        let (t, issues) = parse(
            r##"{
              "radius": { "base": { "$value": { "value": 12, "unit": "px" } } },
              "size": { "$type": "dimension", "row": { "$value": { "value": 400, "unit": "px" } }, "sidebar": { "$value": { "value": 2, "unit": "em" } } },
              "space": { "page": { "$type": "number", "$value": 20 } },
              "color": { "$type": "color", "nope": { "$value": "#ffffff" }, "accent": { "$root": { "$value": "{missing.one}" } } },
              "loop": { "$type": "number", "a": { "$value": "{loop.b}" }, "b": { "$value": "{loop.a}" } },
              "stray": { "$type": "number", "$value": 3 }
            }"##,
        );
        assert_eq!(t, Tokens::default(), "nothing here can be used");
        let errors: Vec<String> = issues.iter().filter(|i| i.error).map(|i| i.to_string()).collect();
        let has = |part: &str| errors.iter().any(|e| e.contains(part));
        assert!(has("radius.base: needs \"$type\""), "{errors:?}");
        assert!(has("size.row: 400 is out of its bounds"), "{errors:?}");
        assert!(has("size.sidebar: the unit \"em\""), "{errors:?}");
        assert!(has("space.page: is a dimension, not a number"), "{errors:?}");
        assert!(has("color.accent.$root: it refers to {missing.one}"), "{errors:?}");
        assert!(has("go round in a circle"), "{errors:?}");
        let warnings: Vec<String> = issues.iter().filter(|i| !i.error).map(|i| i.to_string()).collect();
        assert!(warnings.iter().any(|w| w.contains("color.nope")), "{warnings:?}");
        assert!(warnings.iter().any(|w| w.contains("stray")), "{warnings:?}");
    }

    #[test]
    fn every_palette_colour_has_a_token_name_that_comes_back() {
        for key in themes::COLOR_KEYS {
            assert_eq!(color_key(&color_token(key)), Some(*key), "{key}");
        }
        assert_eq!(color_token("accent"), "color.accent.$root");
        assert_eq!(color_token("window_bg"), "color.window.bg");
        assert_eq!(color_key("color.window_bg"), Some("window_bg"));
        for spec in STYLE_TOKENS {
            assert!(themes::STYLE_KEYS.contains(&spec.key), "{} maps to no [style] key", spec.name);
        }
        assert_eq!(STYLE_TOKENS.len(), themes::STYLE_KEYS.len(), "each [style] key has its token");
    }

    #[test]
    fn unreadable_text_is_refused_and_low_contrast_said() {
        let white_text = r#"{ "color": { "$type": "color", "text": { "primary": { "$value": { "colorSpace": "srgb", "components": [1, 1, 1] } } } } }"#;
        let (t, _) = parse_files(None, None, Some(white_text));
        let issues = check_contrast(&t);
        assert!(issues.iter().any(|i| i.error && i.at.contains("light mode")), "white text on the light glass: {issues:?}");
        let (t, _) = parse_files(None, Some(white_text), None);
        assert!(!super::super::has_error(&check_contrast(&t)), "white text on the dark glass reads");
    }
}
