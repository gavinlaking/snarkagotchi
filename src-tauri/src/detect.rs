//! Works out which app has focus. Window titles stay in this module, unless the
//! debug panel is recording with "Include titles" ticked.
use std::process::Command;

/// Returns an app ID, or None to keep the previous one (no extension, or the pet has focus).
pub fn focused_app() -> Option<String> {
    let (class, title) = focused_window()?;
    classify(&class, &title).map(String::from)
}

/// One line for the debug list: class, matched ID and, only if asked for, the title.
pub fn debug_line(titles: bool) -> Option<String> {
    let (class, title) = focused_window()?;
    line(&class, &title, titles)
}

fn line(class: &str, title: &str, titles: bool) -> Option<String> {
    let id = classify(class, title)?;
    let mut out = format!("{class} -> {id}");
    if titles {
        let clean: String = title.chars().filter(|c| !c.is_control()).take(120).collect();
        out.push_str(&format!(" | {clean}"));
    }
    Some(out)
}

/// Keeps the pet's own window above the others, or stops doing so. Wayland will not
/// let an app do this itself, so Window Calls does it. Returns false if it could not.
pub fn set_above(on: bool) -> bool {
    let id = window_calls(&["List"]).and_then(|reply| own_window(&reply, std::process::id()));
    let method = if on { "MakeAbove" } else { "UnmakeAbove" };
    id.is_some_and(|id| window_calls(&[method, "u", &id.to_string()]).is_some())
}

fn own_window(reply: &str, pid: u32) -> Option<u64> {
    windows(reply)?.iter().find(|w| w["pid"] == pid)?["id"].as_u64()
}

/// Calls a method of the Window Calls extension and returns the raw reply.
fn window_calls(method: &[&str]) -> Option<String> {
    let out = Command::new("busctl")
        .args([
            "--user", "--json=short", "call", "org.gnome.Shell",
            "/org/gnome/Shell/Extensions/Windows",
            "org.gnome.Shell.Extensions.Windows",
        ])
        .args(method)
        .output()
        .ok()?;
    out.status.success().then(|| String::from_utf8_lossy(&out.stdout).into_owned())
}

fn focused_window() -> Option<(String, String)> {
    parse(&window_calls(&["List"])?)
}

fn windows(reply: &str) -> Option<Vec<serde_json::Value>> {
    let reply: serde_json::Value = serde_json::from_str(reply).ok()?;
    serde_json::from_str(reply["data"][0].as_str()?).ok()
}

fn parse(reply: &str) -> Option<(String, String)> {
    let windows = windows(reply)?;
    let w = windows.iter().find(|w| w["focus"] == true)?;
    let text = |key: &str| w[key].as_str().unwrap_or("").to_string();
    Some((text("wm_class"), text("title")))
}

fn classify(class: &str, title: &str) -> Option<&'static str> {
    let class = class.to_lowercase();
    let title = title.to_lowercase();
    let is = |names: &[&str]| names.iter().any(|n| class.contains(n));
    if is(&["snarkagotchi"]) {
        return None;
    }
    if is(&["ghostty", "gnome-terminal", "org.gnome.terminal", "org.gnome.console", "ptyxis", "kitty", "alacritty", "konsole"]) {
        return Some("terminal");
    }
    if is(&["dev.zed", "code-oss", "vscodium", "jetbrains"]) {
        return Some("editor");
    }
    if is(&["vorta", "cachyos", "org.gnome.settings", "org.gnome.calculator"]) {
        return Some("tinkering");
    }
    let browser = if is(&["firefox"]) {
        Some("firefox")
    } else if is(&["brave"]) {
        Some("brave")
    } else if is(&["chrome", "chromium"]) {
        Some("chrome")
    } else {
        None
    };
    // For web apps the title is the only clue. Native apps are matched on class.
    let text = if browser.is_some() { &title } else { &class };
    for (needle, id) in [
        ("clickup", "clickup"), ("heroku", "heroku_ci"), ("github", "github"),
        ("· pull request #", "github"), ("· issue #", "github"),
        ("outlook", "outlook"), ("microsoft teams", "teams"), ("teams-for-linux", "teams"), ("slack", "slack"),
        (" - claude", "claude"), ("localhost", "localhost"), ("0.0.0.0", "localhost"), (" - dozzle", "localhost"),
    ] {
        if text.contains(needle) {
            return Some(id);
        }
    }
    Some(browser.unwrap_or("general"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_windows() {
        assert_eq!(classify("com.mitchellh.ghostty", "~/Code"), Some("terminal"));
        assert_eq!(classify("firefox", "Pull requests · GitHub"), Some("github"));
        assert_eq!(classify("google-chrome", "Inbox - Outlook"), Some("outlook"));
        assert_eq!(classify("firefox", "BBC News"), Some("firefox"));
        assert_eq!(classify("Slack", ""), Some("slack"));
        assert_eq!(classify("org.gnome.Nautilus", "github"), Some("general"));
        assert_eq!(classify("snarkagotchi", ""), None);
        assert_eq!(classify("chromium", "Fix specs by someone · Pull Request #12 · org/repo - Chromium"), Some("github"));
        assert_eq!(classify("dev.zed.Zed", "a project"), Some("editor"));
        assert_eq!(classify("brave-browser", "localhost - Brave"), Some("localhost"));
        assert_eq!(classify("brave-browser", "News - Brave"), Some("brave"));
        assert_eq!(classify("firefox", "A plan - Claude — Mozilla Firefox"), Some("claude"));
        assert_eq!(classify("org.gnome.Settings", "Settings"), Some("tinkering"));
    }

    #[test]
    fn leaves_titles_out_unless_asked() {
        assert_eq!(line("firefox", "Secret", false).unwrap(), "firefox -> firefox");
        assert_eq!(line("firefox", "Secret", true).unwrap(), "firefox -> firefox | Secret");
    }

    #[test]
    fn finds_its_own_window() {
        let reply = r#"{"type":"s","data":["[{\"pid\":7,\"id\":100},{\"pid\":42,\"id\":3000000001}]"]}"#;
        assert_eq!(own_window(reply, 42), Some(3000000001));
        assert_eq!(own_window(reply, 9), None);
    }

    #[test]
    fn reads_the_focused_window() {
        let reply = r#"{"type":"s","data":["[{\"wm_class\":\"firefox\",\"focus\":false},{\"wm_class\":\"com.mitchellh.ghostty\",\"focus\":true}]"]}"#;
        assert_eq!(parse(reply), Some(("com.mitchellh.ghostty".into(), String::new())));
        assert_eq!(parse("nonsense"), None);
    }
}
