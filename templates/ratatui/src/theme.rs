//! The palette and the styles drawn with it.
//!
//! Nine colours, named as in every terminal template of create-bodyshell, each in a light and a dark theme, with its 256-colour
//! and 16-colour fallback. [`Palette::light`] and [`Palette::dark`] hold the truecolor values (`docs/tokens.md` lists
//! them with the pairs that must stay readable); [`Theme`] picks the palette for the terminal's colour depth and turns
//! it into styles. With `NO_COLOR` every colour is off and emphasis uses bold, underline and reverse video.

use ratatui::style::{Color, Modifier, Style};

use crate::symbols::{ASCII, Symbols, UNICODE};

/// How many colours the terminal shows (see `terminal::Env`).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ColorDepth {
    /// 24-bit colours: `COLORTERM` is `truecolor` or `24bit`.
    TrueColor,
    /// The 256 colours of xterm: `TERM` holds `256`.
    Ansi256,
    /// The 16 colours of the terminal, which keeps its own background and text.
    Ansi16,
    /// `NO_COLOR` is set: no colour at all.
    NoColor,
}

/// A colour written `0xRRGGBB`.
pub const fn hex(rgb: u32) -> Color {
    Color::Rgb((rgb >> 16) as u8, (rgb >> 8) as u8, rgb as u8)
}

/// The nine colours of a theme.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Palette {
    /// The app's background.
    pub background: Color,
    /// Cards, dialogs, the selected row of an inactive list.
    pub surface: Color,
    /// Text.
    pub text: Color,
    /// Hints, the status bar, inactive tabs.
    pub text_muted: Color,
    /// The current page, focus, selection, links.
    pub accent: Color,
    /// Done, valid.
    pub success: Color,
    /// Needs a look.
    pub warning: Color,
    /// Errors, deleting.
    pub danger: Color,
    /// Borders and rules.
    pub border: Color,
}

impl Palette {
    /// The light theme, in truecolor.
    pub fn light() -> Self {
        Self {
            background: hex(0xF4F5F7),
            surface: hex(0xFFFFFF),
            text: hex(0x1F2329),
            text_muted: hex(0x5B636E),
            accent: hex(0x2F6A85),
            success: hex(0x1D7350),
            warning: hex(0x8A5A00),
            danger: hex(0xB02E26),
            border: hex(0xC9CDD4),
        }
    }

    /// The dark theme, in truecolor.
    pub fn dark() -> Self {
        Self {
            background: hex(0x1C1F25),
            surface: hex(0x252930),
            text: hex(0xD5D7DB),
            text_muted: hex(0x9AA1AB),
            accent: hex(0x79B4CF),
            success: hex(0x5FC49A),
            warning: hex(0xE2B552),
            danger: hex(0xEE8077),
            border: hex(0x3B4049),
        }
    }

    /// The light theme in a 256-colour terminal: the nearest colours of xterm's palette.
    pub fn light_256() -> Self {
        Self::indexed([255, 231, 235, 241, 24, 23, 94, 124, 252])
    }

    /// The dark theme in a 256-colour terminal.
    pub fn dark_256() -> Self {
        Self::indexed([234, 235, 188, 247, 110, 78, 179, 210, 238])
    }

    /// Both themes in a 16-colour terminal: its own background and text, so that they always contrast.
    pub fn ansi16() -> Self {
        Self {
            background: Color::Reset,
            surface: Color::Reset,
            text: Color::Reset,
            text_muted: Color::DarkGray,
            accent: Color::Cyan,
            success: Color::Green,
            warning: Color::Yellow,
            danger: Color::Red,
            border: Color::DarkGray,
        }
    }

    /// No colour (`NO_COLOR`).
    pub fn none() -> Self {
        let c = Color::Reset;
        Self { background: c, surface: c, text: c, text_muted: c, accent: c, success: c, warning: c, danger: c, border: c }
    }

    /// The palette of a theme for a colour depth.
    pub fn of(dark: bool, depth: ColorDepth) -> Self {
        match (depth, dark) {
            (ColorDepth::TrueColor, false) => Self::light(),
            (ColorDepth::TrueColor, true) => Self::dark(),
            (ColorDepth::Ansi256, false) => Self::light_256(),
            (ColorDepth::Ansi256, true) => Self::dark_256(),
            (ColorDepth::Ansi16, _) => Self::ansi16(),
            (ColorDepth::NoColor, _) => Self::none(),
        }
    }

    fn indexed(i: [u8; 9]) -> Self {
        let c = Color::Indexed;
        Self {
            background: c(i[0]),
            surface: c(i[1]),
            text: c(i[2]),
            text_muted: c(i[3]),
            accent: c(i[4]),
            success: c(i[5]),
            warning: c(i[6]),
            danger: c(i[7]),
            border: c(i[8]),
        }
    }
}

/// The palette of the moment, its symbols, and the styles every part of the interface draws with.
#[derive(Clone, Copy, Debug)]
pub struct Theme {
    pub p: Palette,
    pub depth: ColorDepth,
    pub sym: &'static Symbols,
}

impl Theme {
    pub fn new(dark: bool, depth: ColorDepth, ascii: bool) -> Self {
        Self { p: Palette::of(dark, depth), depth, sym: if ascii { &ASCII } else { &UNICODE } }
    }

    /// Whether the theme's own background and surface are drawn (truecolor and 256 colours).
    fn rich(&self) -> bool {
        matches!(self.depth, ColorDepth::TrueColor | ColorDepth::Ansi256)
    }

    fn no_color(&self) -> bool {
        self.depth == ColorDepth::NoColor
    }

    /// Text on the app's background: what the whole screen is filled with.
    pub fn base(&self) -> Style {
        Style::new().fg(self.p.text).bg(self.p.background)
    }

    pub fn text(&self) -> Style {
        Style::new().fg(self.p.text)
    }

    /// Titles and the app's name.
    pub fn bold(&self) -> Style {
        self.text().add_modifier(Modifier::BOLD)
    }

    /// Hints, the status bar's words, inactive tabs.
    pub fn muted(&self) -> Style {
        Style::new().fg(self.p.text_muted)
    }

    /// The current page, links; bold without colours.
    pub fn accent(&self) -> Style {
        self.colored(self.p.accent)
    }

    pub fn success(&self) -> Style {
        self.colored(self.p.success)
    }

    pub fn warning(&self) -> Style {
        self.colored(self.p.warning)
    }

    pub fn danger(&self) -> Style {
        self.colored(self.p.danger)
    }

    fn colored(&self, c: Color) -> Style {
        if self.no_color() { Style::new().add_modifier(Modifier::BOLD) } else { Style::new().fg(c) }
    }

    /// Borders and rules; the accent when what they surround has the focus.
    pub fn border(&self, focused: bool) -> Style {
        match (focused, self.no_color()) {
            (true, true) => Style::new().add_modifier(Modifier::BOLD),
            (true, false) => Style::new().fg(self.p.accent),
            (false, _) => Style::new().fg(self.p.border),
        }
    }

    /// Cards and dialogs.
    pub fn surface(&self) -> Style {
        Style::new().fg(self.p.text).bg(self.p.surface)
    }

    /// The selected row of a list: `background` on `accent` when the list has the focus, `surface` when it has not.
    /// In 16 colours and without colours, the focused row is in reverse video.
    pub fn selected(&self, focused: bool) -> Style {
        match (focused, self.rich()) {
            (true, true) => Style::new().fg(self.p.background).bg(self.p.accent),
            (true, false) => Style::new().add_modifier(Modifier::REVERSED),
            (false, true) => Style::new().fg(self.p.text).bg(self.p.surface),
            (false, false) => Style::new().add_modifier(Modifier::BOLD),
        }
    }

    /// The label of the control that has the focus: accent and bold; bold and underlined without colours.
    pub fn focus(&self) -> Style {
        if self.no_color() {
            Style::new().add_modifier(Modifier::BOLD | Modifier::UNDERLINED)
        } else {
            Style::new().fg(self.p.accent).add_modifier(Modifier::BOLD)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rgb(c: Color) -> (f64, f64, f64) {
        match c {
            Color::Rgb(r, g, b) => (r as f64 / 255.0, g as f64 / 255.0, b as f64 / 255.0),
            other => panic!("not a truecolor value: {other:?}"),
        }
    }

    fn luminance(c: Color) -> f64 {
        let lin = |v: f64| if v <= 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) };
        let (r, g, b) = rgb(c);
        0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    }

    fn contrast(a: Color, b: Color) -> f64 {
        let (la, lb) = (luminance(a), luminance(b));
        (la.max(lb) + 0.05) / (la.min(lb) + 0.05)
    }

    #[test]
    fn every_text_stays_readable_on_what_it_stands_on() {
        for (name, p) in [("the light theme", Palette::light()), ("the dark theme", Palette::dark())] {
            let pairs = [
                ("text on background", p.text, p.background),
                ("text on surface", p.text, p.surface),
                ("text-muted on background", p.text_muted, p.background),
                ("text-muted on surface", p.text_muted, p.surface),
                ("accent on background", p.accent, p.background),
                ("accent on surface", p.accent, p.surface),
                ("success on background", p.success, p.background),
                ("warning on background", p.warning, p.background),
                ("danger on background", p.danger, p.background),
                ("background on accent", p.background, p.accent),
            ];
            for (pair, fg, bg) in pairs {
                let ratio = contrast(fg, bg);
                assert!(ratio >= 4.5, "{name}: {pair} is {ratio:.2}:1, below 4.5:1");
            }
        }
    }

    #[test]
    fn each_depth_gets_its_own_colours() {
        assert_eq!(Palette::of(true, ColorDepth::TrueColor).accent, hex(0x79B4CF));
        assert_eq!(Palette::of(false, ColorDepth::Ansi256).accent, Color::Indexed(24));
        assert_eq!(Palette::of(true, ColorDepth::Ansi256).background, Color::Indexed(234));
        // 16 colours: the terminal's own background and text, named colours for the rest
        let p = Palette::of(false, ColorDepth::Ansi16);
        assert_eq!((p.background, p.text, p.accent, p.danger), (Color::Reset, Color::Reset, Color::Cyan, Color::Red));
        assert_eq!(Palette::of(true, ColorDepth::NoColor), Palette::none());
    }

    #[test]
    fn without_colours_emphasis_uses_bold_underline_and_reverse_video() {
        let t = Theme::new(true, ColorDepth::NoColor, false);
        assert_eq!(t.selected(true), Style::new().add_modifier(Modifier::REVERSED));
        assert!(t.focus().add_modifier.contains(Modifier::UNDERLINED));
        assert_eq!(t.accent().fg, None);
        let t16 = Theme::new(true, ColorDepth::Ansi16, false);
        assert_eq!(t16.selected(true), Style::new().add_modifier(Modifier::REVERSED));
    }
}
