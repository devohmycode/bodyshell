//! Window trial for Slint 1.19.1 on Windows 11 (docs/window-trial.md): a window without a system frame, its own
//! title bar, moving, resizing, maximizing, the window's material (Mica, Mica Alt, Acrylic), shadow and corners.
//! Run from this folder: TRIAL_BACKDROP=mica|tabbed|acrylic|none cargo run
//! The window stays on top for about five seconds, prints one line per probe and quits by itself. The pixel probes
//! read single pixels of the screen inside (or just beside) the trial's own window, which is on top.

use std::cell::Cell;
use std::rc::Rc;

use slint::winit_030::{WinitWindowAccessor, winit};

slint::slint! {
    #[edition = "1.19"]
    export component Trial inherits Window {
        in property <bool> frameless: true;
        in property <brush> content: transparent;
        no-frame: frameless;
        resize-border-width: 6px;
        always-on-top: true;
        title: "slint-window-trial";
        background: transparent;
        preferred-width: 640px;
        preferred-height: 400px;
        VerticalLayout {
            Rectangle {
                height: 40px;
                background: #3366cc;
                WindowMoveArea {
                    Text { text: "Drag me (WindowMoveArea)"; color: white; }
                }
            }
            Rectangle { background: root.content; }
        }
    }
}

#[cfg(windows)]
mod probe {
    use raw_window_handle::{HasWindowHandle, RawWindowHandle};
    use windows::Win32::Foundation::{HWND, RECT};
    use windows::Win32::Graphics::Dwm::{DWMWA_SYSTEMBACKDROP_TYPE, DwmGetWindowAttribute};
    use windows::Win32::Graphics::Gdi::{GetDC, GetPixel, ReleaseDC};
    use windows::Win32::UI::WindowsAndMessaging::*;

    pub fn hwnd(w: &super::winit::window::Window) -> Option<HWND> {
        match w.window_handle().ok()?.as_raw() {
            RawWindowHandle::Win32(h) => Some(HWND(h.hwnd.get() as *mut core::ffi::c_void)),
            _ => None,
        }
    }

    pub fn style(h: HWND) -> String {
        let s = unsafe { GetWindowLongPtrW(h, GWL_STYLE) } as u32;
        let has = |f: WINDOW_STYLE| if s & f.0 == f.0 { "yes" } else { "no" };
        format!(
            "style=0x{s:08X} caption={} thickframe(resizable border)={} sysmenu={} minbox={} maxbox={}",
            has(WS_CAPTION),
            has(WS_THICKFRAME),
            has(WS_SYSMENU),
            has(WS_MINIMIZEBOX),
            has(WS_MAXIMIZEBOX)
        )
    }

    pub fn backdrop(h: HWND) -> i32 {
        let mut v: i32 = -1;
        let _ = unsafe { DwmGetWindowAttribute(h, DWMWA_SYSTEMBACKDROP_TYPE, &mut v as *mut i32 as *mut _, 4) };
        v
    }

    pub fn rect(h: HWND) -> RECT {
        let mut r = RECT::default();
        let _ = unsafe { GetWindowRect(h, &mut r) };
        r
    }

    pub fn zoomed(h: HWND) -> bool {
        unsafe { IsZoomed(h) }.as_bool()
    }

    pub fn iconic(h: HWND) -> bool {
        unsafe { IsIconic(h) }.as_bool()
    }

    /// One pixel of the screen, as #RRGGBB (only inside this trial's own topmost window).
    pub fn pixel(x: i32, y: i32) -> String {
        unsafe {
            let dc = GetDC(None);
            let c = GetPixel(dc, x, y).0;
            ReleaseDC(None, dc);
            format!("#{:02X}{:02X}{:02X}", c & 0xFF, (c >> 8) & 0xFF, (c >> 16) & 0xFF)
        }
    }
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let backdrop = std::env::var("TRIAL_BACKDROP").unwrap_or_else(|_| "mica".into());
    let chosen = backdrop.clone();
    let mut selector = slint::BackendSelector::new().backend_name("winit".into());
    #[cfg(windows)]
    {
        use winit::platform::windows::{BackdropType, WindowAttributesExtWindows};
        selector = selector.with_winit_window_attributes_hook(move |attrs| {
            let kind = match chosen.as_str() {
                "mica" => Some(BackdropType::MainWindow),
                "acrylic" => Some(BackdropType::TransientWindow),
                "tabbed" => Some(BackdropType::TabbedWindow),
                _ => None,
            };
            match kind {
                Some(k) => attrs.with_system_backdrop(k),
                None => attrs,
            }
        });
    }
    selector.select()?;

    let ui = Trial::new()?;
    if std::env::var("TRIAL_FRAMED").is_ok() {
        ui.set_frameless(false);
    }
    println!("backdrop asked: {backdrop}");
    let step = Rc::new(Cell::new(0u32));
    let timer = slint::Timer::default();
    let weak = ui.as_weak();
    timer.start(slint::TimerMode::Repeated, std::time::Duration::from_millis(500), move || {
        let Some(ui) = weak.upgrade() else { return };
        let n = step.get();
        step.set(n + 1);
        let w = ui.window();
        #[cfg(windows)]
        {
            let Some(h) = w.with_winit_window(|ww| probe::hwnd(ww)).flatten() else {
                println!("no HWND yet");
                return;
            };
            let r = probe::rect(h);
            match n {
                1 => {
                    println!("{}", probe::style(h));
                    println!("DWMWA_SYSTEMBACKDROP_TYPE = {} (0 auto, 1 none, 2 Mica, 3 Acrylic, 4 Mica Alt)", probe::backdrop(h));
                    println!("decorated (winit) = {}", w.with_winit_window(|ww| ww.is_decorated()).unwrap_or(true));
                    println!("resizable (winit) = {}", w.with_winit_window(|ww| ww.is_resizable()).unwrap_or(false));
                    println!("rect = {},{} {}x{}", r.left, r.top, r.right - r.left, r.bottom - r.top);
                    let bar = probe::pixel(r.left + 12, r.top + 10);
                    let body = probe::pixel(r.left + (r.right - r.left) / 2, r.top + (r.bottom - r.top) * 3 / 4);
                    println!("pixel title bar (expect #3366CC) = {bar}; pixel transparent content = {body}");
                }
                2 => {
                    println!("before set_position: rect = {},{}", r.left, r.top);
                    w.set_position(slint::PhysicalPosition::new(r.left + 60, r.top + 40));
                }
                3 => {
                    println!("after set_position(+60,+40): rect = {},{}", r.left, r.top);
                    w.set_size(slint::PhysicalSize::new((r.right - r.left + 100) as u32, (r.bottom - r.top + 50) as u32));
                }
                4 => {
                    println!("set_size(+100,+50): rect now {}x{}", r.right - r.left, r.bottom - r.top);
                    w.set_maximized(true);
                }
                5 => {
                    println!("set_maximized(true): IsZoomed = {}, is_maximized = {}", probe::zoomed(h), w.is_maximized());
                    w.set_maximized(false);
                }
                6 => {
                    println!("set_maximized(false): IsZoomed = {}", probe::zoomed(h));
                    w.set_minimized(true);
                }
                7 => {
                    println!("set_minimized(true): IsIconic = {}, is_minimized = {}", probe::iconic(h), w.is_minimized());
                    w.set_minimized(false);
                }
                8 => {
                    println!("set_minimized(false): IsIconic = {}", probe::iconic(h));
                    use winit::platform::windows::{BackdropType, WindowExtWindows};
                    w.with_winit_window(|ww| ww.set_system_backdrop(BackdropType::TransientWindow));
                }
                9 => {
                    println!("set_system_backdrop(Acrylic) at run time: DWMWA_SYSTEMBACKDROP_TYPE = {}", probe::backdrop(h));
                    let body = probe::pixel(r.left + (r.right - r.left) / 2, r.top + (r.bottom - r.top) * 3 / 4);
                    println!("pixel transparent content after the switch = {body}");
                    println!("corner pixel (rounded corners show what is behind, square ones #3366CC) = {}", probe::pixel(r.left, r.top));
                    println!("pixel 3 px below the bottom edge, no shadow asked = {}", probe::pixel(r.left + (r.right - r.left) / 2, r.bottom + 3));
                    use winit::platform::windows::WindowExtWindows;
                    w.with_winit_window(|ww| ww.set_undecorated_shadow(true));
                }
                10 => {
                    println!("pixel 3 px below the bottom edge, set_undecorated_shadow(true) = {}", probe::pixel(r.left + (r.right - r.left) / 2, r.bottom + 3));
                    println!("corner pixel with the shadow = {}", probe::pixel(r.left, r.top));
                    let _ = slint::quit_event_loop();
                }
                _ => {}
            }
        }
        #[cfg(not(windows))]
        {
            let _ = (w, n);
            let _ = slint::quit_event_loop();
        }
    });
    ui.run()?;
    Ok(())
}
