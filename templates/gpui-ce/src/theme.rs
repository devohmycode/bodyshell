//! The palette and the look: Graphite, the built-in one. The window is a glass of neutral greys, near black in the
//! dark and pale grey in the light, and the page rests on it with no card around it; what floats over the page
//! (menus, dialogs, islands) is frosted: a tint over a blur of what is under it, which gpui-ce draws inside the window
//! ([`Glass`]), with a thin sheen of light along its top edge. Corners are smoothed (squircles) and the accent is
//! blue. A pure black (OLED) variant lets nothing through.
//!
//! The themes of the library (`themes::BUILT_IN`: Verre teinté, Vice City, Nord ...) and the user's theme folders lay
//! their colours over this palette and may change the shapes and fonts, [`Style`]. The palette's shape and the theme
//! folders come from rustyfiles (`rf-app/src/theme.rs`, MIT).
//!
//! The look reads the appearance chosen (light or dark, material, glass, tint) through [`set_source`], which the
//! app's settings call at start-up; without it, it takes [`Appearance::default`]. So this file, with `accent.rs`,
//! `i18n.rs` and `controls.rs`, works in a project that has none of the template's settings.

use std::cell::Cell;
use std::sync::RwLock;

use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;
use serde::{Deserialize, Serialize};


/// Optional 3-stop diagonal background gradient for a theme's window surface.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct WindowGradient {
    /// Angle in CSS degrees (`135` = top-left to bottom-right).
    pub angle: f32,
    pub start: Hsla,
    pub mid: Hsla,
    pub end: Hsla,
}

#[derive(Clone, Copy)]
pub struct Palette {
    pub dark: bool,
    /// Whether menus, dialogs and islands blur what is under them (the "Frosted glass" setting).
    pub glass: bool,
    /// Whether the cards on the page blur what is under them (the "Glass cards" setting).
    pub card_glass: bool,
    /// Whether things move (the "Animations" setting, or the system's preference): a shimmer stays still without.
    pub animations: bool,
    /// Optional multi-stop GPU background gradient painted across the window root (replaces flat `window_bg`).
    pub bg_gradient: Option<WindowGradient>,
    /// The window's scrim over the system's material (semi-transparent so the desktop's colour shows through).
    pub window_bg: Hsla,
    /// What the window wears where nothing shows through it (no material, or the "Uni" one): a solid colour.
    pub window_opaque: Hsla,
    pub titlebar_bg: Hsla,
    pub sidebar_bg: Hsla,
    /// The page's card, set into the window.
    pub content_bg: Hsla,
    /// Opaque surface of a menu, a list or a dialog when nothing is frosted.
    pub card_bg: Hsla,
    /// A bar with controls in it that no other layer backs.
    pub bar_bg: Hsla,
    /// Cards that sit on the page: lenses of the glass, a little lighter than it.
    pub tile_bg: Hsla,
    pub tile_hover: Hsla,
    /// Edges, and the groove of a slider, a progress bar or a gauge.
    pub border: Hsla,
    pub divider: Hsla,
    pub text: Hsla,
    pub text_secondary: Hsla,
    pub text_tertiary: Hsla,
    pub accent: Hsla,
    /// Text and glyphs drawn on the accent.
    pub accent_text: Hsla,
    pub hover: Hsla,
    pub pressed: Hsla,
    pub selection: Hsla,
    pub selection_border: Hsla,
    pub tab_active: Hsla,
    pub danger: Hsla,
    /// The tone of a note that informs.
    pub info: Hsla,
    /// The tone of what went well, and of what needs care (toasts, alerts, badges).
    pub success: Hsla,
    pub warning: Hsla,
    /// The main button: the text's own ink, with the window's colour for its label.
    pub primary_bg: Hsla,
    pub primary_text: Hsla,
    /// The neutral button, a list's face.
    pub secondary_bg: Hsla,
    pub secondary_hover: Hsla,
    /// A button for what cannot be undone, and its label.
    pub destructive_bg: Hsla,
    /// A text field, cut into the glass, and its edge: that of a list, a check box and a round option too.
    pub field_bg: Hsla,
    pub field_edge: Hsla,
    /// The track of a switch that is off.
    pub switch_track: Hsla,
    /// The tint of a menu's or a dialog's glass, over the blur.
    pub menu_tint: Hsla,
    /// The tint of an island's glass (a bar of controls resting over the page).
    pub island_tint: Hsla,
    /// What dims the window under a dialog.
    pub scrim: Hsla,
    /// The colour of the shadow under a menu or a dialog.
    pub shadow: Hsla,
    /// The colour of the shadow under an island.
    pub island_shadow: Hsla,
}

pub fn hex(c: u32) -> Hsla {
    rgb_to_hsla(rgb(c))
}

pub fn hexa(c: u32, a: f32) -> Hsla {
    let mut h = rgb_to_hsla(rgb(c));
    h.alpha = a;
    h
}

/// `0xRRGGBB` of a colour (its alpha left out).
pub fn hex_of(c: Hsla) -> u32 {
    let rgb = hsla_to_rgba(c);
    let byte = |v: f32| (v.clamp(0., 1.) * 255.).round() as u32;
    (byte(rgb.red) << 16) | (byte(rgb.green) << 8) | byte(rgb.blue)
}

/// `0xRRGGBBAA`: a colour with its alpha, as theme folders write it.
pub fn hex8(c: u32) -> Hsla {
    rgb_to_hsla(rgba(c))
}

/// The ink that reads on a fill (`0xRRGGBB`): white where it stands out 3 to 1, a deep amber-black elsewhere. Pure.
pub fn ink_on(fill: u32) -> Hsla {
    let channel = |shift: u32| {
        let v = ((fill >> shift) & 0xFF) as f32 / 255.0;
        if v <= 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) }
    };
    let luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
    if luminance > 0.3 { hex(0x1C1206) } else { hex(0xFFFFFF) }
}

/// WCAG's contrast ratio between two opaque colours, from 1 to 21.
pub fn contrast(a: Hsla, b: Hsla) -> f32 {
    fn luminance(c: Hsla) -> f32 {
        let rgb = hsla_to_rgba(c);
        let ch = |v: f32| if v <= 0.03928 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) };
        0.2126 * ch(rgb.red) + 0.7152 * ch(rgb.green) + 0.0722 * ch(rgb.blue)
    }
    let (la, lb) = (luminance(a), luminance(b));
    let (hi, lo) = if la > lb { (la, lb) } else { (lb, la) };
    (hi + 0.05) / (lo + 0.05)
}

/// A colour laid over an opaque one, by its alpha.
pub fn over(top: Hsla, under: Hsla) -> Hsla {
    mix(under, opaque(top), top.alpha)
}

pub fn opaque(c: Hsla) -> Hsla {
    Hsla { alpha: 1.0, ..c }
}

/// The opaque colour `share` of the way from `a` to `b`.
pub fn mix(a: Hsla, b: Hsla, share: f32) -> Hsla {
    let (a, b) = (hsla_to_rgba(a), hsla_to_rgba(b));
    let part = |x: f32, y: f32| x + (y - x) * share;
    rgb_to_hsla(Rgba::new(part(a.red, b.red), part(a.green, b.green), part(a.blue, b.blue), 1.0))
}

/// The accent of Graphite: a soft blue in the dark (with a dark ink on it), a deeper one in the light (white on it).
pub const ACCENT_DARK: u32 = 0x6EA8FE;
pub const ACCENT_LIGHT: u32 = 0x2563EB;

/// How the navigation pane marks the page shown.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum NavSelected {
    /// The row's text and icon in the accent, a little heavier.
    #[default]
    Accent,
    /// The row's text and icon in the text's own ink.
    Text,
}

/// How the "Accent" button is filled.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AccentButton {
    /// A wash of the accent, the label in the accent.
    #[default]
    Wash,
    /// The accent itself, the label in the ink that reads on it.
    Solid,
}

/// A shadow's shape, in px: how far it drops, how far it blurs and how far it spreads (less than 0 tucks it in).
/// Written `[drop, blur, spread]` in `theme.toml` and in the settings.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Depth(pub f32, pub f32, pub f32);

/// The bounds of each number of the style, as `theme.toml` and the settings may give it.
pub mod bounds {
    use std::ops::RangeInclusive;
    pub const RADIUS: RangeInclusive<f32> = 0.0..=40.0;
    pub const SMOOTHING: RangeInclusive<f32> = 0.0..=1.0;
    pub const BLUR: RangeInclusive<f32> = 0.0..=64.0;
    pub const DEPTH: RangeInclusive<f32> = -64.0..=128.0;
    pub const TITLE_SIZE: RangeInclusive<f32> = 16.0..=48.0;
    pub const TITLE_WEIGHT: RangeInclusive<f32> = 100.0..=900.0;
    pub const TITLE_TRACKING: RangeInclusive<f32> = -3.0..=3.0;
    pub const ROW_HEIGHT: RangeInclusive<f32> = 20.0..=44.0;
    pub const TITLEBAR_HEIGHT: RangeInclusive<f32> = 28.0..=64.0;
    pub const SIDEBAR_WIDTH: RangeInclusive<f32> = 160.0..=360.0;
    pub const PAGE_PADDING: RangeInclusive<f32> = 8.0..=72.0;
    pub const WINDOW_TINT: RangeInclusive<f32> = 0.0..=100.0;
    pub const FONT_SCALE: RangeInclusive<f32> = 75.0..=175.0;
}

/// The shapes, fonts, window materials and appearance details of the look: Graphite's by default, which a theme's
/// `[style]` table may change (`themes::parse_style`), and the user's settings over both ([`StyleOverrides`]).
#[derive(Clone, Debug, PartialEq)]
pub struct Style {
    /// Light, dark, pure black (OLED), or follow the system.
    pub theme: ThemePref,
    /// The material behind the window (Windows 11 22H2 and later; opaque elsewhere).
    pub backdrop: BackdropPref,
    /// How much the window's tint hides its material, in percent (under [`MIN_TINT`] counts as it); `None` keeps
    /// `window_bg`'s own alpha.
    pub window_tint: Option<u8>,
    /// Whether menus, dialogs and islands blur what is under them, inside the window.
    pub glass: bool,
    /// Whether cards on the page blur what is under them, inside the window.
    pub card_glass: bool,
    /// Whether animations run (or follow the system's preference).
    pub animations: AnimPref,
    /// Text size in percent of the 13 px default (75 to 175).
    pub font_scale: u32,
    /// Whether providers and agents wear their own colours.
    pub provider_colors: bool,
    /// Whether frost grows from the corners of the prompt input.
    pub prompt_frost: bool,
    /// The interface's font, unless the user chose one in Appearance.
    pub font: String,
    /// The font of code, paths and figures; `system` for the system's own (Consolas, Menlo, DejaVu Sans Mono).
    pub mono: String,
    /// Corner of the cards on the page, of an island and of the page's card when there is one.
    pub radius: f32,
    /// Corner of buttons, fields, rows and menus.
    pub radius_small: f32,
    /// Corner of a dialog.
    pub radius_dialog: f32,
    /// How far corners are smoothed into squircles, from 0 (circular) to 1.
    pub smoothing: f32,
    /// Whether the page sits in a card set into the window (with a gap round it) or rests on the glass itself.
    pub page_card: bool,
    /// Whether glass panels and cards wear a thin line of light along their top edge.
    pub sheen: bool,
    /// How far a menu's, a list's or a dialog's glass blurs what is under it, in px.
    pub blur_menu: f32,
    /// How far an island's glass blurs what is under it, in px.
    pub blur_island: f32,
    /// The shadow under a menu or a dialog.
    pub menu_depth: Depth,
    /// The shadow under an island.
    pub island_depth: Depth,
    /// A page's title: optional display font family (empty inherits `font`), its size in px at the normal text size,
    /// its weight (100 to 900) and the room between its letters in px (less than 0 draws them closer).
    pub title_font: String,
    pub title_size: f32,
    pub title_weight: f32,
    pub title_tracking: f32,
    /// How the navigation pane marks the page shown.
    pub nav_selected: NavSelected,
    /// How the "Accent" button is filled.
    pub accent_button: AccentButton,
    /// Height of a row: of the navigation pane, of a menu, of a list.
    pub row_height: f32,
    /// Height of the title bar.
    pub titlebar_height: f32,
    /// Width of the navigation pane when it is open.
    pub sidebar_width: f32,
    /// The room at the left and right of the page's text.
    pub page_padding: f32,
}

/// The family the interface is set in when neither the user nor a theme folder chooses one. It and [`MONO`] are built
/// into the app (`fonts.rs`); where they are not, the system puts its own in their place.
pub const SANS: &str = "Instrument Sans";
/// The family code, paths and figures are set in, unless a theme folder chooses another.
pub const MONO: &str = "JetBrains Mono";
/// The monospace face every system has, which a theme or the user asks for as `system`.
pub const SYSTEM_MONO: &str = if cfg!(windows) {
    "Consolas"
} else if cfg!(target_os = "macos") {
    "Menlo"
} else {
    "DejaVu Sans Mono"
};

impl Default for Style {
    fn default() -> Self {
        Self {
            theme: ThemePref::System,
            backdrop: BackdropPref::Acrylic,
            window_tint: None,
            glass: true,
            card_glass: false,
            animations: AnimPref::System,
            font_scale: 100,
            provider_colors: true,
            prompt_frost: false,
            font: SANS.into(),
            mono: MONO.into(),
            radius: 16.,
            radius_small: 10.,
            radius_dialog: 22.,
            smoothing: 0.6,
            page_card: false,
            sheen: true,
            blur_menu: 20.,
            blur_island: 24.,
            menu_depth: Depth(14., 44., -4.),
            island_depth: Depth(6., 18., -6.),
            title_font: String::new(),
            title_size: 30.,
            title_weight: 700.,
            title_tracking: -0.45,
            nav_selected: NavSelected::Accent,
            accent_button: AccentButton::Wash,
            row_height: 28.,
            titlebar_height: 40.,
            sidebar_width: 224.,
            page_padding: 32.,
        }
    }
}

/// The user's changes to the style (Settings > Appearance, `[style]` in `settings.toml`): each one left out follows
/// the theme. The same keys as a theme's `[style]`; a corner `radius` alone brings the small and the dialog corners
/// with it, in the theme's proportions.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct StyleOverrides {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub theme: Option<ThemePref>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub backdrop: Option<BackdropPref>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub window_tint: Option<u8>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub glass: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub card_glass: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub animations: Option<AnimPref>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub font_scale: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub provider_colors: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub prompt_frost: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mono: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub radius: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub radius_small: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub radius_dialog: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub smoothing: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub page_card: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sheen: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub blur_menu: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub blur_island: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub menu_depth: Option<Depth>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub island_depth: Option<Depth>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title_font: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title_size: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title_weight: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title_tracking: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub nav_selected: Option<NavSelected>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub accent_button: Option<AccentButton>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub row_height: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub titlebar_height: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sidebar_width: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub page_padding: Option<f32>,
}

impl StyleOverrides {
    /// The style with the user's changes over it, each kept within its bounds. Pure.
    pub fn apply(&self, mut s: Style) -> Style {
        use std::ops::RangeInclusive;
        let fit = |v: Option<f32>, range: RangeInclusive<f32>, slot: &mut f32| {
            if let Some(v) = v.filter(|v| v.is_finite()) {
                *slot = v.clamp(*range.start(), *range.end());
            }
        };
        let fit_depth = |d: Option<Depth>, slot: &mut Depth| {
            if let Some(Depth(a, b, c)) = d {
                let (lo, hi) = (*bounds::DEPTH.start(), *bounds::DEPTH.end());
                *slot = Depth(a.clamp(lo, hi), b.clamp(0., hi), c.clamp(lo, hi));
            }
        };
        if let Some(v) = self.theme {
            s.theme = v;
        }
        if let Some(v) = self.backdrop {
            s.backdrop = v;
        }
        if let Some(v) = self.window_tint {
            s.window_tint = Some(v.min(100));
        }
        if let Some(v) = self.glass {
            s.glass = v;
        }
        if let Some(v) = self.card_glass {
            s.card_glass = v;
        }
        if let Some(v) = self.animations {
            s.animations = v;
        }
        if let Some(v) = self.font_scale {
            s.font_scale = v.clamp(*bounds::FONT_SCALE.start() as u32, *bounds::FONT_SCALE.end() as u32);
        }
        if let Some(v) = self.provider_colors {
            s.provider_colors = v;
        }
        if let Some(v) = self.prompt_frost {
            s.prompt_frost = v;
        }
        if let Some(mono) = self.mono.as_ref().map(|m| m.trim()).filter(|m| !m.is_empty()) {
            s.mono = mono.to_string();
        }
        if let Some(r) = self.radius.filter(|r| r.is_finite()) {
            // the small and the dialog corners follow, in the theme's proportions (Graphite's if it has none)
            let r = r.clamp(*bounds::RADIUS.start(), *bounds::RADIUS.end());
            let (small, dialog) = if s.radius > 0. { (s.radius_small / s.radius, s.radius_dialog / s.radius) } else { (0.625, 1.375) };
            s.radius = r;
            s.radius_small = (r * small).round().min(*bounds::RADIUS.end());
            s.radius_dialog = (r * dialog).round().min(*bounds::RADIUS.end());
        }
        fit(self.radius_small, bounds::RADIUS, &mut s.radius_small);
        fit(self.radius_dialog, bounds::RADIUS, &mut s.radius_dialog);
        fit(self.smoothing, bounds::SMOOTHING, &mut s.smoothing);
        if let Some(b) = self.page_card {
            s.page_card = b;
        }
        if let Some(b) = self.sheen {
            s.sheen = b;
        }
        fit(self.blur_menu, bounds::BLUR, &mut s.blur_menu);
        fit(self.blur_island, bounds::BLUR, &mut s.blur_island);
        fit_depth(self.menu_depth, &mut s.menu_depth);
        fit_depth(self.island_depth, &mut s.island_depth);
        if let Some(tf) = self.title_font.as_ref().map(|f| f.trim()).filter(|f| !f.is_empty()) {
            s.title_font = tf.to_string();
        }
        fit(self.title_size, bounds::TITLE_SIZE, &mut s.title_size);
        fit(self.title_weight, bounds::TITLE_WEIGHT, &mut s.title_weight);
        fit(self.title_tracking, bounds::TITLE_TRACKING, &mut s.title_tracking);
        if let Some(v) = self.nav_selected {
            s.nav_selected = v;
        }
        if let Some(v) = self.accent_button {
            s.accent_button = v;
        }
        fit(self.row_height, bounds::ROW_HEIGHT, &mut s.row_height);
        fit(self.titlebar_height, bounds::TITLEBAR_HEIGHT, &mut s.titlebar_height);
        fit(self.sidebar_width, bounds::SIDEBAR_WIDTH, &mut s.sidebar_width);
        fit(self.page_padding, bounds::PAGE_PADDING, &mut s.page_padding);
        s
    }
}

/// The theme folder's style (the built-in one with its `[style]` over it), the user layer's tokens (a font and changes
/// to the style: `custom::tokens`), the user's changes, and all of them together.
static THEME_STYLE: RwLock<Option<Style>> = RwLock::new(None);
static LAYER_STYLE: RwLock<Option<(Option<String>, StyleOverrides)>> = RwLock::new(None);
static OVERRIDES: RwLock<Option<StyleOverrides>> = RwLock::new(None);
static STYLE: RwLock<Option<Style>> = RwLock::new(None);
static BODY_PX: RwLock<f32> = RwLock::new(13.0);

/// Sets the effective body text size (in px) so fixed-height rows grow automatically at large text sizes.
pub fn set_body_px(size_px: f32) {
    if let Ok(mut b) = BODY_PX.write() {
        *b = size_px.clamp(10.0, 26.0);
    }
}

fn body_px() -> f32 {
    BODY_PX.read().ok().map(|b| *b).unwrap_or(13.0)
}

/// The style in use: Graphite's, the theme's changes over it, the user layer's, then the user's.
pub fn style() -> Style {
    STYLE.read().ok().and_then(|s| s.clone()).unwrap_or_default()
}

/// The theme's style with the user layer's tokens over it, without the user's own changes: what a setting goes back
/// to.
pub fn theme_style() -> Style {
    let folder = THEME_STYLE.read().ok().and_then(|s| s.clone()).unwrap_or_default();
    match LAYER_STYLE.read().ok().and_then(|l| l.clone()) {
        Some((font, overrides)) => {
            let mut s = overrides.apply(folder);
            if let Some(font) = font.map(|f| f.trim().to_string()).filter(|f| !f.is_empty()) {
                s.font = font;
            }
            s
        }
        None => folder,
    }
}

/// Sets the user layer's font and changes to the style (from its tokens).
pub fn set_layer_style(font: Option<String>, overrides: StyleOverrides) {
    if let Ok(mut l) = LAYER_STYLE.write() {
        *l = Some((font, overrides));
    }
    merge_style();
}

/// Sets the theme folder's style (read by `themes`).
pub fn set_style(style: Style) {
    if let Ok(mut s) = THEME_STYLE.write() {
        *s = Some(style);
    }
    merge_style();
}

/// Sets the user's changes to the style (from the settings).
pub fn set_overrides(overrides: StyleOverrides) {
    if let Ok(mut o) = OVERRIDES.write() {
        *o = Some(overrides);
    }
    merge_style();
}

fn merge_style() {
    let merged = OVERRIDES.read().ok().and_then(|o| o.clone()).unwrap_or_default().apply(theme_style());
    if let Ok(mut s) = STYLE.write() {
        *s = Some(merged);
    }
}

fn read_style<T>(f: impl Fn(&Style) -> T) -> T {
    match STYLE.read().ok().as_ref().and_then(|s| s.as_ref().map(&f)) {
        Some(v) => v,
        None => f(&Style::default()),
    }
}

/// Corner radius of the cards on the page and of an island.
pub fn radius() -> Pixels {
    px(read_style(|s| s.radius))
}

/// Corner radius of buttons, fields, rows and menus.
pub fn radius_sm() -> Pixels {
    px(read_style(|s| s.radius_small))
}

/// Corner radius of a dialog.
pub fn radius_dialog() -> Pixels {
    px(read_style(|s| s.radius_dialog))
}

/// How far corners are smoothed (0: circular).
pub fn smoothing() -> f32 {
    read_style(|s| s.smoothing.clamp(0., 1.))
}

/// Height of a row: of the navigation pane, of a menu, of a list.
/// Automatically grows at larger body text sizes so labels never clip vertically.
pub fn row_h() -> Pixels {
    px(read_style(|s| s.row_height).max(body_px() + 14.0))
}

/// Height of the title bar.
pub fn titlebar_h() -> Pixels {
    px(read_style(|s| s.titlebar_height))
}

/// Width of the navigation pane when it is open, in px.
pub fn nav_width() -> f32 {
    read_style(|s| s.sidebar_width)
}

/// The room at the left and right of the page's text, in px.
pub fn page_padding() -> f32 {
    read_style(|s| s.page_padding)
}

/// The family code, paths and figures are set in: the style's, or the system's own for `system`.
pub fn mono_family() -> String {
    let mono = read_style(|s| s.mono.clone());
    if mono.eq_ignore_ascii_case("system") { SYSTEM_MONO.to_string() } else { mono }
}

/// The thin line of light along the top edge of a glass panel or a card: brightest in its middle, fading to nothing
/// at both ends. Put it as the last child of the panel (it is absolute, over the panel's top hairline). `None` when
/// the style has no sheen.
pub fn sheen(p: &Palette) -> Option<AnyElement> {
    if !read_style(|s| s.sheen) {
        return None;
    }
    let light = if p.dark { hexa(0xFFFFFF, 0.38) } else { hexa(0xFFFFFF, 1.0) };
    let clear = hexa(0xFFFFFF, 0.0);
    Some(
        div()
            .absolute()
            .top_0()
            .left(relative(0.12))
            .right(relative(0.12))
            .h(px(1.))
            .flex()
            .child(div().flex_1().h_full().bg(linear_gradient(90., linear_color_stop(clear, 0.), linear_color_stop(light, 1.))))
            .child(div().flex_1().h_full().bg(linear_gradient(90., linear_color_stop(light, 0.), linear_color_stop(clear, 1.))))
            .into_any_element(),
    )
}

/// The theme chosen: light, dark, pure black, or the system's.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ThemePref {
    /// Follow the system's light / dark setting.
    #[default]
    System,
    Light,
    Dark,
    /// Pure black, for OLED screens.
    Black,
}

/// The material behind the window (Windows 11 22H2 and later; opaque elsewhere).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BackdropPref {
    Mica,
    MicaAlt,
    /// The blur of what is behind the window: the glass the look is made for.
    #[default]
    Acrylic,
    /// No material: the palette paints an opaque window.
    Solid,
}

/// Whether animations run: follow the system's setting, always on, or always off.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AnimPref {
    /// Follow the system's "Animation effects" setting.
    #[default]
    System,
    On,
    Off,
}

/// What the look reads from the app's appearance settings. Without them (no [`set_source`]), the defaults: the
/// system's light or dark, frosted glass, the theme's own tint, animations, an opaque window, and five seconds for a
/// toast.
#[derive(Clone, Debug, PartialEq)]
pub struct Appearance {
    pub theme: ThemePref,
    pub backdrop: BackdropPref,
    /// Whether menus, dialogs and islands blur what is under them.
    pub glass: bool,
    /// Whether the cards on the page blur what is under them.
    pub card_glass: bool,
    /// How much the window's tint hides its material, in percent; none for the theme's own.
    pub window_tint: Option<u8>,
    /// Whether things move: the spinner, the progress bar.
    pub animations: bool,
    /// Whether the system puts a material behind a window (Mica, Acrylic: Windows 11 22H2 and later).
    pub materials: bool,
    /// How long a toast stays on screen; none until it is closed.
    pub toast_life: Option<std::time::Duration>,
}

impl Default for Appearance {
    fn default() -> Self {
        Self {
            theme: ThemePref::System,
            backdrop: BackdropPref::Acrylic,
            glass: true,
            card_glass: false,
            window_tint: None,
            animations: true,
            materials: false,
            toast_life: Some(std::time::Duration::from_secs(5)),
        }
    }
}

/// Where the look finds the appearance chosen, and the colours that come over the theme's.
struct Source {
    appearance: fn(&App) -> Appearance,
    colors: fn(&mut Palette, &Appearance),
}

impl Global for Source {}

/// Tells the look where the app keeps its appearance settings, and what colours it lays over the theme's (a theme
/// folder's, a user layer's). Call it once at start-up; without it the look takes [`Appearance::default`].
pub fn set_source(cx: &mut App, appearance: fn(&App) -> Appearance, colors: fn(&mut Palette, &Appearance)) {
    cx.set_global(Source { appearance, colors });
}

/// The appearance chosen (see [`set_source`]).
pub fn appearance(cx: &App) -> Appearance {
    cx.try_global::<Source>().map(|s| (s.appearance)(cx)).unwrap_or_default()
}

/// What floats over the page: two kinds of glass.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Glass {
    /// A popover's panel: a menu, a list, a dialog.
    Menu,
    /// A bar of controls resting over the content.
    Island,
}

impl Glass {
    /// How far the glass blurs what is under it, in px.
    pub fn blur(self) -> Pixels {
        px(match self {
            Glass::Menu => read_style(|s| s.blur_menu),
            Glass::Island => read_style(|s| s.blur_island),
        })
    }
}

impl Palette {
    /// Graphite in the light: a pale grey glass, near-black ink, blue accent.
    pub fn light() -> Self {
        let accent = crate::accent::override_color().unwrap_or(ACCENT_LIGHT);
        let ink = ink_on(accent);
        Self {
            dark: false,
            glass: true,
            card_glass: false,
            animations: true,
            bg_gradient: None,
            window_bg: hex8(0xF2F2F4B8),
            window_opaque: hex(0xF3F3F5),
            titlebar_bg: hexa(0xF2F2F4, 0.0),
            sidebar_bg: hexa(0xF2F2F4, 0.0),
            content_bg: hexa(0xF2F2F4, 0.0),
            card_bg: hex(0xFAFAFB),
            bar_bg: hexa(0xFAFAFB, 0.0),
            tile_bg: hex8(0xFFFFFF8C),
            tile_hover: hex8(0xFFFFFFC7),
            border: hex8(0x0000001F),
            divider: hex8(0x00000014),
            text: hex(0x1B1B1F),
            text_secondary: hexa(0x1B1B1F, 0.74),
            text_tertiary: hexa(0x1B1B1F, 0.62),
            accent: hex(accent),
            accent_text: ink,
            hover: hex8(0x0000000D),
            pressed: hex8(0x00000017),
            selection: hexa(accent, 0.12),
            selection_border: hexa(accent, 0.55),
            tab_active: hex8(0x0000001A),
            danger: hex(0xA63A2A),
            info: hex(0x1A619F),
            success: hex(0x1B6B45),
            warning: hex(0x825300),
            primary_bg: hex(accent),
            primary_text: ink,
            secondary_bg: hex8(0x0000000F),
            secondary_hover: hex8(0x0000001A),
            destructive_bg: hex(0xB9412F),
            field_bg: hex8(0xFFFFFF99),
            field_edge: hex8(0x00000088),
            switch_track: hex8(0x0000006E),
            menu_tint: hex8(0xF7F7F88C),
            island_tint: hex8(0xF7F7F899),
            scrim: hex8(0x00000033),
            shadow: hex8(0x00000029),
            island_shadow: hex8(0x0000001F),
        }
    }

    /// Graphite in the dark: a near-black glass, pale grey ink, blue accent.
    pub fn dark() -> Self {
        let accent = crate::accent::override_color().unwrap_or(ACCENT_DARK);
        let ink = ink_on(accent);
        Self {
            dark: true,
            glass: true,
            card_glass: false,
            animations: true,
            bg_gradient: None,
            window_bg: hex8(0x141416C7),
            window_opaque: hex(0x161618),
            titlebar_bg: hexa(0x141416, 0.0),
            sidebar_bg: hexa(0x141416, 0.0),
            content_bg: hexa(0x141416, 0.0),
            card_bg: hex(0x1E1E21),
            bar_bg: hexa(0x1E1E21, 0.0),
            tile_bg: hex8(0xFFFFFF0F),
            tile_hover: hex8(0xFFFFFF1A),
            border: hex8(0xFFFFFF1F),
            divider: hex8(0xFFFFFF12),
            text: hex(0xEDEDEF),
            text_secondary: hexa(0xEDEDEF, 0.68),
            text_tertiary: hexa(0xEDEDEF, 0.54),
            accent: hex(accent),
            accent_text: ink,
            hover: hex8(0xFFFFFF0F),
            pressed: hex8(0xFFFFFF1A),
            selection: hexa(accent, 0.15),
            selection_border: hexa(accent, 0.6),
            tab_active: hex8(0xFFFFFF1A),
            danger: hex(0xFF8F7A),
            info: hex(0x6CC3F0),
            success: hex(0x6FD39B),
            warning: hex(0xF2C14E),
            primary_bg: hex(accent),
            primary_text: ink,
            secondary_bg: hex8(0xFFFFFF14),
            secondary_hover: hex8(0xFFFFFF21),
            destructive_bg: hex(0xC9483A),
            field_bg: hex8(0x00000052),
            field_edge: hex8(0xFFFFFF74),
            switch_track: hex8(0xFFFFFF60),
            menu_tint: hex8(0x1C1C1F40),
            island_tint: hex8(0x1E1E21BF),
            scrim: hex8(0x00000066),
            shadow: hex8(0x00000066),
            island_shadow: hex8(0x00000066),
        }
    }

    /// Pure black for OLED screens: nothing shows through the window, edges are a little stronger.
    pub fn black() -> Self {
        Self {
            bg_gradient: None,
            window_bg: hex(0x000000),
            window_opaque: hex(0x000000),
            content_bg: hexa(0xFFFFFF, 0.0),
            card_bg: hex(0x0A0C0C),
            tile_bg: hexa(0xFFFFFF, 0.05),
            tile_hover: hexa(0xFFFFFF, 0.09),
            border: hexa(0xFFFFFF, 0.16),
            divider: hexa(0xFFFFFF, 0.12),
            text: hex(0xFFFFFF),
            text_secondary: hexa(0xFFFFFF, 0.72),
            text_tertiary: hexa(0xFFFFFF, 0.56),
            menu_tint: hexa(0x000000, 0.55),
            island_tint: hexa(0x0A0C0C, 0.85),
            ..Self::dark()
        }
    }

    /// The palette a window wears now: the theme chosen (or the system's), the colours the app lays over it (its
    /// theme folder's, its user layer's: see [`set_source`]), and the window made solid when nothing shows through it.
    pub fn for_window(window: &Window, cx: &App) -> Self {
        let s = &appearance(cx);
        let system_dark = matches!(window.appearance(), WindowAppearance::Dark | WindowAppearance::VibrantDark);
        let mut p = match s.theme {
            ThemePref::Light => Self::light(),
            ThemePref::Dark => Self::dark(),
            ThemePref::Black => Self::black(),
            ThemePref::System => {
                if system_dark {
                    Self::dark()
                } else {
                    Self::light()
                }
            }
        };
        p.glass = s.glass;
        p.card_glass = s.card_glass;
        p.animations = s.animations;
        let shows_through = window_shows_through(s);
        if let Some(source) = cx.try_global::<Source>() {
            (source.colors)(&mut p, s);
        }
        if !shows_through {
            // nothing shows through: the window's solid colour (a theme folder's included), pure black for OLED
            p.window_bg = if s.theme == ThemePref::Black { hex(0x000000) } else { p.window_opaque };
        } else {
            // the tint chosen in Appearance, over the theme's colour (a theme folder's included)
            p.window_bg = with_tint(p.window_bg, s.window_tint);
        }
        p
    }

    /// The fill of a glass and how far it blurs what is under it: its tint over the blur, or, with the "Frosted glass"
    /// setting off, the opaque fill and no blur.
    pub fn glass_fill(&self, kind: Glass) -> (Hsla, Pixels) {
        if !self.glass {
            return (self.card_bg, px(0.));
        }
        match kind {
            Glass::Menu => (self.menu_tint, kind.blur()),
            Glass::Island => (self.island_tint, kind.blur()),
        }
    }

    /// The shadow under a menu or a dialog: deep and soft in Graphite (the style's `menu_depth`).
    pub fn menu_shadow(&self) -> Vec<BoxShadow> {
        shadow_of(self.shadow, read_style(|s| s.menu_depth))
    }

    /// The shadow under an island: close, so it seems to float just above the page (the style's `island_depth`).
    pub fn island_shadow(&self) -> Vec<BoxShadow> {
        shadow_of(self.island_shadow, read_style(|s| s.island_depth))
    }

    /// The keyboard's ring: the accent, or the text's ink where the accent is too close to the page, to an alert or to the
    /// face of the control the ring goes round, to be seen (a soft one, in the light).
    pub fn focus_ring(&self) -> Hsla {
        thread_local! {
            /// The last one worked out, and what from: every control asks for it at each draw.
            static LAST: Cell<Option<([Hsla; 14], Hsla)>> = const { Cell::new(None) };
        }
        let [start, mid, end] = self.bg_gradient.map_or([self.window_bg; 3], |g| [g.start, g.mid, g.end]).map(opaque);
        let tones = [self.info, self.success, self.warning, self.danger];
        let from = [
            self.accent, self.text, self.window_opaque, start, mid, end, self.tile_bg, self.secondary_bg, self.field_bg, self.selection, tones[0], tones[1], tones[2], tones[3],
        ];
        if let Some((_, ring)) = LAST.get().filter(|(last, _)| *last == from) {
            return ring;
        }
        let seen = |ground: Hsla| contrast(self.accent, ground) >= 3.0;
        let faces = [transparent_black(), self.secondary_bg, self.field_bg, self.selection, self.accent.opacity(CHOSEN)];
        let on = |ground: Hsla| {
            let mut alerts = tones.iter().map(|tone| over(tone.opacity(ALERT), ground));
            faces.iter().all(|face| seen(over(*face, ground))) && alerts.all(|alert| seen(alert) && seen(over(self.secondary_bg, alert)))
        };
        let shows = [self.window_opaque, start, mid, end].iter().all(|window| on(*window) && on(over(self.tile_bg, *window)));
        let ring = if shows { self.accent } else { self.text };
        LAST.set(Some((from, ring)));
        ring
    }
}

fn shadow_of(color: Hsla, Depth(drop, blur, spread): Depth) -> Vec<BoxShadow> {
    if color.alpha <= 0. {
        return Vec::new();
    }
    vec![BoxShadow { color: color.into(), offset: point(px(0.), px(drop)), blur_radius: px(blur.max(0.)), spread_radius: px(spread), inset: false }]
}

/// Whether something shows through the window, so that its tint can be chosen: a material behind it (Mica or
/// Acrylic, where the system has them) and a theme other than pure black.
pub fn window_shows_through(s: &Appearance) -> bool {
    s.theme != ThemePref::Black && s.backdrop != BackdropPref::Solid && s.materials
}

/// The least opacity of the window's tint, in percent: under it, a bright or a dark desktop drowns the text.
pub const MIN_TINT: u8 = 60;

/// How much of its tone a badge has behind its text.
pub const WASH: f32 = 0.16;

/// How much of its tone an alert has behind its text.
pub const ALERT: f32 = 0.14;

/// How much of the accent a chosen row of a list or a table has behind its text.
pub const CHOSEN: f32 = 0.18;

/// The window's tint at the opacity chosen (in percent), or as the theme has it when none is; never less than
/// [`MIN_TINT`]. Pure.
pub fn with_tint(base: Hsla, tint: Option<u8>) -> Hsla {
    let wanted = tint.map_or(base.alpha, |percent| f32::from(percent) / 100.0);
    Hsla { alpha: wanted.clamp(f32::from(MIN_TINT) / 100.0, 1.0), ..base }
}

/// The opacity of a window's tint, in whole percent.
pub fn tint_percent(color: Hsla) -> u8 {
    (color.alpha.clamp(0.0, 1.0) * 100.0).round() as u8
}

/// Wears a glass: its tint over a blur of what is under it, a hairline edge, a sheen along its top and its shadow.
/// The corner's size is the caller's (its smoothing is the style's). With the "Frosted glass" setting off it is an
/// opaque panel with the same edge and shadow.
pub fn glass(panel: Div, p: &Palette, kind: Glass) -> Div {
    let (fill, blur) = p.glass_fill(kind);
    let panel = panel.bg(fill).border_1().rounded_smoothing(smoothing()).when(blur > px(0.), |d| d.backdrop_blur(blur)).children(sheen(p));
    match kind {
        Glass::Menu => panel.border_color(p.border).shadow(p.menu_shadow()),
        Glass::Island => panel.border_color(p.divider).shadow(p.island_shadow()),
    }
}

/// The blur a card on the page puts on what is under it: the islands' (the style's `blur_island`) with the "Glass
/// cards" setting on, none with it off. The blur reaches what the app draws under the card; the desktop behind the
/// window is the material's (Acrylic) to blur.
pub fn card_blur(p: &Palette) -> Pixels {
    if p.card_glass { Glass::Island.blur() } else { px(0.) }
}

/// The material a window may ask for: the one wanted where the system has materials, else opaque.
pub fn window_material(wanted: WindowBackgroundAppearance, cx: &App) -> WindowBackgroundAppearance {
    match wanted {
        WindowBackgroundAppearance::Transparent | WindowBackgroundAppearance::Opaque => wanted,
        _ if appearance(cx).materials => wanted,
        _ => WindowBackgroundAppearance::Opaque,
    }
}

/// Writes the window's first material into its options. gpui-ce names that field per system, each with the variants
/// the system has; a material the system lacks becomes plain transparency.
pub fn with_window_material(mut options: WindowOptions, wanted: WindowBackgroundAppearance) -> WindowOptions {
    use WindowBackgroundAppearance as W;
    #[cfg(target_os = "windows")]
    {
        options.windows_window_background = match wanted {
            W::Opaque => WindowsWindowBackground::Opaque,
            W::Transparent => WindowsWindowBackground::Transparent,
            W::Blurred => WindowsWindowBackground::Blurred,
            W::MicaBackdrop => WindowsWindowBackground::MicaBackdrop,
            W::MicaAltBackdrop => WindowsWindowBackground::MicaAltBackdrop,
        };
    }
    #[cfg(target_os = "macos")]
    {
        options.macos_window_background = match wanted {
            W::Opaque => MacosWindowBackground::Opaque,
            W::Transparent => MacosWindowBackground::Transparent,
            _ => MacosWindowBackground::Blurred,
        };
    }
    #[cfg(any(target_os = "linux", target_os = "freebsd"))]
    {
        options.linux_window_background = match wanted {
            W::Opaque => LinuxWindowBackground::Opaque,
            W::Transparent => LinuxWindowBackground::Transparent,
            _ => LinuxWindowBackground::Blurred,
        };
    }
    options
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's prelude brings a `test` attribute of its own)
    use super::{Appearance, MIN_TINT, Palette, ThemePref, contrast, hex, hexa, ink_on, tint_percent, window_shows_through, with_tint};

    #[test]
    fn the_accent_wears_the_ink_that_reads_on_it() {
        assert_eq!(ink_on(0xF0A04B), hex(0x1C1206), "dark ink on the dark theme's amber");
        assert_eq!(ink_on(0xA3540E), hex(0xFFFFFF), "white on the light theme's deeper amber");
        assert_eq!(ink_on(0x2346D8), hex(0xFFFFFF));
        assert_eq!(ink_on(0xE3F2F1), hex(0x1C1206));
        // (the colours a person may choose, one in 4,096)
        for fill in (0..0x1000).map(|c: u32| (c >> 8) * 0x11_0000 + (c >> 4 & 0xF) * 0x1100 + (c & 0xF) * 0x11) {
            let seen = contrast(ink_on(fill), hex(fill));
            assert!(seen >= 3.0, "{seen:.2} on #{fill:06X}");
        }
    }

    #[test]
    fn the_tint_chosen_replaces_only_the_opacity_of_the_window() {
        let dark = Palette::dark().window_bg;
        assert_eq!(tint_percent(dark), 78, "the dark glass lets a little over a fifth through");
        assert_eq!(tint_percent(Palette::light().window_bg), 72);
        assert_eq!(with_tint(dark, None), dark);
        let light_veil = with_tint(dark, Some(65));
        let mut expected = dark;
        expected.alpha = 0.65;
        assert_eq!(light_veil, expected, "the theme's colour stays, only its opacity changes");
        assert_eq!(tint_percent(with_tint(dark, Some(250))), 100);
        assert_eq!(tint_percent(with_tint(dark, Some(10))), MIN_TINT, "the text must stay readable");
        assert_eq!(tint_percent(with_tint(hexa(0x141416, 0.3), None)), MIN_TINT, "a theme's own tint is held to it too");
    }

    #[test]
    fn disabling_glass_uses_solid_cards_and_skips_blur() {
        for mut palette in [Palette::light(), Palette::dark()] {
            palette.glass = false;
            for kind in [super::Glass::Menu, super::Glass::Island] {
                let (fill, radius) = palette.glass_fill(kind);
                assert_eq!(fill.alpha, 1.);
                assert_eq!(f32::from(radius), 0.);
            }
        }
    }

    #[test]
    fn without_settings_the_window_is_opaque() {
        let alone = Appearance::default();
        assert!(!window_shows_through(&alone), "no material is known without the settings: the window is solid");
        let with_material = Appearance { materials: true, ..alone.clone() };
        assert!(window_shows_through(&with_material));
        assert!(!window_shows_through(&Appearance { theme: ThemePref::Black, ..with_material }), "pure black is always solid");
    }
}
