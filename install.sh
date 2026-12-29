#!/usr/bin/env bash
# Builds Snarkagotchi and adds it to the app menu, for this user only (no sudo).
#   ./install.sh              install or update
#   ./install.sh --autostart  the same, and start it at login
#   ./install.sh --uninstall  remove it (the pet's save is kept)
set -euo pipefail
cd "$(dirname "$0")"

bin="$HOME/.local/bin/snarkagotchi"
data="${XDG_DATA_HOME:-$HOME/.local/share}"
entry="$data/applications/snarkagotchi.desktop"
icon="$data/icons/hicolor/512x512/apps/snarkagotchi.png"
autostart="${XDG_CONFIG_HOME:-$HOME/.config}/autostart/snarkagotchi.desktop"

case "${1:-}" in
  --uninstall)
    rm -f "$bin" "$entry" "$icon" "$autostart"
    echo "Snarkagotchi is uninstalled. It will remember this."
    exit ;;
  ''|--autostart) ;;
  *) echo "Usage: $0 [--autostart | --uninstall]" >&2; exit 2 ;;
esac

cargo build --release --locked --features tauri/custom-protocol --manifest-path src-tauri/Cargo.toml --target-dir src-tauri/target
install -Dm755 src-tauri/target/release/snarkagotchi "$bin"
install -Dm644 src-tauri/icons/icon.png "$icon"
mkdir -p "$(dirname "$entry")"
cat > "$entry" <<EOF
[Desktop Entry]
Type=Application
Name=Snarkagotchi
Comment=A small pet with large opinions
Exec="$bin"
Icon=$icon
Terminal=false
Categories=Game;Simulation;
StartupWMClass=snarkagotchi
EOF
if [ "${1:-}" = --autostart ]; then install -Dm644 "$entry" "$autostart"; fi
echo "Done. Look for Snarkagotchi in the app menu."
