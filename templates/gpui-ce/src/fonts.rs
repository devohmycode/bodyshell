//! The fonts built into the app, all under the SIL OFL 1.1 (their notices are beside them in `assets/fonts/`):
//! Instrument Sans, the interface's own, JetBrains Mono for code, Geist, and Barlow / Barlow Condensed (for the
//! Vice City theme, `assets/themes/vice-city.toml`). The user may choose an installed font in
//! place of the interface's (Settings → Appearance). The families' names are in `theme.rs` (`SANS`, `MONO`).

use std::borrow::Cow;

use gpui_kit::App;

/// Gives the built-in fonts to GPUI. Call once at start-up, before the first window.
pub fn init(cx: &App) {
    let fonts: Vec<Cow<'static, [u8]>> = vec![
        Cow::Borrowed(include_bytes!("../assets/fonts/InstrumentSans-Regular.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/InstrumentSans-Medium.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/InstrumentSans-SemiBold.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/InstrumentSans-Bold.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/JetBrainsMono-Regular.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/JetBrainsMono-Medium.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/JetBrainsMono-Bold.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/Geist.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/Geist-Medium.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/Geist-SemiBold.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/Geist-Bold.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/Barlow-Regular.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/Barlow-Medium.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/Barlow-SemiBold.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/Barlow-Bold.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/BarlowCondensed-SemiBold.ttf").as_slice()),
        Cow::Borrowed(include_bytes!("../assets/fonts/BarlowCondensed-Bold.ttf").as_slice()),
    ];
    if let Err(e) = cx.text_system().add_fonts(fonts) {
        log::warn!("fonts: the built-in fonts could not be loaded: {e}");
    }
}
