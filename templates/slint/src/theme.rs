//! The palette: every colour of the interface but the accent, in light and in dark. `ui/theme.slint` picks one
//! of the two (`Theme.c`) and computes the accent (the system's, or the one chosen in Appearance).
//!
//! The values follow Windows 11's Fluent palette. Surfaces are translucent so that the window's material (Mica,
//! Acrylic) shows through; without a material, [`Palette::for_window`] makes the window's own background opaque.
//! `docs/tokens.md` lists them with the texts that must stay readable on each.

/// A colour: red, green, blue and an opacity from 0 to 1.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rgba {
    pub r: u8,
    pub g: u8,
    pub b: u8,
    pub a: f32,
}

/// An opaque colour, `0xRRGGBB`.
pub const fn hex(rgb: u32) -> Rgba {
    hexa(rgb, 1.0)
}

/// A colour `0xRRGGBB` at an opacity from 0 to 1.
pub const fn hexa(rgb: u32, a: f32) -> Rgba {
    Rgba { r: (rgb >> 16) as u8, g: (rgb >> 8) as u8, b: rgb as u8, a }
}

impl Rgba {
    pub fn opaque(self) -> Self {
        Self { a: 1.0, ..self }
    }

    pub fn to_slint(self) -> slint::Color {
        slint::Color::from_argb_u8((self.a.clamp(0.0, 1.0) * 255.0).round() as u8, self.r, self.g, self.b)
    }
}

/// The colours of one mode. The names are those of `Colors` in `ui/theme.slint`, in snake case.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Palette {
    pub window_bg: Rgba,
    pub content_bg: Rgba,
    pub card_bg: Rgba,
    pub tile_bg: Rgba,
    pub tile_hover: Rgba,
    pub control_bg: Rgba,
    pub control_hover: Rgba,
    pub control_strong: Rgba,
    pub border: Rgba,
    pub divider: Rgba,
    pub text: Rgba,
    pub text_secondary: Rgba,
    pub text_tertiary: Rgba,
    pub accent_text: Rgba,
    pub hover: Rgba,
    pub pressed: Rgba,
    pub selection: Rgba,
    pub danger: Rgba,
    pub success: Rgba,
    pub warning: Rgba,
    pub info_bg: Rgba,
    pub success_bg: Rgba,
    pub warning_bg: Rgba,
    pub danger_bg: Rgba,
    pub overlay: Rgba,
}

impl Palette {
    pub fn light() -> Self {
        Self {
            window_bg: hexa(0xF3F3F3, 0.30),
            content_bg: hexa(0xFFFFFF, 0.50),
            card_bg: hex(0xF9F9F9),
            tile_bg: hexa(0xFFFFFF, 0.70),
            tile_hover: hexa(0xF9F9F9, 0.50),
            control_bg: hexa(0xFFFFFF, 0.70),
            control_hover: hexa(0xF9F9F9, 0.50),
            control_strong: hexa(0x000000, 0.45),
            border: hexa(0x000000, 0.10),
            divider: hexa(0x000000, 0.07),
            text: hexa(0x000000, 0.90),
            text_secondary: hexa(0x000000, 0.62),
            text_tertiary: hexa(0x000000, 0.45),
            accent_text: hex(0xFFFFFF),
            hover: hexa(0x000000, 0.04),
            pressed: hexa(0x000000, 0.07),
            selection: hexa(0x000000, 0.06),
            danger: hex(0xC42B1C),
            success: hex(0x0F7B0F),
            warning: hex(0x9D5D00),
            info_bg: hex(0xF6F6F6),
            success_bg: hex(0xDFF6DD),
            warning_bg: hex(0xFFF4CE),
            danger_bg: hex(0xFDE7E9),
            overlay: hexa(0x000000, 0.30),
        }
    }

    pub fn dark() -> Self {
        Self {
            window_bg: hexa(0x202020, 0.40),
            content_bg: hexa(0x3A3A3A, 0.30),
            card_bg: hex(0x2C2C2C),
            tile_bg: hexa(0xFFFFFF, 0.05),
            tile_hover: hexa(0xFFFFFF, 0.08),
            control_bg: hexa(0xFFFFFF, 0.06),
            control_hover: hexa(0xFFFFFF, 0.08),
            control_strong: hexa(0xFFFFFF, 0.55),
            border: hexa(0xFFFFFF, 0.08),
            divider: hexa(0xFFFFFF, 0.07),
            text: hex(0xFFFFFF),
            text_secondary: hexa(0xFFFFFF, 0.79),
            text_tertiary: hexa(0xFFFFFF, 0.54),
            accent_text: hex(0x000000),
            hover: hexa(0xFFFFFF, 0.06),
            pressed: hexa(0xFFFFFF, 0.10),
            selection: hexa(0xFFFFFF, 0.08),
            danger: hex(0xFF99A4),
            success: hex(0x6CCB5F),
            warning: hex(0xFCE100),
            info_bg: hex(0x2E2E2E),
            success_bg: hex(0x393D1B),
            warning_bg: hex(0x433519),
            danger_bg: hex(0x442726),
            overlay: hexa(0x000000, 0.50),
        }
    }

    /// The palette for a window with or without a material behind it: without one, the window's background is
    /// opaque, so that nothing behind the window shows through.
    pub fn for_window(self, material: bool) -> Self {
        if material { self } else { Self { window_bg: self.window_bg.opaque(), ..self } }
    }

    /// The `Colors` structure of `ui/theme.slint`.
    pub fn to_slint(self) -> crate::Colors {
        crate::Colors {
            window_bg: self.window_bg.to_slint(),
            content_bg: self.content_bg.to_slint(),
            card_bg: self.card_bg.to_slint(),
            tile_bg: self.tile_bg.to_slint(),
            tile_hover: self.tile_hover.to_slint(),
            control_bg: self.control_bg.to_slint(),
            control_hover: self.control_hover.to_slint(),
            control_strong: self.control_strong.to_slint(),
            border: self.border.to_slint(),
            divider: self.divider.to_slint(),
            text: self.text.to_slint(),
            text_secondary: self.text_secondary.to_slint(),
            text_tertiary: self.text_tertiary.to_slint(),
            accent_text: self.accent_text.to_slint(),
            hover: self.hover.to_slint(),
            pressed: self.pressed.to_slint(),
            selection: self.selection.to_slint(),
            danger: self.danger.to_slint(),
            success: self.success.to_slint(),
            warning: self.warning.to_slint(),
            info_bg: self.info_bg.to_slint(),
            success_bg: self.success_bg.to_slint(),
            warning_bg: self.warning_bg.to_slint(),
            danger_bg: self.danger_bg.to_slint(),
            overlay: self.overlay.to_slint(),
        }
    }
}

/// `#RRGGBB` (or `RRGGBB`) as an opaque colour; anything else is none.
pub fn parse_hex(text: &str) -> Option<Rgba> {
    let digits = text.trim().strip_prefix('#').unwrap_or(text.trim());
    if digits.len() != 6 || !digits.chars().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    u32::from_str_radix(digits, 16).ok().map(hex)
}

/// A colour written back as `#RRGGBB`.
pub fn to_hex(c: Rgba) -> String {
    format!("#{:02X}{:02X}{:02X}", c.r, c.g, c.b)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_colour_reads_from_hex_and_writes_back() {
        assert_eq!(parse_hex("#8764b8"), Some(hex(0x8764B8)));
        assert_eq!(parse_hex(" 0063B1 "), Some(hex(0x0063B1)));
        assert_eq!(parse_hex("#12345"), None);
        assert_eq!(parse_hex("#GG0000"), None);
        assert_eq!(to_hex(hex(0x0063B1)), "#0063B1");
        assert_eq!(hexa(0x000000, 0.5).to_slint(), slint::Color::from_argb_u8(128, 0, 0, 0));
    }

    #[test]
    fn without_a_material_the_window_is_opaque() {
        assert!(Palette::light().window_bg.a < 1.0);
        assert_eq!(Palette::light().for_window(false).window_bg.a, 1.0);
        assert_eq!(Palette::dark().for_window(true), Palette::dark());
    }
}
