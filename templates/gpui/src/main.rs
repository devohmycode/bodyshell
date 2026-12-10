//! Bodyshell: a GPUI application template. A window with a title bar, a navigation pane and pages; a Fluent palette
//! (light, dark, black) over the window's material; base controls; and appearance settings that are kept between runs.
//!
//! The look, the palette and the settings come from rustyfiles (MIT, see `LICENSE` and `THIRD_PARTY_NOTICES.md`).

// (no console window behind the app in a release build)
#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

mod accent;
mod app;
mod controls;
mod i18n;
mod pages;
mod platform;
mod settings;
mod theme;
mod themes;

use gpui_kit::component::TitleBar;
use gpui_kit::*;

/// The name shown in the title bar and on the pages. Rename it with the app (see the README).
pub const APP_NAME: &str = "Bodyshell";
/// The app's identifier for the desktop (Linux groups windows and finds the `.desktop` file by it).
pub const APP_ID: &str = "bodyshell";

fn main() {
    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or("warn")).init();
    // (`AllAssets`: the Lucide icons that `Icon` draws)
    gpui_kit::application().with_assets(gpui_kit::assets::AllAssets).run(|cx| {
        gpui_kit::init(cx);
        settings::init(cx);
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(Bounds::centered(None, size(px(1080.), px(720.)), cx))),
            window_min_size: Some(size(px(720.), px(420.))),
            // asked for at creation, so the first frame already has its material
            window_background: settings::window_material(app::material_of(settings::get(cx).backdrop)),
            // (the name the taskbar and Alt+Tab show; the bar itself is drawn by the app: see `Shell::title_bar`)
            titlebar: Some(TitlebarOptions { title: Some(APP_NAME.into()), ..TitleBar::title_bar_options() }),
            app_id: Some(APP_ID.into()),
            ..TitleBar::window_options()
        };
        gpui_kit::open_window(options, cx, |window, cx| cx.new(|cx| app::Shell::new(window, cx))).expect("the main window opens");
        cx.activate(true);
    });
}
