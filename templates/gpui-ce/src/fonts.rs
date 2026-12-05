//! The fonts built into the app, all under the SIL OFL 1.1 (their notices are beside them in `assets/fonts/`):
//! Instrument Sans, the interface's own, and JetBrains Mono for code, in the weights the interface uses. Geist is
//! built in too, for a theme folder that asks for it (`docs/themes/Zeron`). The user may choose an installed font in
//! place of the interface's (Settings → Appearance).

use std::borrow::Cow;

use gpui_kit::App;

/// The family the interface is set in when neither the user nor a theme folder chooses one.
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
    ];
    if let Err(e) = cx.text_system().add_fonts(fonts) {
        log::warn!("fonts: the built-in fonts could not be loaded: {e}");
    }
}
