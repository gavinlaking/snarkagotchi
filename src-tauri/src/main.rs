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

/// Returns whether it worked, so the button never claims something untrue.
#[tauri::command]
async fn set_on_top(window: tauri::WebviewWindow, on: bool) -> bool {
    // Enough on macOS and X11. Wayland ignores it without reporting an error.
    let asked = window.set_always_on_top(on).is_ok();
    let wayland = std::env::var_os("WAYLAND_DISPLAY").is_some();
    detect::set_above(on) || (asked && !wayland)
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![focused_app, debug_window, set_on_top])
        .run(tauri::generate_context!())
        .expect("failed to start Snarkagotchi");
}
