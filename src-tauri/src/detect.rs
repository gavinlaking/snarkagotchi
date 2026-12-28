//! Works out which app has focus. Window titles are read here and never leave this module.
use std::process::Command;

/// Returns an app ID, or None to keep the previous one (no extension, or the pet has focus).
pub fn focused_app() -> Option<String> {
    let out = Command::new("busctl")
        .args([
            "--user", "--json=short", "call", "org.gnome.Shell",
            "/org/gnome/Shell/Extensions/Windows",
            "org.gnome.Shell.Extensions.Windows", "List",
        ])
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    parse(&String::from_utf8_lossy(&out.stdout)).map(String::from)
}

fn parse(reply: &str) -> Option<&'static str> {
    let reply: serde_json::Value = serde_json::from_str(reply).ok()?;
    let windows: Vec<serde_json::Value> = serde_json::from_str(reply["data"][0].as_str()?).ok()?;
    let w = windows.iter().find(|w| w["focus"] == true)?;
    classify(w["wm_class"].as_str().unwrap_or(""), w["title"].as_str().unwrap_or(""))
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
    let browser = if is(&["firefox"]) {
        Some("firefox")
    } else if is(&["chrome", "chromium", "brave"]) {
        Some("chrome")
    } else {
        None
    };
    // For web apps the title is the only clue. Native apps are matched on class.
    let text = if browser.is_some() { &title } else { &class };
    for (needle, id) in [
        ("clickup", "clickup"), ("heroku", "heroku_ci"), ("github", "github"),
        ("outlook", "outlook"), ("microsoft teams", "teams"), ("teams-for-linux", "teams"), ("slack", "slack"),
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
    }

    #[test]
    fn reads_the_focused_window() {
        let reply = r#"{"type":"s","data":["[{\"wm_class\":\"firefox\",\"focus\":false},{\"wm_class\":\"com.mitchellh.ghostty\",\"focus\":true}]"]}"#;
        assert_eq!(parse(reply), Some("terminal"));
        assert_eq!(parse("nonsense"), None);
    }
}
