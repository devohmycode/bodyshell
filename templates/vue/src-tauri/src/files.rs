//! The file browser's commands (the `files` module): list a folder, the usual places and the drives, read the start
//! of a text file or an image for the preview, open a path with the system's app. `src/files/tauriSource.ts` calls
//! them. Errors start with "missing:" or "denied:" when the page has its own words for them.

use std::fs;
use std::io::{ErrorKind, Read};
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use serde::Serialize;
use tauri::{AppHandle, Manager};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    name: String,
    path: String,
    is_folder: bool,
    size: Option<u64>,
    modified: Option<f64>,
    hidden: bool,
}

#[derive(Serialize)]
pub struct Place {
    id: &'static str,
    path: String,
}

#[derive(Serialize)]
pub struct Drive {
    name: String,
    path: String,
    total: u64,
    free: u64,
}

fn describe(error: std::io::Error, path: &str) -> String {
    match error.kind() {
        ErrorKind::NotFound | ErrorKind::NotADirectory => format!("missing: {path}"),
        ErrorKind::PermissionDenied => format!("denied: {path}"),
        _ => format!("{error}: {path}"),
    }
}

#[cfg(windows)]
fn is_hidden(name: &str, metadata: &fs::Metadata) -> bool {
    use std::os::windows::fs::MetadataExt;
    const HIDDEN: u32 = 0x2;
    const SYSTEM: u32 = 0x4;
    name.starts_with('.') || metadata.file_attributes() & (HIDDEN | SYSTEM) != 0
}

#[cfg(not(windows))]
fn is_hidden(name: &str, _metadata: &fs::Metadata) -> bool {
    name.starts_with('.')
}

fn read_folder(path: &str, show_hidden: bool) -> Result<Vec<Entry>, String> {
    let mut out = Vec::new();
    for item in fs::read_dir(path).map_err(|e| describe(e, path))? {
        // An item that vanished or cannot be read is left out, not an error for the whole folder.
        let Ok(item) = item else { continue };
        let Ok(metadata) = item.metadata() else { continue };
        let name = item.file_name().to_string_lossy().into_owned();
        let hidden = is_hidden(&name, &metadata);
        if hidden && !show_hidden {
            continue;
        }
        // A link to a folder counts as a folder.
        let is_folder = metadata.is_dir() || (metadata.is_symlink() && item.path().is_dir());
        out.push(Entry {
            path: item.path().to_string_lossy().into_owned(),
            is_folder,
            size: (!is_folder).then_some(metadata.len()),
            modified: metadata
                .modified()
                .ok()
                .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
                .map(|age| age.as_millis() as f64),
            hidden,
            name,
        });
    }
    Ok(out)
}

/// The folder's items: folders and files, hidden ones only when asked.
#[tauri::command]
pub async fn files_list(path: String, show_hidden: bool) -> Result<Vec<Entry>, String> {
    tauri::async_runtime::spawn_blocking(move || read_folder(&path, show_hidden))
        .await
        .map_err(|e| e.to_string())?
}

/// Where the browser opens: the user's home folder.
#[tauri::command]
pub fn files_home(app: AppHandle) -> Result<String, String> {
    app.path()
        .home_dir()
        .map(|p| p.to_string_lossy().into_owned())
        .map_err(|e| e.to_string())
}

/// The usual folders that exist on this computer.
#[tauri::command]
pub fn files_places(app: AppHandle) -> Vec<Place> {
    let paths = app.path();
    let candidates: [(&'static str, tauri::Result<PathBuf>); 7] = [
        ("home", paths.home_dir()),
        ("desktop", paths.desktop_dir()),
        ("documents", paths.document_dir()),
        ("downloads", paths.download_dir()),
        ("pictures", paths.picture_dir()),
        ("music", paths.audio_dir()),
        ("videos", paths.video_dir()),
    ];
    candidates
        .into_iter()
        .filter_map(|(id, path)| path.ok().filter(|p| p.is_dir()).map(|p| (id, p)))
        .map(|(id, path)| Place { id, path: path.to_string_lossy().into_owned() })
        .collect()
}

/// The drives and mounted volumes, with their size and free space.
#[tauri::command]
pub fn files_drives() -> Vec<Drive> {
    let Ok(disks) = sysinfo::Disks::new_with_refreshed_list() else {
        return Vec::new();
    };
    let mut out: Vec<Drive> = disks
        .iter()
        .filter(|disk| disk.total_space() > 0)
        .map(|disk| {
            let path = disk.mount_point().to_string_lossy().into_owned();
            let label = disk.name().to_string_lossy();
            let name = if cfg!(windows) && !label.is_empty() {
                format!("{label} ({})", path.trim_end_matches('\\'))
            } else {
                path.clone()
            };
            Drive { name, path, total: disk.total_space(), free: disk.available_space() }
        })
        .collect();
    out.sort_by(|a, b| a.path.cmp(&b.path));
    out.dedup_by(|a, b| a.path == b.path);
    out
}

/// The first bytes of a file as text, or nothing when they look binary.
#[tauri::command]
pub async fn files_read_text(path: String, max_bytes: u64) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut bytes = Vec::new();
        fs::File::open(&path)
            .and_then(|file| file.take(max_bytes).read_to_end(&mut bytes))
            .map_err(|e| describe(e, &path))?;
        Ok(if bytes.contains(&0) { None } else { Some(String::from_utf8_lossy(&bytes).into_owned()) })
    })
    .await
    .map_err(|e| e.to_string())?
}

/// An image's bytes, sent as they are (an ArrayBuffer on the page); none when the file is larger than `max_bytes`.
#[tauri::command]
pub async fn files_read_image(path: String, max_bytes: u64) -> Result<tauri::ipc::Response, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let size = fs::metadata(&path).map_err(|e| describe(e, &path))?.len();
        let bytes = if size > max_bytes { Vec::new() } else { fs::read(&path).map_err(|e| describe(e, &path))? };
        Ok(tauri::ipc::Response::new(bytes))
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Opens a file with the app the system picks for it, or a folder in the system's file manager.
#[tauri::command]
pub fn files_open(path: String) -> Result<(), String> {
    if !Path::new(&path).exists() {
        return Err(format!("missing: {path}"));
    }
    open::that_detached(&path).map_err(|e| describe(e, &path))
}
