//! The accent colour: the look's own (Graphite's blue, `theme::ACCENT_DARK` and `ACCENT_LIGHT`, or a theme's), or the colour
//! chosen in Settings → Appearance. The way a colour is written and kept comes from rustyfiles
//! (`rf-win/src/accent.rs`, MIT).

/// The colour the user chose for the app in place of the theme's accent (`NO_OVERRIDE`: none). One value for the
/// process, set from the settings whenever they are applied.
static OVERRIDE: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(NO_OVERRIDE);
const NO_OVERRIDE: u32 = u32::MAX;

/// Sets or clears the user's own accent colour (0xRRGGBB).
pub fn set_override(color: Option<u32>) {
    OVERRIDE.store(color.map_or(NO_OVERRIDE, |c| c & 0xFF_FFFF), std::sync::atomic::Ordering::Relaxed);
}

/// The user's own accent colour, when they chose one.
pub fn override_color() -> Option<u32> {
    let c = OVERRIDE.load(std::sync::atomic::Ordering::Relaxed);
    (c != NO_OVERRIDE).then_some(c)
}

/// A colour as the user writes it: "#1A2B3C", "1a2b3c", or the short "#abc". `None` for anything else.
pub fn parse_hex(text: &str) -> Option<u32> {
    let t = text.trim().trim_start_matches('#');
    if !t.chars().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    match t.len() {
        6 => u32::from_str_radix(t, 16).ok(),
        3 => {
            let d: Vec<u32> = t.chars().filter_map(|c| c.to_digit(16)).collect();
            Some((d[0] * 17) << 16 | (d[1] * 17) << 8 | d[2] * 17)
        }
        _ => None,
    }
}

/// A colour as it is kept in the settings: "#RRGGBB".
pub fn to_hex(color: u32) -> String {
    format!("#{:06X}", color & 0xFF_FFFF)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_colour_is_read_as_the_user_writes_it() {
        assert_eq!(parse_hex("#1A2B3C"), Some(0x1A2B3C));
        assert_eq!(parse_hex("  1a2b3c "), Some(0x1A2B3C));
        assert_eq!(parse_hex("#abc"), Some(0xAABBCC));
        for bad in ["", "#", "#12345", "#1234567", "orange", "#GGGGGG", "12 34 56"] {
            assert_eq!(parse_hex(bad), None, "{bad:?}");
        }
        assert_eq!(to_hex(0x1A2B3C), "#1A2B3C");
    }

    #[test]
    fn the_theme_keeps_its_accent_until_a_colour_is_chosen() {
        set_override(None);
        assert_eq!(override_color(), None);
        set_override(Some(0xFF74_ACFE));
        assert_eq!(override_color(), Some(0x74ACFE), "only the colour is kept");
        set_override(None);
        assert_eq!(override_color(), None);
    }
}
