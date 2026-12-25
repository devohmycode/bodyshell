//! What the template asks of the operating system: whether window materials exist, whether animations are wanted, and
//! the dark title-bar attribute that makes Mica follow the app's own light/dark choice. Windows has the real answers;
//! other systems get neutral ones, so the template also runs there.

use std::sync::atomic::{AtomicBool, Ordering};

use gpui_kit::Window;

use crate::i18n::{Lang, tr, tr_with};

/// The first Windows build with Mica, Mica Alt and Acrylic as window materials (Windows 11 22H2).
pub const SYSTEM_BACKDROP_BUILD: u32 = 22621;

/// Whether this system gives a window a material: Windows 11 22H2 and later (an unreadable build counts as "yes": the
/// look is made for Windows 11, and the plain look is the exception to be sure of) and macOS, whose blur stands in for
/// the three materials. Elsewhere the window is opaque. `BODYSHELL_NO_BACKDROP=1` turns the materials off for a run.
pub fn materials_available() -> bool {
    if std::env::var_os("BODYSHELL_NO_BACKDROP").is_some() {
        return false;
    }
    if cfg!(windows) { has_system_backdrops(os_build()) } else { cfg!(target_os = "macos") }
}

/// [`materials_available`] for a build number. Pure.
pub fn has_system_backdrops(build: u32) -> bool {
    build == 0 || build >= SYSTEM_BACKDROP_BUILD
}

/// Windows' build number (22621 for Windows 11 22H2), 0 when it cannot be read. Read once.
#[cfg(windows)]
pub fn os_build() -> u32 {
    static BUILD: std::sync::OnceLock<u32> = std::sync::OnceLock::new();
    *BUILD.get_or_init(|| {
        // From the registry and not `GetVersionEx`, which answers 9200 to a program without a matching manifest entry.
        windows_registry::LOCAL_MACHINE
            .open(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion")
            .and_then(|k| k.get_string("CurrentBuild"))
            .ok()
            .and_then(|s| s.trim().parse().ok())
            .unwrap_or(0)
    })
}

#[cfg(not(windows))]
pub fn os_build() -> u32 {
    0
}

/// Whether the system wants animations (Windows: Settings → Accessibility → Visual effects → Animation effects).
#[cfg(windows)]
pub fn system_animations() -> bool {
    use windows::Win32::UI::WindowsAndMessaging::{SPI_GETCLIENTAREAANIMATION, SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS, SystemParametersInfoW};
    // a Win32 BOOL
    let mut on: i32 = 1;
    unsafe {
        if SystemParametersInfoW(SPI_GETCLIENTAREAANIMATION, 0, Some(&mut on as *mut i32 as *mut _), SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0)).is_err() {
            return true;
        }
    }
    on != 0
}

#[cfg(not(windows))]
pub fn system_animations() -> bool {
    true
}

/// Tells Windows whether the window is dark, so its material (Mica is tinted by the system) and its frame follow the
/// theme chosen in the app and not only the system's.
#[cfg(windows)]
pub fn set_window_dark(window: &Window, dark: bool) {
    use raw_window_handle::{HasWindowHandle, RawWindowHandle};
    use windows::Win32::Foundation::HWND;
    use windows::Win32::Graphics::Dwm::{DWMWA_USE_IMMERSIVE_DARK_MODE, DwmSetWindowAttribute};
    let Ok(RawWindowHandle::Win32(h)) = HasWindowHandle::window_handle(window).map(|h| h.as_raw()) else { return };
    let v: i32 = dark as i32;
    unsafe {
        let _ = DwmSetWindowAttribute(HWND(h.hwnd.get() as *mut _), DWMWA_USE_IMMERSIVE_DARK_MODE, &v as *const _ as _, std::mem::size_of::<i32>() as u32);
    }
}

#[cfg(not(windows))]
pub fn set_window_dark(_window: &Window, _dark: bool) {}

/// Takes Mica off the window (the system backdrop, `DWMSBT_NONE`). gpui-ce sets Mica through DWM and Acrylic through
/// the window's accent, and a new material does not take the other off: see `Shell::apply_to_window`.
#[cfg(windows)]
pub fn clear_system_backdrop(window: &Window) {
    use raw_window_handle::{HasWindowHandle, RawWindowHandle};
    use windows::Win32::Foundation::HWND;
    use windows::Win32::Graphics::Dwm::{DWMSBT_NONE, DWMWA_SYSTEMBACKDROP_TYPE, DwmSetWindowAttribute};
    if !has_system_backdrops(os_build()) {
        return;
    }
    let Ok(RawWindowHandle::Win32(h)) = HasWindowHandle::window_handle(window).map(|h| h.as_raw()) else { return };
    let none = DWMSBT_NONE;
    unsafe {
        let _ = DwmSetWindowAttribute(HWND(h.hwnd.get() as *mut _), DWMWA_SYSTEMBACKDROP_TYPE, &none as *const _ as _, std::mem::size_of_val(&none) as u32);
    }
}

#[cfg(not(windows))]
pub fn clear_system_backdrop(_window: &Window) {}

/// The language the interface starts in, until the person chooses one: the first of the system's that it has.
pub fn language() -> Lang {
    Lang::first_of(&languages())
}

/// The languages the person reads, the preferred one first: those of Windows' own interface (`fr-FR`).
#[cfg(windows)]
fn languages() -> Vec<String> {
    use windows::Win32::Globalization::{GetUserPreferredUILanguages, MUI_LANGUAGE_NAME};
    use windows::core::PWSTR;
    let (mut count, mut size) = (0, 0);
    let mut names = Vec::new();
    unsafe {
        // (asked first how long the list is)
        if GetUserPreferredUILanguages(MUI_LANGUAGE_NAME, &mut count, None, &mut size).is_ok() {
            names.resize(size as usize, 0u16);
            if GetUserPreferredUILanguages(MUI_LANGUAGE_NAME, &mut count, Some(PWSTR(names.as_mut_ptr())), &mut size).is_err() {
                names.clear();
            }
        }
    }
    // (a zero ends each name)
    String::from_utf16_lossy(&names).split('\0').filter(|name| !name.is_empty()).map(str::to_string).collect()
}

/// Elsewhere, the environment's (`fr_FR.UTF-8`).
#[cfg(not(windows))]
fn languages() -> Vec<String> {
    ["LC_ALL", "LC_MESSAGES", "LANG"].iter().filter_map(|name| std::env::var(name).ok()).find(|v| !v.is_empty()).into_iter().collect()
}

/// Whether the window is folded into the taskbar, where nothing it draws is seen.
#[cfg(windows)]
pub fn is_minimized(window: &Window) -> bool {
    use raw_window_handle::{HasWindowHandle, RawWindowHandle};
    use windows::Win32::Foundation::HWND;
    use windows::Win32::UI::WindowsAndMessaging::IsIconic;
    let Ok(RawWindowHandle::Win32(h)) = HasWindowHandle::window_handle(window).map(|h| h.as_raw()) else { return false };
    unsafe { IsIconic(HWND(h.hwnd.get() as *mut _)) }.as_bool()
}

#[cfg(not(windows))]
pub fn is_minimized(_window: &Window) -> bool {
    false
}

/// Until the first window is open, an app that stops says why to nobody: a release build has no console. From now until
/// [`window_opened`], a panic of the main thread shows its reason in a message of the system's.
pub fn say_why_the_start_fails() {
    let report = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |panic| {
        report(panic);
        if STARTED.load(Ordering::Relaxed) || std::thread::current().name() != Some("main") {
            return;
        }
        let cannot = tr_with("{app} cannot open its window.", &[("app", &crate::APP_NAME)]);
        let advice = tr("Update Windows and the graphics card's driver, then start the app again.");
        alert(&format!("{cannot}\n\n{advice}\n\n{}", panic.payload_as_str().unwrap_or_default()));
    }));
}

/// The app has its window: what goes wrong from now on is told there, or in the log.
pub fn window_opened() {
    STARTED.store(true, Ordering::Relaxed);
}

static STARTED: AtomicBool = AtomicBool::new(false);

/// Shows a message without a window of the app's, and waits for the person to close it.
#[cfg(windows)]
fn alert(text: &str) {
    use windows::Win32::UI::WindowsAndMessaging::{MB_ICONERROR, MB_SETFOREGROUND, MessageBoxW};
    use windows::core::HSTRING;
    let (text, title) = (HSTRING::from(text), HSTRING::from(crate::APP_NAME));
    // (from a thread of its own: this one's would go on giving GPUI its messages, in the middle of what failed)
    let shown = std::thread::spawn(move || unsafe { MessageBoxW(None, &text, &title, MB_ICONERROR | MB_SETFOREGROUND) });
    let _ = shown.join();
}

/// Elsewhere the console has the reason.
#[cfg(not(windows))]
fn alert(_text: &str) {}

/// Keeps the libraries loaded while the app runs to Windows' own folder: one left beside the app (in Downloads, for a
/// copy run from there) is never loaded in the place of the system's. Those the app starts with are held to the same
/// by the linker (see `build.rs`).
#[cfg(windows)]
pub fn restrict_library_search() {
    use windows::Win32::System::LibraryLoader::{LOAD_LIBRARY_SEARCH_SYSTEM32, LOAD_LIBRARY_SEARCH_USER_DIRS, SetDefaultDllDirectories};
    let _ = unsafe { SetDefaultDllDirectories(LOAD_LIBRARY_SEARCH_SYSTEM32 | LOAD_LIBRARY_SEARCH_USER_DIRS) };
}

#[cfg(not(windows))]
pub fn restrict_library_search() {}

/// The key of the row of digits that is down, and whether Shift is, as the key message being handled leaves them.
#[cfg(windows)]
pub fn digit_key_down() -> Option<(u8, bool)> {
    use windows::Win32::UI::Input::KeyboardAndMouse::{GetKeyState, VK_0, VK_SHIFT};
    let down = |vkey: u16| unsafe { GetKeyState(i32::from(vkey)) } < 0;
    (0..=9u8).find(|n| down(VK_0.0 + u16::from(*n))).map(|n| (n, down(VK_SHIFT.0)))
}

/// Elsewhere the keys are taken by the names GPUI gives them.
#[cfg(not(windows))]
pub fn digit_key_down() -> Option<(u8, bool)> {
    None
}

/// Whether Shift is held now: held while the app starts, it asks for the safe mode (`custom::start`).
#[cfg(windows)]
pub fn shift_held() -> bool {
    use windows::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_SHIFT};
    // (the high bit: down now)
    unsafe { (GetAsyncKeyState(VK_SHIFT.0 as i32) as u16) & 0x8000 != 0 }
}

/// Elsewhere the keyboard cannot be read before a window exists: `--safe-mode` asks for it.
#[cfg(not(windows))]
pub fn shift_held() -> bool {
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn materials_start_with_windows_11_22h2() {
        assert!(has_system_backdrops(22621));
        assert!(has_system_backdrops(26100));
        assert!(!has_system_backdrops(19045), "Windows 10");
        assert!(has_system_backdrops(0), "an unreadable build counts as yes");
    }
}
