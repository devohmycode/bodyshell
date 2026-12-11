//! Whether the system asks for less motion, which the spinner and the progress bar follow.

use std::sync::OnceLock;

/// Whether the system asks for less motion: on Windows, "Animation effects" turned off. egui does not tell; the
/// other systems are not asked, and their animations run. Read once, at the first call.
pub fn reduced_motion() -> bool {
    static REDUCED: OnceLock<bool> = OnceLock::new();
    *REDUCED.get_or_init(system_reduces_motion)
}

#[cfg(windows)]
fn system_reduces_motion() -> bool {
    #[link(name = "user32")]
    unsafe extern "system" {
        fn SystemParametersInfoW(action: u32, param: u32, value: *mut std::ffi::c_void, ini: u32) -> i32;
    }
    const SPI_GETCLIENTAREAANIMATION: u32 = 0x1042;
    let mut animate: i32 = 1;
    // SAFETY: the call writes one BOOL into `animate`, which lives through it.
    let read = unsafe { SystemParametersInfoW(SPI_GETCLIENTAREAANIMATION, 0, (&raw mut animate).cast(), 0) };
    read != 0 && animate == 0
}

#[cfg(not(windows))]
fn system_reduces_motion() -> bool {
    false
}
