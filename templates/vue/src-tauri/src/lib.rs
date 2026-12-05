// @bodyshell:if files
mod files;
// @bodyshell:end

/// Starts the desktop shell. The interface is the Vue app in `../src`;
/// add Tauri commands and plugins to the builder here.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // @bodyshell:if files
        .invoke_handler(tauri::generate_handler![
            files::files_list,
            files::files_home,
            files::files_places,
            files::files_drives,
            files::files_read_text,
            files::files_read_image,
            files::files_open,
        ])
        // @bodyshell:end
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
