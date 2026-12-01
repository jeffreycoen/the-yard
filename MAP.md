# What lives where

The page is plain JavaScript with no outside libraries. `src/build.mjs` joins the sources below, in the order `src/sources.json` lists, into `src/shell.html` and writes `src/index.html`. Each source is one self-contained block that puts what it offers on the shared object `G` (for example `G.core`, `G.game`), and later ones use what earlier ones put there.

The two largest, `game.js` and `app.js`, are kept as folders of smaller files by job (`src/game/`, `src/app/`). Their parts are joined in the listed order inside one shared block, so a part can use any name from another part of the same folder, but a part cannot be loaded on its own. `src/join.cjs` does the joining for the build, and its `load()` runs the same code in Node for the tools. To add a part, put the file in the folder and add its name to `src/sources.json` where it belongs in the order. The page code (`app.js`) reads the simulation through `G.game` and `G.core`.

## The game (`src/`)

| File | Lines | Job |
| --- | --- | --- |
| `ref.js` | 1 | A recorded reference run (seed, inputs, expected hash). Written by `tools/mkref.cjs`; do not edit by hand. |
| `core.js` | 2,400 | The physics engine: rigid bodies, joints, contacts, fixed sine and cosine so every machine gets the same numbers. No page code. |
| `walker.js` | 5,400 | The walking machine the zombie's body is built on. First copied from coldsnap's walker and edited by hand since; this file is the source. |
| `body.js` | 940 | A person's jointed body (sizes, weights, joint limits). |
| `lib.js` | 50 | Movement starting sets found by earlier searches (numbers only). |
| `game/` (35 files, 10,500 lines) | | The rules and everything simulated: the yard and the old map, Rook, the zombie, weapons, rounds through flesh and bone, wounds, senses, wind and scent, searching and prying, the command log and replays. No page code. Each file's first line says its job. |
| `cam.js` | 210 | Camera maths and touch gestures. No page code. |
| `tests.js` | 2,400 | The built-in tests. They run on the page and in Node. |
| `render.js` | 720 | The WebGL2 drawing engine. |
| `scene.js` | 2,050 | How things look: figures, guns, lamps, floors, blood and other effects. Draws only; never changes the game. |
| `app/` (22 files, 5,500 lines) | | The page: sound, the zombies' voices (`app/voices.js`) and their soundboard (`?sounds=1`, `app/soundboard.js`), controls (two sticks, attack, focus), the camera, the on-screen readouts, menus and inventory, drawing each frame. Each file's first line says its job. |
| `shell.html` | 130 | The page's HTML and CSS. The joined code goes where it says `/*__CODE__*/`. |

### Finding your way in `game/` and `app/`

Each part's first line names its job, and the file names follow it: for example `game/zombie-crawl.js`, `game/rounds-in-flesh.js`, `game/wounds.js`, `game/weapons-aim.js`, `app/sticks-reticle.js`, `app/focus.js`, `app/hud.js`. Within a part, big sections open with a comment whose first words are in capitals (`THE ARMY CRAWL`, `WOUNDS ADD UP`, `THE CARRIED RETICLE`), so searching the folder for a heading finds it. The mortared brick walls, the shed, the shove, the demolition charge, and what falling masonry does to a zombie are in `game/masonry.js` (the mortar joint itself is in `core.js`, MORTAR JOINTS). The loads left hanging in the yard, their ropes and what they do to the dead are in `game/rigs.js`. The jeep (from coldsnap: hull, windscreen, four wheels on driven hinges, the front ones steered), its fuel, trunk, the north gate and the first mission are in `game/jeep.js`; what it does to the dead it meets is worked out by `rigTouch` in `game/rigs.js`. Places to hide (the dumpster, bins, wardrobe, cabinet, the cupboards in the kiosk and garage, crates and cartons, with their hinged doors and lids and the look out through a crack) and the box he finds, equips and wears out are in `game/hide.js`. The hill, the log pile on it and Rook's footing on a slope are in `game/hills.js` (the ground's height itself is `hillAt` in `walker.js`). What places hold, recipes, reading, and traps are in `game/craft.js`; their screens and the USE card in `app/craft-ui.js`. Rounds through the zombie are `zRound`, blows are `zBlow`, and wound effects are `zMechMul` and `zAfter`.

## Tools (`tools/`)

Run these from the repository root.

- `run-tests.cjs`: the test suite in Node. `--quick` takes about 4 minutes. The full run takes over an hour.
- `same-play.cjs`: prints hashes and fixed yard runs. Run it before and after any change that must not change play, and compare.
- `hits.cjs <seed> <weapon> <part> [range] [shots]`: how many rounds put the zombie down.
- `downed.cjs <seed> <weapon> <part> [range] [secs]`: what a downed zombie does next (distance, grabs, bites).
- `mkref.cjs [seed]`: records a new reference run into `src/ref.js`.
- `wall-test.cjs <seed> [stand|shove|grenade|cost]` (`WALL=1..3` for the ruin's walls, `SIDE=-1` to push from the other face): the brick wall: does it stand when woken, what a shove or a grenade does to it and to the dead behind it, and what it costs a step. `wallshot.cjs <outdir> phone|desktop <seed>`: pictures of it in the page.
- `rig-test.cjs <seed> [secs]`: lets each rig in the yard go and prints what the load did (energy handed over, wounds, who died, time per step).
- `log-test.cjs <seed> [secs] [hold]`: the log pile on the hill: does it lie still while held, how fast the logs go when let go, and what they do to the dead at the foot.
- `rope-shot.cjs <seed> [range] [shots] [slot]`: he shoots a rig's rope where it is made fast; prints what each round cut.
- `charge-test.cjs <seed> [wall 0..4] [clear m]`: he sets the demolition charge at one of the shed's walls and it bursts; prints what came down, where the bricks lie and what became of the dead inside (`K=0..3` turns the shed, `BIG=n` another size of charge). `chargeshot.cjs <outdir> phone|desktop <seed>`: pictures of it in the page.
- `jeep-test.cjs <seed> [secs] [stickX stickZ]` (`PEACE=1` the dead out of play, `FUEL=litres`, `TARGET=1` steer at the nearest of the dead, `GATE=1` drive for the gate, `YAW=rad` a turned jeep): he gets in and drives; prints speed, fuel, place and what it did to the dead. `jeepshot.cjs <outdir> phone|desktop <seed>`: pictures of it in the page.
- `hide-test.cjs <seed> [kind] [secs]` (`PEACE=1`, `MOVE=±100` to walk under the box): the places set out; he gets into one and out again, and it prints who sees him. `hide-chase.cjs <seed> saw|lost [kind] [secs]`: one of the dead watches him get in, or loses him; prints what it does after. `CRACK=1` on hide-test holds the door open a crack once in. `hideshot.cjs <outdir> phone|desktop <seed>`: pictures of it in the page. `boxshot.cjs <outdir> phone|desktop <seed>`: picking up a carton, equipping it in the kit, and wearing it.
- `trap-test.cjs <seed> <wire|cordwire|spikes|jaw|none> [range] [dist]`: a zombie walks at him through a trap (`TIED=1`: a wire tied off at both ends).
- `zbench.cjs`: the zombie movement bench.
- `found/`: movement sets saved from earlier searches.
- `old/`: every earlier one-off bench, lab and check script, kept for the record. They load the game through `src/join.cjs` like the others, but many were written for one moment and may no longer run.

## Formatting

Prettier 3.3.3 with `.prettierrc.json`: `npx prettier@3.3.3 --write "src/**/*.{js,cjs,mjs}" "tools/**/*.cjs"`, or `npm run format`. Use `/* */` for comments that sit mid-line.
