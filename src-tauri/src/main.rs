mod detect;

// async keeps the call off the window's main thread.
#[tauri::command]
async fn focused_app() -> Option<String> {
    detect::focused_app()
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![focused_app])
        .run(tauri::generate_context!())
        .expect("failed to start Snarkagotchi");
}
