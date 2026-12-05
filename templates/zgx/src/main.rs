//! Bodyshell: a desktop app template on zgx (https://zgx.zeron.sh).
//!
//! The interface is Luau under `ui/`, read from the source tree (or from the
//! `ui` folder beside the executable) and reloaded as it is saved, keeping
//! its state. This host only makes the window, registers the fonts and
//! answers the scripts' actions:
//!
//! ```text
//! invoke  close                 the window closes
//! invoke  window.full_screen    (bool) full screen, entered or left
//! invoke  open_url              (string) an http(s) or mailto link, opened
//! invoke  appearance            (bool | nil) the window's own chrome dark,
//!                               light, or the system's
//! invoke  read_selection, clear_selection, copy_selection,
//!         look_up_selection, select_all      the text selection's menu
//! invoke  editor_menu.*         a field's context menu (src/editor_menu.rs)
//! call    fonts.list            the installed fonts (src/fonts.rs)
//! shared  platform              "windows", "macos" or "linux"
//! shared  window.corner_radius  the window's corner now (Windows)
//! shared  system.reduced_transparency, system.popups_blur
//!                               (src/transparency.rs)
//! ```
//!
//! Run: cargo run [-- --inspect]
//! `--inspect` serves devtools to `zgx inspect`.
//! `BODYSHELL_UI=<folder>` reads the scripts from another folder.
//!
//! From Zeron's zgx app (https://github.com/zeronsh/zeron, apps/zgx, MIT):
//! its window, its glass and its host actions, without the engine, the
//! account, sync and plugins.

// A release build opens no console window on Windows (a debug build keeps
// it: script errors and warnings are printed there).
#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

mod editor_menu;
mod fonts;
mod transparency;

use std::{cell::RefCell, path::PathBuf, rc::Rc, sync::Arc, time::Duration};

use zgx::{compose::component, platform::PlatformService, scene::Rect, widgets::Ui};
use zgx_desktop::{Application, FontData, Glass, GlassMaterial, Titlebar, WindowContext, WindowOptions};
use zgx_script::{ScriptHost, Value};

/// The window's title, and the name the system shows for the app.
const APP_NAME: &str = "Bodyshell";

/// Where `ui.persist` keeps its files (the settings: a folder of this name
/// in the user's application data).
const APP_ID: &str = "bodyshell";

/// The scripts' entry, under `ui/`.
const ENTRY: &str = "app.luau";

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // No type check after each reload unless asked (`ZGX_CHECK=1`): a debug
    // zgx host runs `luau-lsp analyze` over the whole app on every reload.
    // `zgx check ui` is the check; run it on purpose.
    if std::env::var_os("ZGX_CHECK").is_none() {
        // SAFETY: first thing in main, before any thread is started.
        unsafe { std::env::set_var("ZGX_CHECK", "0") };
    }
    let mut inspect = false;
    for arg in std::env::args().skip(1) {
        match arg.as_str() {
            "--inspect" => inspect = true,
            other => return Err(format!("unknown argument `{other}`: expected --inspect").into()),
        }
    }
    if inspect && std::env::var_os("ZGX_LAYOUT_WARNINGS").is_none() {
        // Devtools label every node with the script line that made it, and
        // turn the layout warnings on as they start: asked for from the
        // first load, the scripts record those lines as they first mount.
        // SAFETY: no other thread runs yet (arguments only, above).
        unsafe { std::env::set_var("ZGX_LAYOUT_WARNINGS", "1") };
    }

    let mut application = Application::new();
    for font in fonts() {
        application = application.font(font?);
    }
    application.window(main_window()).run(move |cx| open(cx, inspect))?;
    Ok(())
}

/// The window: an inset title bar over the colourless under-window blur,
/// which the theme's `background` tints. On Windows that's the acrylic
/// accent's blur of what's behind the window; with Transparency effects off,
/// plain glass goes solid. Resizable, its frame kept across launches.
fn main_window() -> WindowOptions {
    WindowOptions {
        title: APP_NAME.into(),
        width: 1080.,
        height: 720.,
        min_size: Some((760., 500.)),
        frame_autosave: Some("bodyshell-main".into()),
        decorations: cfg!(target_os = "macos"),
        titlebar: Titlebar::Inset,
        glass: Some(Glass::new(GlassMaterial::UnderWindowBackground).plain()),
        // (Windows: the caption buttons keep to the title row at any zoom,
        // the bar's whole 38, as ui/ds/title_bar.luau has it.)
        caption_height: Some(38.),
        ..Default::default()
    }
}

/// The scripts: `BODYSHELL_UI`, or the `ui` folder shipped beside the
/// executable (`Contents/Resources/ui` in a macOS bundle), or, in a
/// development build, this folder's `ui/`.
fn ui_dir() -> PathBuf {
    match std::env::var_os("BODYSHELL_UI") {
        Some(dir) if !dir.is_empty() => PathBuf::from(dir),
        _ => bundled_ui().unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("ui")),
    }
}

/// The scripts shipped with the executable this runs from, if any.
fn bundled_ui() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let dir = exe.parent()?;
    let ui = if cfg!(target_os = "macos") {
        dir.parent()?.join("Resources").join("ui")
    } else {
        dir.join("ui")
    };
    ui.join(ENTRY).is_file().then_some(ui)
}

/// Geist and Geist Mono (OFL, fonts/Geist-OFL.txt), built into the
/// executable: the theme's `font.sans` and `font.mono`.
fn fonts() -> impl Iterator<Item = Result<FontData, Box<dyn std::error::Error>>> {
    [
        &include_bytes!("../fonts/Geist.ttf")[..],
        include_bytes!("../fonts/Geist-Italic.ttf"),
        include_bytes!("../fonts/Geist-Medium.ttf"),
        include_bytes!("../fonts/Geist-SemiBold.ttf"),
        include_bytes!("../fonts/Geist-Bold.ttf"),
        include_bytes!("../fonts/GeistMono.ttf"),
        include_bytes!("../fonts/GeistMono-Medium.ttf"),
    ]
    .into_iter()
    .map(|bytes| FontData::new(Arc::<[u8]>::from(bytes)).map_err(Into::into))
}

/// The window's scripts: their host, what it answers, and the view they
/// build, reloaded as they are saved, with devtools when asked.
fn open(cx: &mut WindowContext, inspect: bool) {
    let ui = ui_dir();
    let mut host = ScriptHost::new(&cx.ui.runtime, ui.join(ENTRY)).app_id(APP_ID);
    // The words (ui/locales), loaded by the host itself before any script
    // runs: `ui.t` finds them from the first load. English is the source.
    let locales = ui.join("locales");
    if locales.join("en.json").exists() {
        host = host.i18n(locales, "en");
    }
    // `ui.window.titlebar_area` and `ui.window.controls`: where the window's
    // own buttons stand (ds/title_bar keeps clear of them).
    host.window_chrome(
        cx.window_info.titlebar_area.clone(),
        cx.window_info.controls.clone(),
    );
    host.window_zoom(&cx.ui);
    // `ui.window.size`.
    host.window_size(cx.viewport.clone());
    // `ui.window.full_screen` and its transition (macOS's animation, going
    // in or out, and how long it takes): the title bar's controls slide
    // over to where the traffic lights were, in step with it.
    {
        let transition = cx.full_screen_transition.clone();
        host.window_full_screen(cx.window_info.fullscreen.clone(), move || {
            transition.get().map(|transition| match transition {
                zgx_desktop::FullScreenTransition::Entering(duration) => (true, duration.as_secs_f64()),
                zgx_desktop::FullScreenTransition::Leaving(duration) => (false, duration.as_secs_f64()),
            })
        });
    }
    // The platform the window is on ("macos", "linux", "windows"): what the
    // window's own buttons are (ds/title_bar: macOS's traffic lights).
    host.shared("platform", std::env::consts::OS);
    // How much the desktop blurs behind the glass, where the app can tell
    // (ds/material tints the glass to suit it). Nil: the theme's own glass.
    host.shared("window.blur", Value::Nil);
    let window = cx.window.clone();
    host.action("close", move |_| window.close());
    // Full screen, entered or left (`ui.invoke("window.full_screen", on)`),
    // as the green button does.
    let window = cx.window.clone();
    host.action("window.full_screen", move |on| window.set_fullscreen(matches!(on, Value::Bool(true))));
    // A web page in the browser, or a `mailto:` in the mail app: what a
    // link's `href` opens. Anything else is ignored.
    host.action("open_url", |url| {
        if let Value::Str(url) = url
            && (url.starts_with("https://") || url.starts_with("http://") || url.starts_with("mailto:"))
            && !url.chars().any(char::is_control)
            && let Err(error) = open::that_detached(&*url)
        {
            eprintln!("bodyshell: the browser didn't open: {error}");
        }
    });
    // Scripts can't reach the text selection (zgx gives Luau no API for it):
    // `read_selection` puts it in the shared state `selection`, and
    // `clear_selection` ends it.
    let selection = host.shared("selection", Value::Nil);
    let ui_ = cx.ui.downgrade();
    host.action("read_selection", move |_| {
        if let Some(ui) = ui_.upgrade() {
            selection.set(selected(&ui));
        }
    });
    let ui_ = cx.ui.downgrade();
    host.action("clear_selection", move |_| {
        if let Some(ui) = ui_.upgrade() {
            ui.clear_text_selection();
        }
    });
    // `appearance(dark)`: the window's own chrome (the traffic lights, the
    // title bar's material; Windows' caption buttons and backdrop) in the
    // theme's appearance, `true` dark, `false` light, nil the system's. zgx
    // themes the content only.
    let window = cx.window.clone();
    host.action("appearance", move |value| {
        set_appearance(
            &window,
            match value {
                Value::Bool(dark) => Some(dark),
                _ => None,
            },
        )
    });
    // Whether the system asks for no transparency (Windows' Transparency
    // effects off): every glass solid (src/transparency.rs).
    transparency::install(cx, &host);
    // The installed fonts, for Appearance's font pickers (src/fonts.rs).
    fonts::install(&host);

    let _ = host.reload();
    // The scripts are read again as they are saved (state kept).
    cx.tasks.spawn(host.watch(Duration::from_millis(250)));
    if inspect {
        zgx_script::inspect::prepare();
    }
    // A press travels 6 points before it's a drag, so a click that wavers
    // stays a click. On macOS only: it gives no setting (zgx's own is 4);
    // elsewhere zgx follows the system's.
    #[cfg(target_os = "macos")]
    cx.ui.input.set_drag_threshold(6.);
    // The platform, which the selection's Copy and Look Up go through, is
    // found as the view mounts.
    let platform = selection_platform(cx, &host);
    // A field's menu (ds/editor_menu): Cut, Copy, Paste, Select All, Look Up.
    editor_menu::install(&host, cx.ui.downgrade(), platform.clone());
    let looks_up = host.shared("looks_up", false);
    let view = host.view();
    let handle = cx.render(component(move |cx| {
        let found = cx.try_service::<PlatformService>().map(|p| (*p).clone());
        looks_up.set(Value::from(found.as_ref().is_some_and(|p| p.0.looks_up())));
        *platform.borrow_mut() = found;
        view
    }));
    let devtools = if inspect {
        let session = zgx_script::inspect::Session::new(
            &cx.ui,
            handle.clone(),
            &host,
            Some(cx.inspector.clone()),
        );
        let tasks = cx.tasks.clone();
        match zgx_script::inspect::serve(session, ENTRY, move |task| tasks.spawn(task)) {
            Ok(server) => {
                eprintln!("bodyshell: devtools for {ENTRY} at {}", server.path().display());
                Some(server)
            }
            Err(error) => {
                eprintln!("bodyshell: devtools: {error}");
                None
            }
        }
    } else {
        None
    };
    // The window's corner radius as it is now, for the scripts' cards to stay
    // concentric with it (`window.corner_radius`, ui/ds/tokens.luau): on
    // Windows 11 8, square while maximized or in full screen (Windows rounds
    // neither), and on Windows 10 (0 from zgx). Windows' alone: macOS's cards
    // keep their own corner, and zgx knows no other platform's (it says 0).
    let corner = cfg!(windows).then(|| {
        let info = &cx.window_info;
        let (radius, fullscreen, bounds) = (info.corner_radius.clone(), info.fullscreen.clone(), info.bounds.clone());
        let told = host.shared("window.corner_radius", Value::Nil);
        cx.ui.runtime.effect(move || {
            let square = fullscreen.get() || bounds.with(fills_work_area);
            told.set(Value::from(if square { 0. } else { radius.get() }));
        })
    });
    let keep = RefCell::new(Some((host, devtools, corner)));
    cx.on_closed(move || {
        if let Some((host, devtools, corner)) = keep.borrow_mut().take() {
            // The scripts' last word before what they saved is written: a
            // save still waiting on a timer goes now, as no timer fires
            // after this. (Read at once: setting it runs what follows it.)
            host.shared("app.closing", Value::Bool(false))
                .set(Value::Bool(true));
            host.save();
            drop(devtools);
            drop(corner);
        }
    });
}

/// The selection for scripts: its text, and its first and last lines as they
/// show, in the window's points (`top`, `bottom`). Either is missing while the
/// row holding that end is scrolled away. Nil with nothing selected.
fn selected(ui: &Ui) -> Value {
    if !ui.has_text_selection() {
        return Value::Nil;
    }
    let text = ui.selected_text();
    let mut lines: Vec<Rect> = Vec::new();
    if let Some((anchor, focus)) = ui.text_selection() {
        let scene = ui.scene.borrow();
        for node in [anchor.node, focus.node] {
            if !scene.contains(node) {
                continue;
            }
            let at = scene.bounds(node);
            if let Some(highlight) = scene.text_highlight(node) {
                lines.extend(highlight.rects.iter().map(|r| Rect {
                    x: at.x + r.x,
                    y: at.y + r.y,
                    ..*r
                }));
            }
        }
    }
    let line = |r: &Rect| {
        let n = |v: f32| Value::from(f64::from(v));
        Value::record([
            ("x", n(r.x)),
            ("y", n(r.y)),
            ("w", n(r.width)),
            ("h", n(r.height)),
        ])
    };
    let mut fields = vec![("text", Value::from(text.as_str()))];
    if let Some(top) = lines.iter().min_by(|a, b| a.y.total_cmp(&b.y)) {
        fields.push(("top", line(top)));
    }
    if let Some(bottom) = lines.iter().max_by(|a, b| a.y.total_cmp(&b.y)) {
        fields.push(("bottom", line(bottom)));
    }
    Value::record(fields)
}

/// Every window's native appearance: dark, light, or (`None`) the system's.
#[cfg(target_os = "macos")]
fn set_appearance(_window: &zgx_desktop::WindowHandle, dark: Option<bool>) {
    use objc2::{class, msg_send, runtime::AnyObject};
    use objc2_foundation::NSString;
    // SAFETY: `+[NSApplication sharedApplication]` and `+[NSAppearance
    // appearanceNamed:]` return objects AppKit keeps (unretained, used at
    // once); `-[NSApplication setAppearance:]` takes one or nil. On the main
    // thread, as every host action runs.
    unsafe {
        let app: *mut AnyObject = msg_send![class!(NSApplication), sharedApplication];
        let appearance: *mut AnyObject = match dark {
            Some(dark) => {
                let name = NSString::from_str(if dark {
                    "NSAppearanceNameDarkAqua"
                } else {
                    "NSAppearanceNameAqua"
                });
                msg_send![class!(NSAppearance), appearanceNamed: &*name]
            }
            None => std::ptr::null_mut(),
        };
        let _: () = msg_send![app, setAppearance: appearance];
    }
}

/// The window's own chrome in the theme's appearance, or (`None`) the
/// system's: Windows' caption buttons (zgx's, which follow the window's
/// theme, not zgx's) and its backdrop, and Linux's dark or light variant.
#[cfg(not(target_os = "macos"))]
fn set_appearance(window: &zgx_desktop::WindowHandle, dark: Option<bool>) {
    use zgx::theme::Appearance;
    window.set_theme(dark.map(|dark| if dark { Appearance::Dark } else { Appearance::Light }));
}

/// What a menu over selected text does (zgx keeps its own menu's actions from
/// scripts): `copy_selection`, as rich text and plain; `look_up_selection`;
/// `select_all`, in the region the selection is in. The platform they go
/// through is the caller's to fill in.
fn selection_platform(cx: &mut WindowContext, host: &ScriptHost) -> Rc<RefCell<Option<PlatformService>>> {
    let platform: Rc<RefCell<Option<PlatformService>>> = Rc::default();
    let (ui, service) = (cx.ui.downgrade(), platform.clone());
    host.action("copy_selection", move |_| {
        if let (Some(ui), Some(service)) = (ui.upgrade(), &*service.borrow()) {
            service.0.set_clipboard_rich_text(ui.selected_text(), ui.selected_html());
        }
    });
    let (ui, service) = (cx.ui.downgrade(), platform.clone());
    host.action("look_up_selection", move |_| {
        if let (Some(ui), Some(service)) = (ui.upgrade(), &*service.borrow()) {
            ui.look_up_selection(service);
        }
    });
    let ui = cx.ui.downgrade();
    host.action("select_all", move |_| {
        if let Some(ui) = ui.upgrade()
            && let Some((anchor, _)) = ui.text_selection()
        {
            ui.select_all_text(anchor.node);
        }
    });
    platform
}

/// Whether a window at `bounds` fills its monitor's work area (the screen less
/// the taskbar): maximized, as a frameless window's client is then (winit
/// fits it to the work area), within a pixel.
#[cfg(windows)]
fn fills_work_area(bounds: &zgx_desktop::WindowBounds) -> bool {
    use windows_sys::Win32::{
        Foundation::POINT,
        Graphics::Gdi::{GetMonitorInfoW, MONITOR_DEFAULTTONEAREST, MONITORINFO, MonitorFromPoint},
    };
    let Some((x, y)) = bounds.position else { return false };
    let (w, h) = (bounds.size.0 as i32, bounds.size.1 as i32);
    let mut info = MONITORINFO { cbSize: size_of::<MONITORINFO>() as u32, ..Default::default() };
    // SAFETY: the monitor nearest the window's middle (always one, by the
    // flag), and a MONITORINFO sized as the call asks.
    let found = unsafe { GetMonitorInfoW(MonitorFromPoint(POINT { x: x + w / 2, y: y + h / 2 }, MONITOR_DEFAULTTONEAREST), &mut info) } != 0;
    let work = info.rcWork;
    found && ((work.right - work.left) - w).abs() <= 1 && ((work.bottom - work.top) - h).abs() <= 1
}
#[cfg(not(windows))]
fn fills_work_area(_bounds: &zgx_desktop::WindowBounds) -> bool {
    false
}
