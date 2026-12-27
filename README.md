# Snarkagotchi

## Run on CachyOS or Arch

1. Install the tools:
   `sudo pacman -S --needed rustup base-devel webkit2gtk-4.1 librsvg`
2. Set the Rust toolchain: `rustup default stable`
3. Start the app: `cd src-tauri && cargo run`

The first build takes some minutes.

## Test

`node test.js`
