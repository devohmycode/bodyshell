//! The look: the palette, the accent and its shades, the sizes, and the egui style built from them.
//!
//! Every colour of the interface is a field of [`Palette`], in light and in dark ([`Palette::light`],
//! [`Palette::dark`]); `docs/tokens.md` lists them with the texts that must stay readable on each. [`Look`] is what a
//! frame is drawn with: the palette of the mode on screen and the shades of the accent. [`apply`] turns both modes
//! into egui styles, so that egui's own widgets (buttons, fields, sliders, menus) wear the same colours as the parts
//! the app draws itself.

use eframe::egui::style::{HandleShape, Selection, WidgetVisuals, Widgets};
use eframe::egui::{self, Color32, CornerRadius, FontFamily, FontId, Margin, Stroke, TextStyle, vec2};

use crate::settings::ThemePref;

/// Height of the title bar.
pub const TITLEBAR_H: f32 = 40.0;
/// Width of the navigation pane, unfolded and folded to its icons.
pub const NAV_W: f32 = 240.0;
pub const NAV_FOLDED_W: f32 = 52.0;
/// Height of a row of the navigation pane and of a list.
pub const ROW_H: f32 = 36.0;
/// Height of buttons and fields.
pub const CONTROL_H: f32 = 32.0;
/// Corners of cards and of the dialog.
pub const RADIUS: u8 = 8;
/// Corners of buttons, fields and rows.
pub const RADIUS_SM: u8 = 6;
/// The widest a page's column gets.
pub const PAGE_W: f32 = 760.0;
/// Text sizes: a page's title, a section's title, the body, a hint.
pub const TEXT_TITLE: f32 = 24.0;
pub const TEXT_SUBTITLE: f32 = 16.0;
pub const TEXT_BODY: f32 = 14.0;
pub const TEXT_SMALL: f32 = 12.0;

/// An opaque colour, `0xRRGGBB`.
pub const fn hex(rgb: u32) -> Color32 {
    Color32::from_rgb((rgb >> 16) as u8, (rgb >> 8) as u8, rgb as u8)
}

/// The colours of one mode. Every one is opaque.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Palette {
    /// The window: title bar and navigation pane.
    pub background: Color32,
    /// The sheet a page lies on.
    pub content: Color32,
    /// Cards, menus, tooltips, the dialog.
    pub surface: Color32,
    /// Text fields.
    pub field: Color32,
    /// Buttons at rest.
    pub control: Color32,
    /// A button or a row under the pointer.
    pub control_hover: Color32,
    /// A button or a row being pressed.
    pub control_pressed: Color32,
    /// Check boxes and radio buttons, the slider's rail, the progress bar's track, the switch when off.
    pub track: Color32,
    /// Outlines of cards, separators.
    pub border: Color32,
    /// Outlines of buttons, fields, check boxes.
    pub control_border: Color32,
    /// Text.
    pub text: Color32,
    /// Secondary text, hints.
    pub text_muted: Color32,
    /// The accent when none is chosen: main buttons, selection, links.
    pub accent: Color32,
    /// Done, valid.
    pub success: Color32,
    /// Needs a look.
    pub warning: Color32,
    /// Errors, actions that cannot be undone.
    pub danger: Color32,
}

impl Palette {
    /// The light mode.
    pub fn light() -> Self {
        Self {
            background: hex(0xF3F3F3),
            content: hex(0xFAFAFA),
            surface: hex(0xFFFFFF),
            field: hex(0xFFFFFF),
            control: hex(0xF0F0F0),
            control_hover: hex(0xE5E5E5),
            control_pressed: hex(0xD8D8D8),
            track: hex(0xE3E3E3),
            border: hex(0xE2E2E2),
            control_border: hex(0xBDBDBD),
            text: hex(0x1B1B1B),
            text_muted: hex(0x5D5D5D),
            accent: hex(0x005FB8),
            success: hex(0x0F7B0F),
            warning: hex(0x8A5300),
            danger: hex(0xC42B1C),
        }
    }

    /// The dark mode.
    pub fn dark() -> Self {
        Self {
            background: hex(0x202020),
            content: hex(0x272727),
            surface: hex(0x2E2E2E),
            field: hex(0x1F1F1F),
            control: hex(0x3A3A3A),
            control_hover: hex(0x444444),
            control_pressed: hex(0x4E4E4E),
            track: hex(0x474747),
            border: hex(0x3D3D3D),
            control_border: hex(0x5C5C5C),
            text: hex(0xF3F3F3),
            text_muted: hex(0xC2C2C2),
            accent: hex(0x60CDFF),
            success: hex(0x6CCB5F),
            warning: hex(0xFCE100),
            danger: hex(0xFF99A4),
        }
    }

    pub fn of(dark: bool) -> Self {
        if dark { Self::dark() } else { Self::light() }
    }
}

/// The accent and the shades the interface draws with it, computed for one mode so that each stays readable
/// whatever colour is chosen.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Accent {
    /// Main buttons, the switch when on, the app's mark: the colour, moved away from the cards until it stands out.
    pub fill: Color32,
    /// Text and icons laid on `fill`: black or white, whichever reads better.
    pub on_fill: Color32,
    /// Selected rows and tabs, selected text, the filled part of a slider and of a progress bar: a tint of the card.
    pub soft: Color32,
    /// Links, the text of what is selected, the outline of what has the keyboard focus.
    pub text: Color32,
}

impl Accent {
    /// The shades of a colour in a palette; with no colour, those of the palette's own accent.
    pub fn of(colour: Option<Color32>, p: &Palette, dark: bool) -> Self {
        // what a colour is moved towards to stand out: lighter in dark mode, darker in light mode
        let away = if dark { Color32::WHITE } else { Color32::BLACK };
        let fill = toward(colour.unwrap_or(p.accent), away, p.surface, 3.0);
        let soft = mix(p.surface, fill, 0.3);
        let text = toward(fill, away, soft, 4.5);
        Self { fill, on_fill: readable_on(fill), soft, text }
    }
}

/// What a frame is drawn with: the palette of the mode on screen and the accent's shades in it.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Look {
    pub dark: bool,
    pub p: Palette,
    pub accent: Accent,
}

impl Look {
    pub fn new(dark: bool, accent: Option<Color32>) -> Self {
        let p = Palette::of(dark);
        Self { dark, p, accent: Accent::of(accent, &p, dark) }
    }

    /// The look of the mode egui shows now: the chosen one, or the system's.
    pub fn current(ctx: &egui::Context, accent: Option<Color32>) -> Self {
        Self::new(ctx.theme() == egui::Theme::Dark, accent)
    }

    /// Writes this look into an egui style: text sizes, spacing and the colours of egui's own widgets. What the
    /// style holds besides (animations, the text cursor) is left as it is.
    fn restyle(&self, style: &mut egui::Style) {
        let (p, a) = (&self.p, &self.accent);
        let proportional = |size| FontId::new(size, FontFamily::Proportional);
        style.text_styles = [
            (TextStyle::Small, proportional(TEXT_SMALL)),
            (TextStyle::Body, proportional(TEXT_BODY)),
            (TextStyle::Button, proportional(TEXT_BODY)),
            (TextStyle::Heading, proportional(TEXT_TITLE)),
            (TextStyle::Monospace, FontId::new(13.0, FontFamily::Monospace)),
        ]
        .into();
        // (egui's own tooltips on sliders are in English only)
        style.explanation_tooltips = false;
        // (the texts of an app are not selected with the mouse, as those of a document are)
        style.interaction.selectable_labels = false;

        let s = &mut style.spacing;
        s.item_spacing = vec2(8.0, 8.0);
        s.button_padding = vec2(12.0, 6.0);
        s.interact_size = vec2(40.0, CONTROL_H);
        s.icon_width = 18.0;
        s.icon_width_inner = 10.0;
        s.icon_spacing = 8.0;
        s.slider_width = 220.0;
        s.slider_rail_height = 6.0;
        s.combo_width = 160.0;
        s.text_edit_width = 260.0;
        s.menu_margin = Margin::same(6);
        s.window_margin = Margin::same(20);

        let radius = CornerRadius::same(RADIUS_SM);
        let state = |fill: Color32, track: Color32, outline: Stroke| WidgetVisuals {
            weak_bg_fill: fill,
            bg_fill: track,
            bg_stroke: outline,
            fg_stroke: Stroke::new(1.5, p.text),
            corner_radius: radius,
            expansion: 0.0,
        };
        let text_cursor = style.visuals.text_cursor;
        let v = &mut style.visuals;
        *v = if self.dark { egui::Visuals::dark() } else { egui::Visuals::light() };
        v.text_cursor = text_cursor;
        v.widgets = Widgets {
            noninteractive: WidgetVisuals {
                weak_bg_fill: p.surface,
                bg_fill: p.surface,
                bg_stroke: Stroke::new(1.0, p.border),
                fg_stroke: Stroke::new(1.0, p.text),
                corner_radius: radius,
                expansion: 0.0,
            },
            inactive: state(p.control, p.track, Stroke::new(1.0, p.control_border)),
            hovered: state(p.control_hover, p.control_pressed, Stroke::new(1.0, p.text_muted)),
            // (pressed, and what has the keyboard focus: the accent's outline is the focus ring, and the box of a
            // check box, a radio button or the handle of a slider takes the accent's tint)
            active: state(p.control_pressed, a.soft, Stroke::new(1.5, a.text)),
            open: state(p.control_pressed, p.track, Stroke::new(1.0, p.control_border)),
        };
        v.selection = Selection { bg_fill: a.soft, stroke: Stroke::new(1.0, a.text) };
        v.hyperlink_color = a.text;
        v.weak_text_color = Some(p.text_muted);
        v.faint_bg_color = p.control;
        v.extreme_bg_color = p.track;
        v.text_edit_bg_color = Some(p.field);
        v.warn_fg_color = p.warning;
        v.error_fg_color = p.danger;
        v.panel_fill = p.background;
        v.window_fill = p.surface;
        v.window_stroke = Stroke::new(1.0, p.border);
        v.window_corner_radius = CornerRadius::same(RADIUS);
        v.menu_corner_radius = CornerRadius::same(RADIUS);
        v.slider_trailing_fill = true;
        v.handle_shape = HandleShape::Circle;
        v.indent_has_left_vline = false;
    }
}

/// Gives egui the look of both modes, then the chosen one.
pub fn apply(ctx: &egui::Context, pref: ThemePref, accent: Option<Color32>) {
    for (theme, dark) in [(egui::Theme::Light, false), (egui::Theme::Dark, true)] {
        let look = Look::new(dark, accent);
        ctx.style_mut_of(theme, |style| look.restyle(style));
    }
    choose(ctx, pref);
}

/// Keeps egui on the chosen mode; "System" follows the system's while the app runs. Cheap, so the shell calls it at
/// every frame: the settings decide, whatever else touched egui's own preference.
pub fn choose(ctx: &egui::Context, pref: ThemePref) {
    let wanted = match pref {
        ThemePref::System => egui::ThemePreference::System,
        ThemePref::Light => egui::ThemePreference::Light,
        ThemePref::Dark => egui::ThemePreference::Dark,
    };
    if ctx.options(|o| o.theme_preference) != wanted {
        ctx.set_theme(wanted);
    }
}

/// A colour between two: `a` at 0, `b` at 1.
pub fn mix(a: Color32, b: Color32, t: f32) -> Color32 {
    let channel = |x: u8, y: u8| (x as f32 + (y as f32 - x as f32) * t.clamp(0.0, 1.0)).round() as u8;
    Color32::from_rgb(channel(a.r(), b.r()), channel(a.g(), b.g()), channel(a.b(), b.b()))
}

/// What reads better on a fill: white or black.
pub fn readable_on(fill: Color32) -> Color32 {
    if contrast(Color32::WHITE, fill) >= contrast(Color32::BLACK, fill) { Color32::WHITE } else { Color32::BLACK }
}

/// `colour`, moved towards `away` by steps until its contrast with `on` reaches `min` (the WCAG ratio).
pub fn toward(colour: Color32, away: Color32, on: Color32, min: f32) -> Color32 {
    (0..=20).map(|step| mix(colour, away, step as f32 / 20.0)).find(|c| contrast(*c, on) >= min).unwrap_or(away)
}

/// The relative luminance of an opaque colour, from 0 (black) to 1 (white).
fn luminance(c: Color32) -> f32 {
    let linear = |v: u8| {
        let v = v as f32 / 255.0;
        if v <= 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) }
    };
    0.2126 * linear(c.r()) + 0.7152 * linear(c.g()) + 0.0722 * linear(c.b())
}

/// The WCAG contrast of two opaque colours, from 1 to 21.
pub fn contrast(a: Color32, b: Color32) -> f32 {
    let (la, lb) = (luminance(a), luminance(b));
    (la.max(lb) + 0.05) / (la.min(lb) + 0.05)
}

/// `#RRGGBB` (or `RRGGBB`) as an opaque colour; anything else is none.
pub fn parse_hex(text: &str) -> Option<Color32> {
    let digits = text.trim().strip_prefix('#').unwrap_or(text.trim());
    if digits.len() != 6 || !digits.chars().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    u32::from_str_radix(digits, 16).ok().map(hex)
}

/// A colour written back as `#RRGGBB`.
pub fn to_hex(c: Color32) -> String {
    format!("#{:02X}{:02X}{:02X}", c.r(), c.g(), c.b())
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The pairs of `docs/tokens.md`, which `npx create-bodyshell verify` checks too (3:1 at least there).
    #[test]
    fn every_text_stays_readable_on_what_it_stands_on() {
        for (mode, p) in [("light", Palette::light()), ("dark", Palette::dark())] {
            let pairs = [
                ("text on background", p.text, p.background),
                ("text on content", p.text, p.content),
                ("text on surface", p.text, p.surface),
                ("text on field", p.text, p.field),
                ("text on control", p.text, p.control),
                ("text on control_hover", p.text, p.control_hover),
                ("text on control_pressed", p.text, p.control_pressed),
                ("text_muted on background", p.text_muted, p.background),
                ("text_muted on content", p.text_muted, p.content),
                ("text_muted on surface", p.text_muted, p.surface),
                ("accent on background", p.accent, p.background),
                ("accent on content", p.accent, p.content),
                ("accent on surface", p.accent, p.surface),
                ("success on content", p.success, p.content),
                ("success on surface", p.success, p.surface),
                ("warning on content", p.warning, p.content),
                ("warning on surface", p.warning, p.surface),
                ("danger on content", p.danger, p.content),
                ("danger on surface", p.danger, p.surface),
            ];
            for (pair, text, on) in pairs {
                let ratio = contrast(text, on);
                assert!(ratio >= 4.5, "{mode}: {pair} is {ratio:.2}:1, below 4.5:1");
            }
        }
    }

    #[test]
    fn any_accent_gets_readable_shades_in_both_modes() {
        // the palettes' own accents, then a grid of colours from black to white
        let mut colours = vec![None];
        for rgb in (0..=5u32).flat_map(|r| (0..=5u32).flat_map(move |g| (0..=5u32).map(move |b| (r, g, b)))) {
            colours.push(Some(Color32::from_rgb((rgb.0 * 51) as u8, (rgb.1 * 51) as u8, (rgb.2 * 51) as u8)));
        }
        for dark in [false, true] {
            let p = Palette::of(dark);
            for colour in &colours {
                let a = Accent::of(*colour, &p, dark);
                let what = format!("{colour:?} in {}", if dark { "dark" } else { "light" });
                assert!(contrast(a.fill, p.surface) >= 3.0, "{what}: the fill does not stand out on a card");
                assert!(contrast(a.on_fill, a.fill) >= 4.5, "{what}: the text on the fill is hard to read");
                assert!(contrast(a.text, a.soft) >= 4.5, "{what}: the selected text is hard to read");
                assert!(contrast(a.text, p.surface) >= 4.5, "{what}: a link is hard to read on a card");
                assert!(contrast(a.text, p.background) >= 4.5, "{what}: a link is hard to read on the window");
                assert!(contrast(p.text, a.soft) >= 4.5, "{what}: the text is hard to read on a selected row");
            }
        }
    }

    #[test]
    fn the_palettes_own_accent_is_drawn_as_it_is() {
        for dark in [false, true] {
            let p = Palette::of(dark);
            assert_eq!(Accent::of(None, &p, dark).fill, p.accent);
        }
        assert_eq!(Accent::of(None, &Palette::light(), false).on_fill, Color32::WHITE);
        assert_eq!(Accent::of(None, &Palette::dark(), true).on_fill, Color32::BLACK);
    }

    #[test]
    fn a_colour_reads_from_hex_and_writes_back() {
        assert_eq!(parse_hex("#8764b8"), Some(hex(0x8764B8)));
        assert_eq!(parse_hex(" 0063B1 "), Some(hex(0x0063B1)));
        assert_eq!(parse_hex("#12345"), None);
        assert_eq!(parse_hex("#GG0000"), None);
        assert_eq!(parse_hex(""), None);
        assert_eq!(to_hex(hex(0x0063B1)), "#0063B1");
        assert_eq!(mix(hex(0x000000), hex(0xFFFFFF), 0.5), hex(0x808080));
    }

    #[test]
    fn egui_wears_the_palette_in_each_mode() {
        let ctx = egui::Context::default();
        apply(&ctx, ThemePref::Light, None);
        assert_eq!(ctx.theme(), egui::Theme::Light);
        let light = ctx.style_of(egui::Theme::Light);
        assert_eq!(light.visuals.panel_fill, Palette::light().background);
        assert_eq!(light.visuals.widgets.inactive.weak_bg_fill, Palette::light().control);
        assert_eq!(ctx.style_of(egui::Theme::Dark).visuals.window_fill, Palette::dark().surface);

        // a chosen accent reaches the selection and the links of both modes
        apply(&ctx, ThemePref::Dark, parse_hex("#8764B8"));
        assert_eq!(ctx.theme(), egui::Theme::Dark);
        let look = Look::current(&ctx, parse_hex("#8764B8"));
        assert!(look.dark);
        assert_eq!(ctx.global_style().visuals.selection.bg_fill, look.accent.soft);
        assert_eq!(ctx.global_style().visuals.hyperlink_color, look.accent.text);

        // "System" leaves the choice to the system (dark when it does not say)
        choose(&ctx, ThemePref::System);
        assert_eq!(ctx.options(|o| o.theme_preference), egui::ThemePreference::System);
    }
}
