//! The pages shown in the content area. Each one is a function that gives the cards and sections of its column;
//! `Shell::page_body` (`src/app.rs`) chooses which.

use std::path::PathBuf;

use gpui_kit::App;

pub mod about;
// @bodyshell:if agents
pub mod agents;
// @bodyshell:end
pub mod appearance;
// @bodyshell:if agents
pub mod artifacts;
pub mod browser;
pub mod chat;
pub mod compare;
// @bodyshell:end
// @bodyshell:if gallery
pub mod components;
pub mod glass;
// @bodyshell:end
pub mod home;
// @bodyshell:if agents
pub mod orchestration;
pub mod plugins;
pub mod providers;
// @bodyshell:end
pub mod shortcuts;

/// Opens a folder in the system's file manager, creating it first when it is not there yet.
pub fn open_folder(dir: Option<PathBuf>, cx: &mut App) {
    let Some(dir) = dir else { return };
    if let Err(e) = std::fs::create_dir_all(&dir) {
        log::warn!("could not create {}: {e}", dir.display());
        return;
    }
    cx.open_with_system(&dir);
}
