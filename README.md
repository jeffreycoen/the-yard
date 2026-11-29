# The Yard

The Yard (working name Silent Thaw) is a browser survival game. You play Rook, a lone scavenger in a walled yard, looking for supplies while the dead hunt you by sight, sound and smell. Everything in it runs on its own deterministic physics engine: bodies, joints, falls, bullets through flesh and bone, wind on rounds and scent. The whole game is one HTML page with no outside scripts, written in plain JavaScript with raw WebGL2, built for phone (touch, portrait) and desktop.

Play it at https://jeffreycoen.github.io/the-yard/ (built from `main`).

## Build

Needs Node 22 or newer. Nothing to install.

```
node src/build.mjs
```

This joins the sources into `src/shell.html` and writes `src/index.html`, the playable page. Open that file in a browser. The order the files are joined in is listed in `src/build.mjs`: `ref.js`, `core.js`, `walker.js`, `body.js`, `lib.js`, `game.js`, `cam.js`, `tests.js`, `render.js`, `scene.js`, `app.js`.

## Tests

The tests are built into the game (`src/tests.js`) and also run in Node:

```
node tools/run-tests.cjs --quick
node tools/run-tests.cjs
```

The full run takes over an hour because some tests run movement searches inside the engine. `src/ref.js` holds a recorded reference run (seed, inputs and the expected world hash) that the replay test checks.

## What is where

See [MAP.md](MAP.md): every source file and its job, the tools, and how to format. `notes.md` is the running build log: every version, what was measured, and which numbers are guesses. Older entries in it name scripts by their old place in `src/`; they now live in `tools/` or `tools/old/`.

## Publishing

Every push to `main` builds the page and publishes it to GitHub Pages through `.github/workflows/pages.yml`. Pages must be set to deploy from GitHub Actions in the repository settings.
