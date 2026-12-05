//! Bodyshell: an egui application template. A window without the system's frame, with a title bar the app draws, a
//! navigation pane that folds and pages; light and dark themes with an accent colour, worn by egui's widgets;
//! English and French; and appearance settings that are kept between runs.

// (no console window behind the app in a release build)
#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

mod app;
mod i18n;
mod icons;
mod pages;
mod settings;
mod theme;
mod widgets;

use eframe::egui;

/// The name shown in the title bar, the taskbar and the pages; the app's mark is its initial. Rename it with the app
/// (see the README).
pub const APP_NAME: &str = "Bodyshell";

/// The app's icon, read into the binary for the window (`build.rs` also puts it in the Windows executable).
const ICON: &[u8] = include_bytes!("../assets/bodyshell.ico");

fn main() -> eframe::Result {
    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or("warn")).init();
    let dir = settings::app_dir();
    let options = eframe::NativeOptions { viewport: viewport(), centered: true, ..Default::default() };
    eframe::run_native(APP_NAME, options, Box::new(move |cc| Ok(Box::new(app::Shell::new(&cc.egui_ctx, dir)))))
}

/// The window: its title, its sizes, its icon, and no frame from the system, since the app draws its title bar.
fn viewport() -> egui::ViewportBuilder {
    let mut viewport = egui::ViewportBuilder::default()
        .with_title(APP_NAME)
        // (what Wayland knows the app by; the package's name)
        .with_app_id(env!("CARGO_PKG_NAME"))
        .with_inner_size([1080.0, 720.0])
        .with_min_inner_size([640.0, 440.0]);
    if let Some(icon) = icon_of(ICON) {
        viewport = viewport.with_icon(icon);
    }
    if cfg!(target_os = "macos") {
        // macOS keeps its own buttons (close, minimize, zoom), which the title bar leaves room for
        viewport.with_fullsize_content_view(true).with_titlebar_shown(false).with_title_shown(false)
    } else {
        viewport.with_decorations(false)
    }
}

/// The largest picture of an `.ico` file, for the window's icon. Icon files hold their pictures as PNG or as
/// bitmaps: only PNG ones are read, so a file without any gives none (and the window gets egui's own icon).
fn icon_of(ico: &[u8]) -> Option<egui::IconData> {
    let count = u16::from_le_bytes([*ico.get(4)?, *ico.get(5)?]) as usize;
    let mut largest: Option<(u32, &[u8])> = None;
    // each entry of the directory: width (0 stands for 256) at 0, the picture's size at 8 and its offset at 12
    for entry in ico.get(6..)?.as_chunks::<16>().0.iter().take(count) {
        let width = if entry[0] == 0 { 256 } else { entry[0] as u32 };
        let size = u32::from_le_bytes([entry[8], entry[9], entry[10], entry[11]]) as usize;
        let offset = u32::from_le_bytes([entry[12], entry[13], entry[14], entry[15]]) as usize;
        let Some(picture) = offset.checked_add(size).and_then(|end| ico.get(offset..end)) else { continue };
        if picture.starts_with(b"\x89PNG") && largest.is_none_or(|(w, _)| width > w) {
            largest = Some((width, picture));
        }
    }
    eframe::icon_data::from_png_bytes(largest?.1).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_window_icon_is_the_largest_picture_of_the_ico_file() {
        let icon = icon_of(ICON).expect("assets/bodyshell.ico holds a PNG picture");
        assert_eq!((icon.width, icon.height), (256, 256));
        assert_eq!(icon.rgba.len(), 256 * 256 * 4);
        // a file that is not an icon, or one cut short, gives no icon rather than a panic
        assert!(icon_of(b"not an icon").is_none());
        assert!(icon_of(&ICON[..40]).is_none());
        assert!(icon_of(&[]).is_none());
    }
}
