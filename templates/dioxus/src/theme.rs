//! The look: the style sheets read into the binary, the light or dark class on the page, and the accent colour.
//!
//! The colours are the Vue template's CSS tokens (`src/styles/theme.css`, light on `:root`, dark on `:root.dark`).
//! A small script in the page's head keeps the `dark` class in step with the theme setting and, for "System", with
//! the system's own choice. A chosen accent colour replaces `--accent` and `--accent-fg` in both modes.

use crate::i18n::tr_key;
use crate::settings::ThemePref;

/// The window's own style sheet: the title bar, the navigation pane, the pages and the frosted veil.
const SHELL: &str = include_str!("styles/shell.css");

/// Every style sheet, in the order they apply: the theme's tokens, the window's and the components'.
pub fn style() -> String {
    [crate::components::TOKENS, SHELL, &crate::components::style()].concat()
}

/// Keeps the `dark` class of `<html>` in step with a preference: `setThemePreference('system' | 'light' | 'dark')`.
const THEME_SCRIPT: &str = r#"(() => {
  const media = matchMedia('(prefers-color-scheme: dark)');
  let preference = '__PREFERENCE__';
  const apply = () => document.documentElement.classList.toggle('dark', preference === 'dark' || (preference === 'system' && media.matches));
  media.addEventListener('change', apply);
  window.setThemePreference = (next) => { preference = next; apply(); };
  apply();
})();"#;

/// What goes into the page's head: the style sheets, and the theme applied before the first paint.
pub fn head(theme: ThemePref) -> String {
    [
        format!("<style>{}</style><script>{}</script>", style(), THEME_SCRIPT.replace("__PREFERENCE__", theme.key())),
        // (the components' own, such as the liquid glass's engine, before the app runs)
        crate::components::scripts(),
    ]
    .concat()
}

/// The script that applies a theme preference to the page, once it is loaded.
pub fn apply_script(theme: ThemePref) -> String {
    format!("window.setThemePreference && window.setThemePreference('{}');", theme.key())
}

/// The web view's background before the page paints, for a fixed theme (`--bg` of each mode).
pub fn background(theme: ThemePref) -> Option<(u8, u8, u8, u8)> {
    match theme {
        ThemePref::Light => Some((243, 244, 246, 255)),
        ThemePref::Dark => Some((29, 31, 37, 255)),
        ThemePref::System => None,
    }
}

/// The accent colours offered on the Appearance page, besides the theme's own and a free one.
pub const ACCENTS: [(&str, &str); 8] = [
    ("#3B6FB6", tr_key("Blue")),
    ("#2F7F7A", tr_key("Teal")),
    ("#3F7D4E", tr_key("Green")),
    ("#B7791F", tr_key("Amber")),
    ("#B4443A", tr_key("Red")),
    ("#A63D7C", tr_key("Magenta")),
    ("#6B4FA8", tr_key("Purple")),
    ("#5F6C78", tr_key("Graphite")),
];

/// `#RRGGBB` (or `RRGGBB`) as its three channels.
pub fn parse_hex(text: &str) -> Option<(u8, u8, u8)> {
    let hex = text.trim().trim_start_matches('#');
    if hex.len() != 6 || !hex.chars().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    let channel = |i: usize| u8::from_str_radix(&hex[i..i + 2], 16).ok();
    Some((channel(0)?, channel(2)?, channel(4)?))
}

/// A colour written the way the settings keep it: `#RRGGBB`, upper case.
pub fn normalize_hex(text: &str) -> Option<String> {
    parse_hex(text).map(|(r, g, b)| format!("#{r:02X}{g:02X}{b:02X}"))
}

/// Hue (degrees), saturation and lightness (0 to 1) of a colour.
fn hsl((r, g, b): (u8, u8, u8)) -> (f32, f32, f32) {
    let (r, g, b) = (r as f32 / 255.0, g as f32 / 255.0, b as f32 / 255.0);
    let max = r.max(g).max(b);
    let min = r.min(g).min(b);
    let l = (max + min) / 2.0;
    let d = max - min;
    if d == 0.0 {
        return (0.0, 0.0, l);
    }
    let s = d / (1.0 - (2.0 * l - 1.0).abs());
    let h = if max == r {
        60.0 * ((g - b) / d).rem_euclid(6.0)
    } else if max == g {
        60.0 * ((b - r) / d + 2.0)
    } else {
        60.0 * ((r - g) / d + 4.0)
    };
    (h, s, l)
}

/// The channels of a colour given in HSL (hue in degrees, the others 0 to 1).
fn rgb(h: f32, s: f32, l: f32) -> (f32, f32, f32) {
    let c = (1.0 - (2.0 * l - 1.0).abs()) * s;
    let x = c * (1.0 - ((h / 60.0).rem_euclid(2.0) - 1.0).abs());
    let m = l - c / 2.0;
    let (r, g, b) = match (h.rem_euclid(360.0) / 60.0) as u32 {
        0 => (c, x, 0.0),
        1 => (x, c, 0.0),
        2 => (0.0, c, x),
        3 => (0.0, x, c),
        4 => (x, 0.0, c),
        _ => (c, 0.0, x),
    };
    (r + m, g + m, b + m)
}

/// The relative luminance of a colour (WCAG), its channels 0 to 1.
fn luminance((r, g, b): (f32, f32, f32)) -> f32 {
    let linear = |c: f32| if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) };
    0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/// The dark text on an accent: the near-black the dark theme puts on its own accent (`--accent-fg`).
const DARK_TEXT: (f32, f32, f32) = (210.0, 0.20, 0.03);

/// Whether white text reads better than dark text on a colour (HSL).
fn white_text_on(h: f32, s: f32, l: f32) -> bool {
    let bg = luminance(rgb(h, s, l));
    let dark = luminance(rgb(DARK_TEXT.0, DARK_TEXT.1, DARK_TEXT.2));
    (1.05 / (bg + 0.05)) >= ((bg + 0.05) / (dark + 0.05))
}

/// The `--accent` and `--accent-fg` of one mode, as HSL triplets.
fn accent_vars(h: f32, s: f32, l: f32) -> String {
    let fg = if white_text_on(h, s, l) { "0 0% 100%" } else { "210 20% 3%" };
    format!("--accent: {h:.0} {:.0}% {:.0}%; --accent-fg: {fg};", s * 100.0, l * 100.0)
}

/// The style that puts a chosen accent colour in place of the theme's, or nothing for the theme's own. In dark mode
/// the colour is lightened to at least 60%, so that it stays readable on the dark panels.
pub fn accent_css(hex: &str) -> String {
    let Some(colour) = parse_hex(hex) else { return String::new() };
    let (h, s, l) = hsl(colour);
    format!(":root {{ {} }} :root.dark {{ {} }}", accent_vars(h, s, l), accent_vars(h, s, l.max(0.6)))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_colour_is_read_in_either_case_with_or_without_its_hash() {
        assert_eq!(parse_hex("#3b6fb6"), Some((0x3B, 0x6F, 0xB6)));
        assert_eq!(parse_hex("3B6FB6"), Some((0x3B, 0x6F, 0xB6)));
        assert_eq!(parse_hex("#3B6FB"), None);
        assert_eq!(parse_hex("#GGGGGG"), None);
        assert_eq!(parse_hex(""), None);
        assert_eq!(normalize_hex(" 2f7f7a "), Some("#2F7F7A".into()));
    }

    #[test]
    fn hsl_and_rgb_agree() {
        for (hex, _) in ACCENTS {
            let c = parse_hex(hex).unwrap();
            let (h, s, l) = hsl(c);
            let (r, g, b) = rgb(h, s, l);
            let back = ((r * 255.0).round() as u8, (g * 255.0).round() as u8, (b * 255.0).round() as u8);
            assert_eq!(back, c, "{hex}");
        }
        assert_eq!(hsl((255, 0, 0)), (0.0, 1.0, 0.5));
        assert_eq!(hsl((128, 128, 128)).1, 0.0);
    }

    #[test]
    fn the_text_on_the_accent_stays_readable() {
        // dark blue takes white text, yellow takes dark text
        assert!(accent_css("#1E3A8A").contains("--accent-fg: 0 0% 100%"));
        assert!(accent_css("#FFE14D").starts_with(":root { --accent: 50 100% 65%; --accent-fg: 210 20% 3%; }"));
        // every offered accent, in light and in its lightened dark form, carries text at 4.5:1 or more
        let dark = luminance(rgb(DARK_TEXT.0, DARK_TEXT.1, DARK_TEXT.2));
        for (hex, _) in ACCENTS {
            let (h, s, l) = hsl(parse_hex(hex).unwrap());
            for l in [l, l.max(0.6)] {
                let bg = luminance(rgb(h, s, l));
                let fg = if white_text_on(h, s, l) { 1.0 } else { dark };
                let ratio = (bg.max(fg) + 0.05) / (bg.min(fg) + 0.05);
                assert!(ratio >= 4.5, "{hex} at {l:.2}: {ratio:.2}");
            }
        }
        // the dark text is the dark theme's own
        assert!(include_str!("styles/theme.css").contains("--accent-fg: 210 20% 3%;"));
    }

    #[test]
    fn no_colour_keeps_the_themes_accent_and_dark_mode_lightens_it() {
        assert_eq!(accent_css(""), "");
        assert_eq!(accent_css("not a colour"), "");
        let css = accent_css("#3B6FB6");
        assert!(css.starts_with(":root { --accent: 215 51% 47%;"), "{css}");
        assert!(css.contains(":root.dark { --accent: 215 51% 60%;"), "{css}");
    }

    #[test]
    fn the_page_starts_in_the_chosen_theme() {
        let head = head(ThemePref::Dark);
        assert!(head.contains("let preference = 'dark';"));
        assert!(head.contains(":root.dark {"));
        assert!(!head.contains("__PREFERENCE__"));
        assert_eq!(apply_script(ThemePref::System), "window.setThemePreference && window.setThemePreference('system');");
        assert_eq!(background(ThemePref::System), None);
    }

    #[test]
    fn the_background_before_the_page_is_the_themes() {
        // --bg: 220 14% 96% (light) and 225 12% 13% (dark), in src/styles/theme.css
        let to_u8 = |(r, g, b): (f32, f32, f32)| ((r * 255.0).round() as u8, (g * 255.0).round() as u8, (b * 255.0).round() as u8, 255);
        assert_eq!(background(ThemePref::Light), Some(to_u8(rgb(220.0, 0.14, 0.96))));
        assert_eq!(background(ThemePref::Dark), Some(to_u8(rgb(225.0, 0.12, 0.13))));
        let css = include_str!("styles/theme.css");
        assert!(css.contains("--bg: 220 14% 96%;") && css.contains("--bg: 225 12% 13%;"));
    }
}
