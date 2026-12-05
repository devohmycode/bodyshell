//! What depends on the system: the winit backend and the window Slint gets from it, the material behind the window
//! (Mica, Mica Alt, Acrylic on Windows 11 22H2 and later), its light or dark frame, its shadow and its icon.
//!
//! The window has no system frame (`no-frame` in `ui/app.slint`): the app draws its title bar, `WindowMoveArea` moves
//! the window and `resize-border-width` resizes it, all in Slint's stable API. What Slint does not cover goes through
//! winit, with Slint's `unstable-winit-030` feature: see `docs/window-trial.md` for what was tried and why.

use slint::winit_030::{EventResult, WinitWindowAccessor, winit};

use crate::settings::BackdropPref;

/// Whether the window can have a material: Windows 11 22H2 (build 22621) or later.
pub fn materials_available() -> bool {
    #[cfg(windows)]
    {
        windows_build().is_some_and(|b| b >= 22621)
    }
    #[cfg(not(windows))]
    {
        false
    }
}

/// The Windows build number, from the registry (`CurrentBuildNumber`).
#[cfg(windows)]
fn windows_build() -> Option<u32> {
    use windows::Win32::System::Registry::{HKEY_LOCAL_MACHINE, RRF_RT_REG_SZ, RegGetValueW};
    use windows::core::w;
    let mut buf = [0u16; 32];
    let mut len = (buf.len() * 2) as u32;
    // SAFETY: the buffer and its length in bytes are given together; the value is a short string.
    let status = unsafe {
        RegGetValueW(
            HKEY_LOCAL_MACHINE,
            w!(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion"),
            w!("CurrentBuildNumber"),
            RRF_RT_REG_SZ,
            None,
            Some(buf.as_mut_ptr().cast()),
            Some(&mut len),
        )
    };
    if status.is_err() {
        return None;
    }
    String::from_utf16_lossy(&buf[..(len as usize / 2)]).trim_end_matches('\0').parse().ok()
}

/// Whether the system asks for less motion: on Windows, "Animation effects" turned off in the accessibility
/// settings. Slint already skips the `animate` blocks then; the interface reads this for what moves on its own.
pub fn reduced_motion() -> bool {
    #[cfg(windows)]
    {
        use windows::Win32::UI::WindowsAndMessaging::{
            SPI_GETCLIENTAREAANIMATION, SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS, SystemParametersInfoW,
        };
        let mut animations = windows::core::BOOL::from(true);
        // SAFETY: SPI_GETCLIENTAREAANIMATION writes one BOOL at the address given.
        let read = unsafe {
            SystemParametersInfoW(
                SPI_GETCLIENTAREAANIMATION,
                0,
                Some((&raw mut animations).cast()),
                SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0),
            )
        };
        read.is_ok() && !animations.as_bool()
    }
    #[cfg(not(windows))]
    {
        false
    }
}

/// Whether a setting puts a material behind the window on this system.
pub fn material_on(backdrop: BackdropPref) -> bool {
    backdrop != BackdropPref::Solid && materials_available()
}

#[cfg(windows)]
fn backdrop_type(backdrop: BackdropPref) -> winit::platform::windows::BackdropType {
    use winit::platform::windows::BackdropType;
    if !material_on(backdrop) {
        return BackdropType::None;
    }
    match backdrop {
        BackdropPref::Mica => BackdropType::MainWindow,
        BackdropPref::MicaAlt => BackdropType::TabbedWindow,
        BackdropPref::Acrylic => BackdropType::TransientWindow,
        BackdropPref::Solid => BackdropType::None,
    }
}

/// Selects Slint's winit backend and asks, for the window it creates, the material of the settings (so the first
/// frame already has it), the system's shadow and rounded corners (which a window without a frame lacks) and the
/// app's icon from the executable (`bodyshell.rc`).
pub fn select_backend(backdrop: BackdropPref) -> Result<(), slint::PlatformError> {
    let selector = slint::BackendSelector::new().backend_name("winit".into());
    #[cfg(windows)]
    let selector = selector.with_winit_window_attributes_hook(move |attrs| {
        use winit::platform::windows::{IconExtWindows, WindowAttributesExtWindows};
        let attrs = attrs.with_system_backdrop(backdrop_type(backdrop)).with_undecorated_shadow(true);
        match winit::window::Icon::from_resource(1, None) {
            Ok(icon) => attrs.with_window_icon(Some(icon.clone())).with_taskbar_icon(Some(icon)),
            Err(_) => attrs,
        }
    });
    #[cfg(not(windows))]
    let _ = backdrop;
    selector.select()
}

/// Keeps the window in step with the appearance: its material, and its frame light, dark or following the system
/// (`dark` is none). Returns whether the system is dark when the window can say (Windows, macOS).
pub fn apply(window: &slint::Window, dark: Option<bool>, backdrop: BackdropPref) -> Option<bool> {
    window
        .with_winit_window(|w| {
            #[cfg(windows)]
            {
                use winit::platform::windows::WindowExtWindows;
                w.set_system_backdrop(backdrop_type(backdrop));
            }
            #[cfg(not(windows))]
            let _ = backdrop;
            // the frame's theme also tints Mica
            w.set_theme(dark.map(|d| if d { winit::window::Theme::Dark } else { winit::window::Theme::Light }));
            if dark.is_none() { w.theme().map(|t| t == winit::window::Theme::Dark) } else { None }
        })
        .flatten()
}

/// Calls `f` when the system switches between light and dark while the window follows it.
pub fn on_system_theme_change(window: &slint::Window, mut f: impl FnMut(bool) + 'static) {
    window.on_winit_window_event(move |_, event| {
        if let winit::event::WindowEvent::ThemeChanged(theme) = event {
            f(*theme == winit::window::Theme::Dark);
        }
        EventResult::Propagate
    });
}
