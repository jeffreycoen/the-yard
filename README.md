# The Yard

The Yard (working name Silent Thaw) is a browser survival game. You play Rook, a lone scavenger in a walled yard, looking for supplies while the dead hunt you by sight, sound and smell. Everything in it runs on its own deterministic physics engine: bodies, joints, falls, bullets through flesh and bone, wind on rounds and scent. The whole game is one HTML page with no outside scripts, written in plain JavaScript with raw WebGL2, built for phone (touch, portrait) and desktop.

Play it at https://jeffreycoen.github.io/the-yard/ (built from `main`).

## Build

Needs Node 22 or newer. Nothing to install.

```
node src/build.mjs
```

This joins the sources into `src/shell.html` and writes `src/index.html`, the playable page. Open that file in a browser. The order the files are joined in is listed in `src/build.mjs`: `ref.js`, `core.js`, `mech.gen.js`, `body.js`, `lib.js`, `game.js`, `cam.js`, `tests.js`, `render.js`, `scene.js`, `app.js`.

## Tests

The tests are built into the game (`src/tests.js`) and also run in Node:

```
node src/run-tests.cjs --quick
node src/run-tests.cjs
```

The full run takes over an hour because some tests run movement searches inside the engine. `src/ref.js` holds a recorded reference run (seed, inputs and the expected world hash) that the replay test checks.

## What is where

- `src/` holds the game sources, the page shell, the build script, and the bench and check scripts (`*.cjs`). The scripts load the game files from their own folder, so run them from the repository root as `node src/<script>.cjs`. About 17 of the older bench scripts still name folders from the machine they were written on (`/home/user/...`, `/mnt/project-files/...`) and need that path changed before they run.
- `src/found/` holds movement sets saved from earlier bench searches.
- `src/mkmech.cjs` (with `mech.pre.js` and `mech.post.js`) first made `mech.gen.js` from the coldsnap walker. `mech.gen.js` has been edited by hand since, so it is the source now; do not regenerate it.
- `notes.md` is the running build log: every version, what was measured, and which numbers are guesses.

## Publishing

Every push to `main` builds the page and publishes it to GitHub Pages through `.github/workflows/pages.yml`. Pages must be set to deploy from GitHub Actions in the repository settings.
