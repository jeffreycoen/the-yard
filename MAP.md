# What lives where

The page is plain JavaScript with no outside libraries. `src/build.mjs` joins the source files below, in this order, into `src/shell.html` and writes `src/index.html`. Each file is one self-contained block that puts what it offers on the shared object `G` (for example `G.core`, `G.game`), and later files use what earlier ones put there. The page code (`app.js`) reads the simulation through `G.game` and `G.core`.

## The game (`src/`)

| File | Lines | Job |
| --- | --- | --- |
| `ref.js` | 1 | A recorded reference run (seed, inputs, expected hash). Written by `tools/mkref.cjs`; do not edit by hand. |
| `core.js` | 2,400 | The physics engine: rigid bodies, joints, contacts, fixed sine and cosine so every machine gets the same numbers. No page code. |
| `walker.js` | 5,400 | The walking machine the zombie's body is built on. First copied from coldsnap's walker and edited by hand since; this file is the source. |
| `body.js` | 940 | A person's jointed body (sizes, weights, joint limits). |
| `lib.js` | 50 | Movement starting sets found by earlier searches (numbers only). |
| `game.js` | 10,500 | The rules and everything simulated: the yard and the old map, Rook, the zombie, weapons, rounds through flesh and bone, wounds, senses, wind and scent, searching and prying, the command log and replays. No page code. |
| `cam.js` | 210 | Camera maths and touch gestures. No page code. |
| `tests.js` | 2,400 | The built-in tests. They run on the page and in Node. |
| `render.js` | 720 | The WebGL2 drawing engine. |
| `scene.js` | 2,050 | How things look: figures, guns, lamps, floors, blood and other effects. Draws only; never changes the game. |
| `app.js` | 5,100 | The page: controls (two sticks, attack, focus), the on-screen readouts, menus and inventory, sound, the main loop. |
| `shell.html` | 130 | The page's HTML and CSS. The joined code goes where it says `/*__CODE__*/`. |

### Finding your way in `game.js` and `app.js`

These two files are long. Big sections open with a comment whose first words are in capitals, so a search for the heading finds them. In `game.js`: `THE YARD`, `THE LAYOUT`, `CONTAINERS AND VEHICLES`, `COLDSNAP'S STICK FEED`, `CRAWLING`, `THE CRAB WALK`, `THE ARMY CRAWL`, `THE SURVIVOR'S BODY`, `SCRATCHES`, `THE LUNGE`, `LEANING IN TO BITE`, `FROZEN`, `WHAT THE CHARACTER SEES`, `WHAT IT KNOWS OF HIM`, `NERVES`, `MOVING AT A PERSON'S PACE`, `THE MACHINE'S LINKS AS A PERSON'S PARTS`, `WOUNDS ADD UP`, `WIND AND REAL FLIGHT`, `SCENT`, `COVER`, `FOCUS`, `THE MOVEMENT STICK`. Rounds through the zombie are `zRound`, blows are `zBlow`, wound effects are `zMechMul` and `zAfter`. In `app.js`: `HITS MADE VISIBLE`, `THE MOVEMENT STICK`, `TWO-STICK PLAY`, `THE CARRIED RETICLE`, `FOCUS`, `FIRE`, `THE OPENING SHOT`, `THE SIGNS THAT IT HURT HIM`, `TIME RUNNING`, `SIGHT`.

## Tools (`tools/`)

Run these from the repository root.

- `run-tests.cjs`: the test suite in Node. `--quick` takes about 4 minutes. The full run takes over an hour.
- `same-play.cjs`: prints hashes and fixed yard runs. Run it before and after any change that must not change play, and compare.
- `hits.cjs <seed> <weapon> <part> [range] [shots]`: how many rounds put the zombie down.
- `downed.cjs <seed> <weapon> <part> [range] [secs]`: what a downed zombie does next (distance, grabs, bites).
- `mkref.cjs [seed]`: records a new reference run into `src/ref.js`.
- `zbench.cjs`: the zombie movement bench.
- `found/`: movement sets saved from earlier searches.
- `old/`: every earlier one-off bench, lab and check script, kept for the record. Their paths were updated to the new layout, but many were written for one moment and may no longer run.

## Formatting

Prettier 3.3.3 with `.prettierrc.json`: `npx prettier@3.3.3 --write "src/**/*.{js,cjs,mjs}" "tools/**/*.cjs"`, or `npm run format`. Use `/* */` for comments that sit mid-line.
