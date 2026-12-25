//! What keeps a palette readable: the contrast its quieter colours must have on every ground they stand on, and
//! [`Palette::make_legible`], which brings a theme's colours up to it when the theme is worn. The colours that already
//! have it are left as their author wrote them.

use gpui_kit::*;

use crate::theme::{Palette, WASH, contrast, mix, opaque, over, with_tint};

/// The least contrast of a text on the window and on the cards.
pub const TEXT: f32 = 4.5;
/// That of the edge of a control: a field, an empty check box, a switch that is off.
pub const EDGE: f32 = 3.0;
/// The same two where the worst desktop, all black in the light or all white in the dark, shows through the window.
pub const TEXT_THROUGH: f32 = 3.0;
pub const EDGE_THROUGH: f32 = 2.5;
/// The opacity of the window those two are for: the theme's own (`window_bg`), this at most. A lighter tint, chosen in
/// Appearance or in the theme's `[style]`, lets more of the desktop through than the colours are made for.
const TINT: f32 = 0.8;

/// A ground, and what a text and an edge need there.
#[derive(Clone, Copy)]
struct Ground {
    color: Hsla,
    text: f32,
    edge: f32,
}

impl Palette {
    /// What the page's texts and controls stand on: the window where nothing shows through it, the window over the
    /// worst desktop (each colour of its gradient, if it has one), and a card on each. `pure_black` is the black theme,
    /// whose window is black and always solid (see [`Palette::for_window`]).
    fn grounds(&self, pure_black: bool) -> Vec<Ground> {
        let window = match self.bg_gradient {
            _ if pure_black => vec![black()],
            Some(g) => vec![g.start, g.mid, g.end],
            None => vec![self.window_bg],
        };
        let mut grounds: Vec<Ground> = [self.window_opaque].iter().chain(&window).map(|c| Ground { color: opaque(*c), text: TEXT, edge: EDGE }).collect();
        if !pure_black {
            let (tint, desktop) = (with_tint(self.window_bg, None).alpha.min(TINT), if self.dark { white() } else { black() });
            grounds.extend(window.iter().map(|c| Ground { color: over(Hsla { alpha: tint, ..*c }, desktop), text: TEXT_THROUGH, edge: EDGE_THROUGH }));
        }
        let cards: Vec<Ground> = grounds.iter().map(|g| Ground { color: over(self.tile_bg, g.color), ..*g }).collect();
        grounds.extend(cards);
        grounds
    }

    /// Brings the texts, the edges of the controls and the inks of the badges up to the contrast they must have.
    pub fn make_legible(&mut self, pure_black: bool) {
        let (grounds, field) = (self.grounds(pure_black), self.field_bg);
        let text = |c: Hsla| grounds.iter().all(|g| contrast(over(c, g.color), g.color) >= g.text);
        // (an edge is drawn over the fill of its own control)
        let edge = |c: Hsla| grounds.iter().all(|g| contrast(over(c, over(field, g.color)), g.color) >= g.edge);
        let track = |c: Hsla| grounds.iter().all(|g| contrast(over(c, g.color), g.color) >= g.edge);
        let badge = |c: Hsla| {
            let on = |ground: Hsla| over(Hsla { alpha: WASH, ..c }, ground);
            grounds.iter().filter(|g| g.text == TEXT).all(|g| contrast(c, on(g.color)) >= TEXT)
        };
        let strongest = if self.dark { white() } else { black() };
        self.text = raised(self.text, strongest, text);
        let ink = self.text;
        self.text_secondary = raised(self.text_secondary, ink, text);
        self.text_tertiary = raised(self.text_tertiary, ink, text);
        self.field_edge = raised(self.field_edge, ink, edge);
        self.switch_track = raised(self.switch_track, ink, track);
        // (towards white or black, never the ink of the text: a tone keeps its hue, and an error stays red)
        for tone in [&mut self.danger, &mut self.info, &mut self.success, &mut self.warning] {
            *tone = raised(*tone, strongest, badge);
        }
    }
}

/// `color` made less transparent, then closer to `ink`, by the smallest step that `enough` takes. Pure.
fn raised(color: Hsla, ink: Hsla, enough: impl Fn(Hsla) -> bool) -> Hsla {
    const STEPS: u16 = 50;
    let step = |i: u16| f32::from(i) / f32::from(STEPS);
    let denser = (0..=STEPS).map(|i| Hsla { alpha: color.alpha + (1.0 - color.alpha) * step(i), ..color });
    let closer = (1..=STEPS).map(|i| mix(opaque(color), opaque(ink), step(i)));
    denser.chain(closer).find(|c| enough(*c)).unwrap_or(opaque(ink))
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's prelude brings a `test` attribute of its own)
    use super::{EDGE, Ground, Hsla, Palette, TEXT, WASH, contrast, hsla_to_rgba, over, white};
    use crate::pages::appearance::ACCENT_CHOICES;
    use crate::{theme, themes};

    const TONES: [&str; 4] = ["danger", "info", "success", "warning"];

    /// The app's own palettes, by mode, and whether each is the pure black one.
    fn own_palettes() -> [(String, Palette, bool); 3] {
        [("light", Palette::light(), false), ("dark", Palette::dark(), false), ("black", Palette::black(), true)].map(|(mode, p, black)| (mode.to_string(), p, black))
    }

    /// The colours of a palette that are under the contrast they must have, with what they have on their worst ground.
    fn too_faint(p: &Palette, pure_black: bool) -> Vec<String> {
        let color = |key: &str| themes::color_of(p, key).unwrap();
        let on = |key: &str, g: &Ground| contrast(over(color(key), g.color), g.color);
        let edge = |g: &Ground| contrast(over(p.field_edge, over(p.field_bg, g.color)), g.color);
        let mut found = Vec::new();
        for g in p.grounds(pure_black) {
            let mut seen = vec![("field_edge", edge(&g), g.edge), ("switch_track", on("switch_track", &g), g.edge)];
            seen.extend(["text", "text_secondary", "text_tertiary"].map(|key| (key, on(key, &g), g.text)));
            if g.text == TEXT {
                seen.extend(TONES.map(|key| (key, contrast(color(key), over(Hsla { alpha: WASH, ..color(key) }, g.color)), TEXT)));
            }
            found.extend(seen.iter().filter(|(_, has, needs)| has < needs).map(|(key, has, needs)| format!("{key}: {has:.2} on #{:06X}, not {needs}", theme::hex_of(g.color))));
        }
        found
    }

    /// The names of the colours that `make_legible` changes, with what they become.
    fn raised_in(mut p: Palette, pure_black: bool) -> Vec<String> {
        let before = p;
        p.make_legible(pure_black);
        themes::COLOR_KEYS
            .iter()
            .filter_map(|key| {
                let (old, new) = (themes::color_of(&before, key)?, themes::color_of(&p, key)?);
                let far = theme::hex_of(old) != theme::hex_of(new) || (old.alpha - new.alpha).abs() > 0.001;
                far.then(|| format!("{key}: #{:06X} at {:.2}", theme::hex_of(new), new.alpha))
            })
            .collect()
    }

    #[test]
    fn the_app_s_own_palettes_need_no_help() {
        for (mode, p, black) in own_palettes() {
            assert_eq!(too_faint(&p, black), Vec::<String>::new(), "{mode}");
            assert_eq!(raised_in(p, black), Vec::<String>::new(), "{mode}");
        }
    }

    #[test]
    fn every_theme_of_the_library_ends_up_readable() {
        for (name, mut p, black) in themes::library_palettes() {
            p.make_legible(black);
            assert_eq!(too_faint(&p, black), Vec::<String>::new(), "{name}");
            assert_eq!(raised_in(p, black), Vec::<String>::new(), "{name}: raising twice changes nothing more");
        }
    }

    #[test]
    fn the_keyboard_s_ring_shows_wherever_it_is_drawn() {
        for (name, mut p, black) in own_palettes().into_iter().chain(themes::library_palettes()) {
            p.make_legible(black);
            // inside a button that a colour fills, in the ink of its words
            for (kind, fill, ink) in [("primary", p.primary_bg, p.primary_text), ("accent", p.accent, p.accent_text), ("danger", p.destructive_bg, white())] {
                assert!(contrast(ink, fill) >= EDGE, "{name}: {:.2} in the {kind} button", contrast(ink, fill));
            }
            // round the others, on the page, on an alert and on their own face, with the theme's accent and with each one offered
            for accent in [theme::hex_of(p.accent)].into_iter().chain(ACCENT_CHOICES.iter().map(|(color, _)| *color)) {
                let p = Palette { accent: theme::hex(accent), selection: theme::hexa(accent, p.selection.alpha), ..p };
                let wash = |alpha: f32, color: Hsla| Hsla { alpha, ..color };
                let faces = [("a switch", wash(0., p.accent)), ("a grey button", p.secondary_bg), ("a list", p.field_bg), ("the page open", p.selection), ("a chosen row", wash(theme::CHOSEN, p.accent))];
                for g in p.grounds(black).iter().filter(|g| g.edge == EDGE) {
                    let alerts = [p.info, p.success, p.warning, p.danger].map(|tone| over(wash(theme::ALERT, tone), g.color));
                    let on_alerts = alerts.iter().flat_map(|alert| [("a button of an alert", *alert), ("a grey button of an alert", over(p.secondary_bg, *alert))]);
                    for (what, ground) in faces.iter().map(|(what, face)| (*what, over(*face, g.color))).chain(on_alerts) {
                        let seen = contrast(p.focus_ring(), ground);
                        assert!(seen >= EDGE, "{name}: {seen:.2} round {what} on #{:06X}, with the accent #{accent:06X}", theme::hex_of(g.color));
                    }
                }
            }
        }
    }

    #[test]
    fn a_raised_tone_keeps_its_hue() {
        // (how far a colour is from grey: white and black have none of it)
        let vivid = |c: Hsla| {
            let c = hsla_to_rgba(c);
            c.red.max(c.green).max(c.blue) - c.red.min(c.green).min(c.blue)
        };
        for (name, before, black) in themes::library_palettes() {
            let mut p = before;
            p.make_legible(black);
            for key in TONES {
                let (old, new) = (themes::color_of(&before, key).unwrap(), themes::color_of(&p, key).unwrap());
                let turn = (old.hue.into_positive_degrees() - new.hue.into_positive_degrees()).abs();
                assert!(turn.min(360.0 - turn) < 3.0 && vivid(new) > vivid(old) / 3.0, "{name}: {key} was #{:06X}, is #{:06X}", theme::hex_of(old), theme::hex_of(new));
            }
        }
    }

    #[test]
    fn a_colour_that_reads_is_left_as_it_is_and_a_faint_one_is_raised() {
        let mut p = Palette::dark();
        p.text_tertiary = theme::hexa(0x00FF00, 0.9);
        p.switch_track = theme::hexa(0xFFFFFF, 0.02);
        p.make_legible(false);
        assert_eq!((theme::hex_of(p.text_tertiary), p.text_tertiary.alpha), (0x00FF00, 0.9));
        assert!(p.switch_track.alpha > 0.2);
    }

    #[test]
    fn a_window_that_lets_more_through_asks_for_stronger_colours() {
        let through = |tint: f32| {
            let mut p = Palette::dark();
            p.window_bg.alpha = tint;
            p.make_legible(false);
            p.field_edge.alpha
        };
        assert_eq!(through(1.0), through(0.8), "the person may let some of the desktop through any window");
        assert!(through(0.65) > through(0.8));
        assert_eq!(through(0.2), through(0.6), "no window lets more through than the least tint");
    }
}
