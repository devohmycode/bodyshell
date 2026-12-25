//! Bodyshell on GPUI Community Edition: the GPUI application template in its own look, Graphite (a glass of neutral
//! greys), with a library of themes and frosted glass inside the window. A title bar, a navigation pane and the page
//! resting on the window's glass; menus, dialogs and islands that blur what is under them (gpui-ce's backdrop blur) with a sheen along their
//! top; smoothed corners; base controls; and appearance settings that are kept between runs.
//!
//! The settings come from rustyfiles and the agent components follow Zeron's (both MIT, see `LICENSE` and
//! `THIRD_PARTY_NOTICES.md`).

// (no console window behind the app in a release build)
#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

mod accent;
mod ai;
mod app;
// @bodyshell:if agents
mod artifacts;
// @bodyshell:end
mod chrome;
mod command_palette;
mod controls;
mod custom;
mod fonts;
mod i18n;
mod legible;
mod mica;
mod pages;
mod platform;
// @bodyshell:if live-agent
mod live;
// @bodyshell:end
// @bodyshell:if agents
mod plugins;
mod replay;
// @bodyshell:end
mod settings;
mod theme;
mod themes;

use gpui_kit::component::TitleBar;
use gpui_kit::*;

/// The name shown in the title bar and on the pages. Rename it with the app (see the README).
pub const APP_NAME: &str = "Bodyshell";
/// The app's identifier for the desktop (Linux groups windows and finds the `.desktop` file by it).
pub const APP_ID: &str = "bodyshell-gpui-ce";

fn main() {
    platform::restrict_library_search();
    // (the log goes to stderr: with --mcp, stdout carries the protocol)
    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or("warn")).init();
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.iter().any(|a| a == "--mcp") {
        // the MCP server for an agent that changes the app for the person: no window (see `custom::mcp`)
        std::process::exit(custom::mcp::run());
    }
    let safe_mode = args.iter().any(|a| a == "--safe-mode");
    // (what is said before the settings are read)
    i18n::set(i18n::Lang::of_the_system());
    platform::say_why_the_start_fails();
    // (`AllAssets`: the Lucide icons that `Icon` draws)
    gpui_kit::application().with_assets(gpui_kit::assets::AllAssets).run(move |cx| {
        gpui_kit::init(cx);
        fonts::init(cx);
        // the user layer before the settings: its font and shapes are part of the look they apply
        let safe = custom::start(safe_mode);
        // @bodyshell:if agents
        // (the MCP server asks the app only while it runs)
        cx.on_app_quit(|_| async {
            if let Some(base) = custom::base() {
                custom::rpc::stopped(&base);
            }
        })
        .detach();
        // @bodyshell:end
        settings::init(cx);
        let options = WindowOptions {
            window_bounds: Some(settings::get(cx).window.to_window_bounds(cx)),
            window_min_size: Some(size(px(720.), px(420.))),
            // (the name the taskbar and Alt+Tab show; the bar itself is drawn by the app: see `Shell::title_bar`)
            titlebar: Some(TitlebarOptions { title: Some(APP_NAME.into()), ..TitleBar::title_bar_options() }),
            app_id: Some(APP_ID.into()),
            ..TitleBar::window_options()
        };
        // asked for at creation, so the first frame already has its material
        let options = theme::with_window_material(options, theme::window_material(app::material_of(settings::get(cx).effective_backdrop()), cx));
        gpui_kit::open_window(options, cx, move |window, cx| cx.new(|cx| app::Shell::new(window, cx, safe)))
            .unwrap_or_else(|error| panic!("{error:#}"));
        platform::window_opened();
        cx.activate(true);
    });
}
