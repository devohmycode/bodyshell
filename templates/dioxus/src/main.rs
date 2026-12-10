//! A Dioxus desktop application, started from the `dioxus` template of create-bodyshell: a frameless window with a
//! title bar the app draws, a navigation pane that folds to its icons and pages; light and dark themes from the Vue
//! template's tokens, an accent colour and a frosted veil; base components; English and French; appearance settings
//! kept between runs.
//!
//! It builds with plain `cargo`: the style sheets and the icon are read into the binary, so the `dx` CLI is not needed.

// (no console window behind the app in a release build)
#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

mod app;
mod components;
mod i18n;
mod pages;
mod settings;
mod theme;

use dioxus::desktop::tao::window::Icon;
use dioxus::desktop::{Config, LogicalSize, WindowBuilder};

/// The name shown in the title bar, the taskbar and the pages. Rename it with the app (see the README).
pub const APP_NAME: &str = "Bodyshell";
/// The letter of the mark drawn in the title bar and on the About page.
pub const APP_INITIAL: &str = "B";
/// The app's reverse-domain identifier. On Windows it is the taskbar's identity of the app (AppUserModelID), so two
/// apps made from this template never group together.
pub const APP_ID: &str = "com.example.bodyshell-dioxus";

/// The app's icon, read into the binary (the window's icon; `build.rs` also puts it in the Windows executable).
const ICON: &[u8] = include_bytes!("../assets/bodyshell.ico");

fn main() {
    // The settings of this launch: the window opens in the chosen theme, without a flash of the other one.
    let launch = settings::load();
    settings::remember_launch(launch.clone());
    // (the interface's language follows the setting)
    i18n::follow(settings::language);
    set_app_id();

    let window = WindowBuilder::new()
        .with_title(APP_NAME)
        .with_decorations(false)
        .with_inner_size(LogicalSize::new(1080.0, 720.0))
        .with_min_inner_size(LogicalSize::new(720.0, 460.0));
    #[cfg(windows)]
    let window = {
        // The system's shadow around the frameless window; its invisible edge is also where the window is resized.
        use dioxus::desktop::tao::platform::windows::WindowBuilderExtWindows as _;
        window.with_undecorated_shadow(true)
    };

    let mut config = Config::new()
        .with_window(window)
        .with_menu(None)
        .with_custom_head(theme::head(launch.theme));
    if let Some(colour) = theme::background(launch.theme) {
        config = config.with_background_color(colour);
    }
    match dioxus::desktop::icon_from_memory::<Icon>(ICON) {
        Ok(icon) => config = config.with_icon(icon),
        Err(e) => eprintln!("the icon cannot be read: {e}"),
    }

    dioxus::LaunchBuilder::desktop().with_cfg(config).launch(app::App);
}

/// Gives the process the app's identifier, before any window opens (Windows only).
fn set_app_id() {
    #[cfg(windows)]
    {
        use windows::Win32::UI::Shell::SetCurrentProcessExplicitAppUserModelID;
        use windows::core::HSTRING;
        // SAFETY: a plain Win32 call with a valid, null-terminated string that lives through the call.
        if let Err(e) = unsafe { SetCurrentProcessExplicitAppUserModelID(&HSTRING::from(APP_ID)) } {
            eprintln!("the app's identifier cannot be set: {e}");
        }
    }
}
