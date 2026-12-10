//! The palette: Windows 11 Fluent surfaces with soft corners, gentle fills and calm secondary text. Light, dark and a
//! pure black (OLED) variant; translucent surfaces so the window material (Mica, Acrylic) shows through.
//! From rustyfiles (`rf-app/src/theme.rs`, MIT), without its file-manager surfaces.
//!
//! A window wears the palette the app gives through [`set_source`], which the app's settings call at start-up (the
//! theme chosen, the material, the theme folder); without it, light or dark as the system is. So this file, with
//! `accent.rs`, `i18n.rs` and `controls.rs`, works in a project that has none of the template's settings.

use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

#[derive(Clone, Copy)]
pub struct Palette {
    pub dark: bool,
    /// Window background drawn over the material (semi-transparent so the backdrop shows through).
    pub window_bg: Hsla,
    pub titlebar_bg: Hsla,
    pub sidebar_bg: Hsla,
    pub content_bg: Hsla,
    /// Opaque surface for menus, dialogs and inputs that float over other content.
    pub card_bg: Hsla,
    /// A bar with controls in it that no other layer backs.
    pub bar_bg: Hsla,
    /// Cards that sit on the content layer: Fluent's translucent CardBackgroundFillColorDefault.
    pub tile_bg: Hsla,
    pub tile_hover: Hsla,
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
    /// Something that went well (a success toast, alert or badge).
    pub success: Hsla,
    /// Something to look at before going on (a warning toast, alert or badge).
    pub warning: Hsla,
}

pub fn hex(c: u32) -> Hsla {
    rgb(c).into()
}

pub fn hexa(c: u32, a: f32) -> Hsla {
    let mut h: Hsla = rgb(c).into();
    h.a = a;
    h
}

/// Corner radius of cards and panes.
pub const RADIUS: Pixels = px(8.);
/// Corner radius of buttons, fields and rows.
pub const RADIUS_SM: Pixels = px(6.);
/// Height of a list or navigation row.
pub const ROW_H: Pixels = px(30.);
/// Height of the title bar.
pub const TITLEBAR_H: Pixels = px(40.);

impl Palette {
    pub fn light() -> Self {
        // Fluent: `dark1` of the accent on light surfaces
        let accent = crate::accent::palette().map_or(0x005FB8, |p| p.dark1());
        Self {
            dark: false,
            window_bg: hexa(0xF3F3F3, 0.30),
            titlebar_bg: hexa(0xEBEBEB, 0.0),
            sidebar_bg: hexa(0xFFFFFF, 0.0),
            content_bg: hexa(0xFFFFFF, 0.50),
            card_bg: hex(0xF9F9F9),
            bar_bg: hexa(0xF9F9F9, 0.0),
            tile_bg: hexa(0xFFFFFF, 0.70),
            tile_hover: hexa(0xF9F9F9, 0.50),
            border: hexa(0x000000, 0.07),
            divider: hexa(0x000000, 0.07),
            text: hexa(0x000000, 0.90),
            text_secondary: hexa(0x000000, 0.62),
            text_tertiary: hexa(0x000000, 0.45),
            accent: hex(accent),
            accent_text: hex(0xFFFFFF),
            hover: hexa(0x000000, 0.04),
            pressed: hexa(0x000000, 0.07),
            selection: hexa(0x000000, 0.06),
            selection_border: hexa(accent, 0.55),
            tab_active: hexa(0xFFFFFF, 0.70),
            danger: hex(0xC42B1C),
            // Fluent's SystemFillColorSuccess and SystemFillColorCaution
            success: hex(0x0F7B0F),
            warning: hex(0x9D5D00),
        }
    }

    pub fn dark() -> Self {
        // Fluent: `light2` of the accent on dark surfaces
        let accent = crate::accent::palette().map_or(0x60CDFF, |p| p.light2());
        Self {
            dark: true,
            window_bg: hexa(0x202020, 0.40),
            titlebar_bg: hexa(0x1C1C1C, 0.0),
            sidebar_bg: hexa(0x000000, 0.0),
            content_bg: hexa(0x141414, 0.45),
            card_bg: hex(0x2C2C2C),
            bar_bg: hexa(0x2C2C2C, 0.0),
            tile_bg: hexa(0xFFFFFF, 0.0512),
            tile_hover: hexa(0xFFFFFF, 0.0837),
            border: hexa(0xFFFFFF, 0.08),
            divider: hexa(0xFFFFFF, 0.07),
            text: hexa(0xFFFFFF, 0.94),
            text_secondary: hexa(0xFFFFFF, 0.70),
            text_tertiary: hexa(0xFFFFFF, 0.46),
            accent: hex(accent),
            accent_text: hexa(0x000000, 0.90),
            hover: hexa(0xFFFFFF, 0.06),
            pressed: hexa(0xFFFFFF, 0.10),
            selection: hexa(0xFFFFFF, 0.085),
            selection_border: hexa(accent, 0.55),
            tab_active: hexa(0xFFFFFF, 0.06),
            danger: hex(0xFF99A4),
            success: hex(0x6CCB5F),
            warning: hex(0xFCE100),
        }
    }

    /// Pure black for OLED screens: nothing shows through, edges are a little stronger.
    pub fn black() -> Self {
        Self {
            window_bg: hex(0x000000),
            content_bg: hex(0x000000),
            card_bg: hex(0x0A0A0A),
            tile_bg: hexa(0xFFFFFF, 0.04),
            tile_hover: hexa(0xFFFFFF, 0.08),
            border: hexa(0xFFFFFF, 0.14),
            divider: hexa(0xFFFFFF, 0.12),
            text: hex(0xFFFFFF),
            text_secondary: hexa(0xFFFFFF, 0.72),
            text_tertiary: hexa(0xFFFFFF, 0.50),
            hover: hexa(0xFFFFFF, 0.08),
            pressed: hexa(0xFFFFFF, 0.12),
            selection: hexa(0xFFFFFF, 0.11),
            tab_active: hexa(0xFFFFFF, 0.08),
            ..Self::dark()
        }
    }

    /// The palette a window wears now: the app's own (see [`set_source`]), else [`Palette::of_system`].
    pub fn for_window(window: &Window, cx: &App) -> Self {
        match cx.try_global::<Source>() {
            Some(source) => (source.0)(window, cx),
            None => Self::of_system(window),
        }
    }

    /// Light or dark, as the system is.
    pub fn of_system(window: &Window) -> Self {
        if Self::system_dark(window) { Self::dark() } else { Self::light() }
    }

    /// Whether the system shows its windows dark.
    pub fn system_dark(window: &Window) -> bool {
        matches!(window.appearance(), WindowAppearance::Dark | WindowAppearance::VibrantDark)
    }

    /// Opaque fill of a popup (menu, dropdown list, dialog).
    pub fn popup_fill(&self) -> Hsla {
        self.card_bg
    }
}

/// Where a window's palette comes from (see [`set_source`]).
struct Source(fn(&Window, &App) -> Palette);

impl Global for Source {}

/// Tells the look which palette a window wears: the app's own choice of theme, material and colours. Call it once at
/// start-up; without it a window wears [`Palette::of_system`].
pub fn set_source(cx: &mut App, palette: fn(&Window, &App) -> Palette) {
    cx.set_global(Source(palette));
}

/// Dresses gpui-component's own controls (text fields, tooltips, the table, the empty state...) in the palette, so that
/// a control taken from the toolkit wears the same colours as the ones drawn here. Called on every draw: it writes the
/// toolkit's theme only when a colour differs (a theme change loads the toolkit's own colours again first).
pub fn dress_components(p: &Palette, cx: &mut App) {
    use gpui_kit::component::theme::Theme;
    let mut c = Theme::global(cx).colors;
    c.foreground = p.text;
    c.muted_foreground = p.text_secondary;
    c.border = p.border;
    c.input = p.border;
    c.ring = p.text;
    c.caret = p.text;
    c.selection = p.accent.opacity(0.35);
    c.primary = p.accent;
    c.primary_foreground = p.accent_text;
    c.primary_hover = p.accent.opacity(0.9);
    c.primary_active = p.accent.opacity(0.8);
    c.accent = p.hover;
    c.accent_foreground = p.text;
    c.muted = p.hover;
    c.popover = p.card_bg;
    c.popover_foreground = p.text;
    c.danger = p.danger;
    c.success = p.success;
    c.warning = p.warning;
    c.info = p.accent;
    c.table = transparent_black();
    c.table_head = p.card_bg;
    c.table_head_foreground = p.text_secondary;
    c.table_hover = p.hover;
    c.table_active = p.selection;
    c.table_active_border = p.selection_border;
    c.table_even = transparent_black();
    c.table_row_border = p.divider;
    if c != Theme::global(cx).colors {
        Theme::update(cx, |t| t.colors = c);
    }
}

/// The accent bar at the left of a selected navigation row (3 px, inset 8 px at the top and bottom).
pub fn selection_pill(p: &Palette, selected: bool) -> Div {
    div().absolute().left_0().top(px(8.)).bottom(px(8.)).w(px(3.)).rounded_full().when(selected, |d| d.bg(p.accent))
}
