# Snarkagotchi

## Run on CachyOS or Arch

1. Install the tools:
   `sudo pacman -S --needed rustup base-devel webkit2gtk-4.1 librsvg`
2. Set the Rust toolchain: `rustup default stable`
3. Start the app: `cd src-tauri && cargo run`

The first build takes some minutes.

## App detection

Install the GNOME extension Window Calls. Without it, use the app buttons.

## Always on top

Select the pin at the top right. Select it again to stop. The app remembers your choice.

On GNOME with Wayland, this also needs Window Calls.

## Debug list

Open **Options**, then **Debug**, and tick **Record**. The blindfold and sleep stop the recording.

## Test

`node test.js`

`cd src-tauri && cargo test`
