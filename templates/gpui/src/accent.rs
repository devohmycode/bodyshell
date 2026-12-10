//! The accent colour: Windows' own palette (Settings → Personalization → Colors), so the app wears the same colour as the
//! taskbar and Start, or the colour chosen in Settings → Appearance. From rustyfiles (`rf-win/src/accent.rs`, MIT).
//!
//! The system's palette is read where the app says ([`set_system`]: the template's `platform::accent_palette`), so this
//! file works in a project that has none of the template's platform code.

/// Shades of the accent, as 0xRRGGBB: `[light3, light2, light1, base, dark1, dark2, dark3]`.
/// Fluent uses `light2` for accents on dark surfaces and `dark1` on light ones.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct AccentPalette {
    pub shades: [u32; 7],
}

impl AccentPalette {
    pub fn light2(&self) -> u32 {
        self.shades[1]
    }
    pub fn dark1(&self) -> u32 {
        self.shades[4]
    }
    pub fn base(&self) -> u32 {
        self.shades[3]
    }
}

/// `AccentPalette` is 8 RGBA quadruples; the first seven are the shades.
#[cfg_attr(not(windows), allow(dead_code))]
pub fn parse_palette(raw: &[u8]) -> Option<AccentPalette> {
    if raw.len() < 28 {
        return None;
    }
    let mut shades = [0u32; 7];
    for (i, s) in shades.iter_mut().enumerate() {
        let c = &raw[i * 4..i * 4 + 4];
        *s = (c[0] as u32) << 16 | (c[1] as u32) << 8 | c[2] as u32;
    }
    Some(AccentPalette { shades })
}

/// Where the system's own palette is read (the template's `platform::accent_palette` reads Windows'), set once at
/// start-up by [`set_system`].
static SYSTEM: std::sync::OnceLock<fn() -> Option<AccentPalette>> = std::sync::OnceLock::new();

/// Tells the accent where to read the system's own palette; it is read again at each draw, so a change in the system's
/// settings shows at once. Without it, Fluent's default blue stands in.
pub fn set_system(read: fn() -> Option<AccentPalette>) {
    let _ = SYSTEM.set(read);
}

/// The system's own palette (see [`set_system`]); `None` if there is none to read (then Fluent's default blue).
pub fn system_palette() -> Option<AccentPalette> {
    SYSTEM.get().and_then(|read| read())
}

/// The colour the user chose for the app in place of Windows' accent (`NO_OVERRIDE`: none). One value for the process, set from the
/// settings whenever they are applied.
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

/// The palette the app wears: the user's own colour with shades made from it, else Windows' palette.
pub fn palette() -> Option<AccentPalette> {
    match override_color() {
        Some(c) => Some(from_color(c)),
        None => system_palette(),
    }
}

fn mix(a: u32, b: u32, t: f32) -> u32 {
    let ch = |shift: u32| {
        let (x, y) = (((a >> shift) & 0xFF) as f32, ((b >> shift) & 0xFF) as f32);
        ((x + (y - x) * t).round() as u32).min(255) << shift
    };
    ch(16) | ch(8) | ch(0)
}

/// A palette made from one colour: three lighter shades (towards white) and three darker ones (towards black), the colour itself
/// in the middle, as Windows' own palette is laid out.
pub fn from_color(base: u32) -> AccentPalette {
    let base = base & 0xFF_FFFF;
    AccentPalette {
        shades: [mix(base, 0xFF_FFFF, 0.54), mix(base, 0xFF_FFFF, 0.36), mix(base, 0xFF_FFFF, 0.18), base, mix(base, 0, 0.15), mix(base, 0, 0.30), mix(base, 0, 0.45)],
    }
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

/// Fluent's default blue, for a machine whose accent cannot be read.
pub const DEFAULT_ACCENT: u32 = 0x0078D4;

/// The accent colour as 0xRRGGBB (the palette's base shade), Fluent's blue when it cannot be read.
pub fn color() -> u32 {
    palette().map_or(DEFAULT_ACCENT, |p| p.base())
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
    fn a_palette_made_from_one_colour_has_it_in_the_middle_lighter_before_and_darker_after() {
        let p = from_color(0xF7630C);
        assert_eq!(p.base(), 0xF7630C);
        let light = |c: u32| ((c >> 16) & 0xFF) + ((c >> 8) & 0xFF) + (c & 0xFF);
        for w in p.shades.windows(2) {
            assert!(light(w[0]) > light(w[1]), "{:06X} is not lighter than {:06X}", w[0], w[1]);
        }
    }
}
