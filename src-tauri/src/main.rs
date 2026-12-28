mod detect;

// async keeps the call off the window's main thread.
#[tauri::command]
async fn focused_app() -> Option<String> {
    detect::focused_app()
}

#[tauri::command]
async fn debug_window(titles: bool) -> Option<String> {
    detect::debug_line(titles)
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![focused_app, debug_window])
        .run(tauri::generate_context!())
        .expect("failed to start Snarkagotchi");
}
