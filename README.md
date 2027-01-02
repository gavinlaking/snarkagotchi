# Snarkagotchi

A small desktop pet with large opinions. Feed it, pat it, and let it judge how you spend your day.

It is a [Tauri](https://tauri.app) app: a little Rust, plain HTML and JavaScript, and no bundled browser. The snarks are pre-written, so it makes no network calls and costs nothing to run.

## Install on CachyOS or Arch

1. Install the tools:
   `sudo pacman -S --needed rustup base-devel webkit2gtk-4.1 librsvg`
2. Set the Rust toolchain: `rustup default stable`
3. Go to the repository folder.
4. Install the app: `./install.sh`
5. Open **Snarkagotchi** from the app menu.

The first build takes some minutes. The script installs for your user only and does not use `sudo`.

- To start the pet when you log in: `./install.sh --autostart`
- To update: `git pull`, then `./install.sh`
- To remove it: `./install.sh --uninstall`

## App detection

On GNOME with Wayland, install the extension [Window Calls](https://extensions.gnome.org/extension/4724/window-calls/). The pet can then make remarks about the app that you use.

Without it, the pet uses general remarks and office banter. You can also tell it what you are doing: open **Options** and select an app.

Window titles stay on your computer. The app uses them to recognise websites such as GitHub, and does not save them. **Blindfold** stops all detection.

## Care

- **Feed** fills Tummy, and **Pat** fills Attention.
- **Sleep** pauses everything until you select **Wake**.
- After 10 minutes without company, the pet naps for 5 minutes. The meters hold during the nap, so you can leave your desk for a while. If you continue to ignore it, they do run out in the end.

## Rate the snarks

Select a face beside the pet: good, neutral or bad. Select it again to remove the rating. The app remembers your ratings.

To share them, open **Options**, then **Debug**, and select **Copy ratings**. The list has only the pet's own lines, never window titles.

## Always on top

Select the pin at the top right. Select it again to stop. The app remembers your choice.

On GNOME with Wayland, this also needs Window Calls.

## Windows and macOS

Not supported yet. Tauri runs on both, but app detection has only been written for GNOME, and nobody has tested a build.

## Development

- Run without installing: `cd src-tauri && cargo run`
- Test: `node test.js`, then `cd src-tauri && cargo test`

| File | Contents |
|---|---|
| `src/snarks.js` | Every line, with its app, emotion, and optional eye gesture and hours |
| `src/pet.js` | The rules: moods, feeding, choice of snark |
| `src/characters.js` | The drawings |
| `src-tauri/src/detect.rs` | App detection and the pin |

To see which windows the pet detects, open **Options**, then **Debug**, and tick **Record**. The blindfold and sleep stop the recording.
