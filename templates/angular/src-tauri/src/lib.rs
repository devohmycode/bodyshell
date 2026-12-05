/// Starts the desktop shell. The interface is the Angular app in `../src`;
/// add Tauri commands and plugins to the builder here.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
