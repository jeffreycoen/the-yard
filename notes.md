# Silent Thaw: guesses, reused parts and measurements

Play: https://jeffreycoen.github.io/the-yard/

Source: `/mnt/project-files/silent-thaw/src/` (build with `node build.mjs`, test with `node run-tests.cjs`). The coldsnap repository was not changed.

## How to play

- Two characters: Moth, the infiltrator, and Rook, the sniper. Each has 3 action points and 3 hit points. They act in any order. Tap a character, or the name buttons on the left, to switch.
- Pick an action at the bottom, then tap the ground to aim. A reticle and a ghost show what will happen. Tap the reticle again, or press Confirm, to do it. Tap somewhere else to move the aim, or drag the reticle. On desktop the aim follows the mouse.
- Drag the ground to pan. Pinch to zoom, twist to rotate. Double tap resets the view. On desktop: mouse drag, wheel zoom, and keys.
- When one character's points run out, play passes to the other. When both are spent, or you press End turn, the enemy moves.
- Goal: free Dr. Varga, bring her to a landing zone (green rings), then have every living character stand inside a landing zone.
- Peaceful mode is a switch on the start screen. It can be set before the first action of a mission.
- The menu holds the test suite, the replay proof, debug view, sound and a new mission.

## Guesses (every one can change)

- Action costs: drag 2, hide 1, free 1. (Dash, shove, dart, decoy 1; heavy shot, charge 2 were agreed.)
- Dash up to 6 m. Shove impulse 110 N·s.
- Ammunition: 8 darts, 3 decoys, 4 heavy rounds, 2 charges.
- Dart stuns a guard for 3 turns. Armor plates stop darts.
- Noise radius: 1.1 × square root of the impact impulse, capped at 40 m. Decoy landing ×8, dart ×0.6. Gunshot heard at 26 m.
- Sight: calm guards see a narrower, shorter cone than alert guards. Sight is checked every 10 physics steps.
- Damage thresholds (impulse in N·s): guard stun 2, guard kill 230, heavy kill 260, dead kill 140, Moth stun 30, Moth kill 70, Varga kill 70.
- Moth only takes damage from a moving body if it is a dart, round, container or the Hauler, so dashing into a wall is safe. Ground hits hurt only above 40.
- The dead hunt the nearest living thing within 14 m. A bite causes sickness, and a sick guard turns.
- Reinforcements arrive from the north gate on an alert, unless the radio mast is down.
- Hauler: 3000 kg with 4 armor plates. The hanging container is 900 kg.
- Upgrades: pick 1 of 3 after each objective. Stronger choices if no alert since the last pick.
- Map: one fenced compound 40 × 36 m on a 52 × 64 m ice sheet, 3 × 3 blocks with shuffled roles (prison, mast, cold store, yard, 2 barracks, 2 depots, office).
- Names: Silent Thaw, Moth, Dr. Varga, the Hauler, the dead.
- Look: dark blue night palette, flat shading with hard shadows, colored cones (yellow calm, orange suspicious or searching, red alert).
- Pile penetration limit of 0.08 m is provisional. It was set after measuring 0.0523 m.

## Reused from coldsnap (copied, not linked)

- Weld joints: per-axis point lock with a 6 mm deadband, angular lock, break force with a 30-step grace period.
- Island wake and the wake ripple when a weld breaks.
- Sleep thresholds and contact wake.
- Blast rules: falloff, upward lift, mass tempering, cover letting 40 percent through, weld shock.
- The dead's behavior: hunt the nearest living, prey before sound, lunge to bite, sickness then turning.
- State hashing approach.

## Measured (Node v22, this sandbox; full suite 15 of 15, 17.5 s)

- Stack of six boxes: drift 0.0096 m, penetration 0.0021 m over 900 steps.
- Bouncing pile: energy gain 0.000 percent.
- 40-body pile: deepest contact 0.0523 m.
- Blasts, welds, projectiles: 0 non-finite values.
- Bot over 12 seeds: 417 actions, 64,856 steps, 0 errors. Results: 0 extracted, 11 failed, 1 hit the 60-turn cap. The bot moves at random and does not play well.
- Longest action: 482 steps (limit 900).
- 100 generated maps: all exits, Varga and tapes reachable.
- 12 replays and 10 previews: all hashes match.
- Sight rays against a brute-force reference: worst difference 0.0010 m over 600 rays.
- Camera: project then unproject error 3.38e-14 m. Camera motion does not change the game hash.
- Replay proof: seed 810223286, 29 inputs, 7085 steps, hash 4293a54f. It matched in headless Chrome at phone width (390 px) and desktop width (1440 px). The replay took 769 and 871 ms there.
- In headless Chrome (software graphics): physics step 0.08 to 1.7 ms, preview 25 to 33 ms, 144 to 146 bodies, 6 to 7 draw calls. No console errors.

## Second version (after "graphics and gameplay need to improve significantly" and "there's no aiming system")

- Aiming: tap the ground to aim. A reticle, the trajectory, a ghost of the result, the noise ring, the blast area and labels (STUNNED, KILLED, SPOTS YOU) show before you commit. Tap the reticle again or press Confirm. Drag the reticle to adjust. Dashed ring shows the range. On desktop the aim follows the mouse.
- Graphics: figures with head, body, arms, legs and gear, with a walk cycle. Materials for snow, ice edge, walls, crates, fence, container, rocks. Lamps, soft shadows, falling snow, muzzle flashes, tracers, blasts with smoke and scorch marks.
- Gameplay: Moth has 3 hit points (rifle round 1, heavy round 2, crushing hits 3). Detection ring above each guard fills as it notices you. Minimap; tap it to jump. Camera follows Moth. Quiet time at the end of each action runs 6 times faster; tap during the enemy turn to speed it up. Retry the same map from the end screen.
- Guesses in this version: the hit point values, the detection ring, every color and figure shape, lamp positions.
- Measured: 15 of 15 tests pass in Node (22.9 s) and in headless Chrome (quick set). Replay proof: seed 1744817342, 28 inputs, 5010 steps, hash 72a804c8, matched at phone and desktop width. 350 instances in 7 draw calls, no console errors.
- Not measured: frame rate on a real phone. Headless Chrome uses software graphics.

## Stances (after "we're missing crouch and prone stances")

Every number here is a guess.

- Three stances: stand, crouch, prone. Buttons on the left; keys X, C, Z on desktop. The first change each turn is free. Each further change that turn costs 1 action point.
- Body height: 1.7 m standing, 1.1 m crouched, 0.44 m prone (and 1.2 m long). The physics body itself changes size, so crates, rocks and walls hide a low body, and shots pass over it.
- Seen from: 100 percent of a guard's sight range standing, 80 percent crouched, 55 percent prone. The cone on screen fills only to the range for the current stance.
- Suspicion builds at 100, 60 and 30 percent speed. Instant detection inside 4 m, 3 m and 2 m.
- Dash range: 6 m, 4 m, 2 m.
- Noise: an upright dash is heard 5 m away. Crouched and prone movement is silent. Dragging is heard 7 m away in any stance.
- Prone cannot shove, throw a decoy or charge, or drag. Prone can crawl, fire darts and fire heavy rounds. Shots leave from the body's real height.
- Guards now aim at the body's real center instead of firing level, so cover between a guard and a low body stops the round.
- Hiding in a crate returns Moth to standing.
- Measured: 16 of 16 tests pass in Node (25.7 s). The new stance test checks height, cost, dash range, noise, and that a crouched body at 11 m and a prone body at 9 m are not seen while the taller stance is. Replay proof: seed 1999905088, 44 inputs, 6098 steps, hash 8daf205c, matched in headless Chrome at phone and desktop width.

## Cardboard box (after "we need a cardboard box for our character to take cover in")

Every number here is a guess. The hollow crates on the map stay as they were.

- Moth carries one cardboard box. The Box action puts it on anywhere for 1 action point. Box off takes it off for 1 point. It can be used any number of times.
- Putting it on sets Moth to crouch. Stance cannot change inside it. Inside, Moth can only move or take it off.
- Movement in the box: up to 3 m per point, silent.
- A still box is ignored by guards unless one sees it from within 2.5 m, or a guard that is searching or alert sees it from within 6 m.
- A box that moves in a guard's sight raises suspicion faster than a moving crate (25 against 15 per look).
- When a guard's suspicion of the box fills, the guard lifts it: Moth is in the open and that guard is alert.
- The box is light (0.84 m cube). Any knock above 6 newton-seconds takes it off: a round, a blast, a guard or the Hauler running into it. The hit then lands on Moth as normal.
- The dead are not fooled. They hunt Moth in the box, and a bite goes through it.
- Look: tan cardboard with a tape strip, a hand slot, and Moth's visor showing in the slot.
- Measured: 17 of 17 tests pass in Node (27.2 s) and in headless Chrome (quick set). The new box test checks that a still box at 8 m is ignored where a crouched Moth is seen, that a moving box is noticed, that a still box at 2 m is noticed, and that taking it off restores Moth. Replay proof: seed 58203872, 70 inputs, 8747 steps, hash e03fe65f, matched at phone and desktop width.

## Jointed guards, the Walker, Rook and peaceful mode

Everything marked as a number here is a guess unless it says coldsnap.

### Motor hinges (new in the engine)

- A hinge joins two bodies at a point and lets them turn about one axis. It has a motor that pulls toward a target angle, end stops, and a break load. A hinge tears after 5 steps in a row over its load, after a 30-step grace period.
- Sines, cosines and angles in the simulation come from fixed routines built from add, subtract, multiply, divide and square root, so replays match on every device. Worst error against the library: 6.0e-12.

### Jointed guards

- Every guard, heavy guard and thawed body is a torso with a head, two arms and two legs. Each part is its own body on a hinge and can be hit.
- Dart in a leg: that leg hangs loose and the guard moves at half range. Dart in the rifle arm: the rifle is dropped and the guard cannot shoot.
- A hit of 60 newton-seconds or more on a limb tears it off. On the head it kills. A near blast tears limbs. A guard with a torn leg is out.
- A guard that is hit and still standing searches toward the shooter.
- Not done: hit points for guards stay as they were. Guard bodies are still exempt from most collision damage with the world.

### The Walker (replaces the Hauler)

- It is coldsnap's `src/engine/mech.js`, copied whole at build time (3,515 lines), with only the trigonometry calls swapped for the fixed routines. It plans its footsteps, balances, falls, and its joints tear, by coldsnap's own code. The coldsnap repository was not changed.
- It runs at coldsnap's own size and step (1/120 s), three steps per game step, and is scaled to the game by the rule in coldsnap's mech spec: lengths × 4/9, time × 2/3, mass × (4/9)³. In the game it is 3.2 m tall, 2.2 m wide, about 1,750 kg.
- Its stabilising rockets are on, as in coldsnap's own game modes. With them off it tripped several times as often.
- Changed from the request: it patrols one straight line, forward then backward, and does not turn corners. In my runs coldsnap's walker fell in about half of its corner turns, and a standing quarter turn took about 30 turns.
- Changed from the request: its cannon swings 50 degrees to each side of its front (coldsnap's waist limit). Outside that arc it neither sees nor fires.
- It fires one shell per turn at the spot marked the turn before. Shell blast 2.2 m; 2 hit points at the centre, 1 further out.
- It sees 18 m. It walks about 1.5 m a turn. It patrols only while a character is within 30 m; further away it stands frozen, which keeps far turns short.
- Between turns it freezes in mid stride.
- A fallen Walker stands up after 2 turns (coldsnap's respawn routine, at the spot where it lies). A torn leg joint ends it and marks the objective.
- Blasts wound its nearest joints by coldsnap's wound rule. Direct hits above 20 newton-seconds wound the nearest joint.
- Not done from coldsnap's walker: missiles, the leap, the kick, terrain relief (the yard is flat).
- The reference to "Hauler" remains only in internal names.

### Rook, the sniper

- Second playable character. Own 3 action points and 3 hit points. Moves, crouches, goes prone, shoves, hides, drags and frees like Moth. No darts, decoys, heavy rounds, charges or box.
- Rifle: 2 action points, 6 rounds, 1.2 kg at 90 m/s (108 newton-seconds). It kills on the head, tears a limb, and stuns on the torso.
- Quiet, not silent: the first shot is heard 5 m away, and each shot adds 3 m, up to 26 m (as loud as the heavy shot). The Rifle button shows the next shot's reach, and the aim preview draws the noise ring.
- Guess: the name Rook. Guess: the wear rule applies to the rifle only, not to Moth's dart gun. There is no fresh suppressor pickup.
- Guess: the mission is lost only when both characters are down. If one goes down the other carries on. A recruit in reserve replaces whoever went down.
- Guess: extraction needs every living character inside a landing zone.
- Guards go for the character nearest to where they last saw one.

### Peaceful mode

- Read "attached" as "attacked".
- Enemies patrol, notice, search and go on alert as usual. Guards never fire. The thawed never hunt or bite your characters. The Walker watches and never fires, and stepping on a character does no damage.
- Not covered: your own blasts, your own shots and falling objects still hurt your characters.
- It is stored as the first entry in the input log, so replays and saved games keep it.

### Measured (Node v22, this sandbox)

- 22 of 22 tests pass in 217 s (was 17 tests in 27 s). The bot and replay tests take 70 s each now. The quick set passes 22 of 22 in headless Chrome.
- Five new tests: hinges (pin error 0.0083 m, motor 0.590 of 0.6 rad, stop at 0.800 rad, chain tears at its weak joint), jointed guards (seed 12345), the Walker (seed 12345: 6.26 m in 5 turns, least uprightness 0.992, same hash on a second run, falls to a shove, stands up, a torn knee ends it), two characters (seed 12345: rifle heard at 5, 8, 11 m), peaceful mode (seed 12345: 8 turns in the open, alert reached, 0 shots, 3 and 3 hit points; without it 4 shots and both down).
- Walker alone, 160 turns of forward and backward patrol with rockets on: 3 to 4 falls. In the game, 90 turns: 0 falls.
- Bot over 12 seeds: 897 actions, 139,661 steps, 0 errors, longest action 482 steps. 12 replays and 46 previews match.
- Replay proof: seed 378057305, 33 inputs, 6847 steps, hash 3860efd6. The Walker walks 8 m in it and Rook fires 3 times. It matched in headless Chrome at 390 px and 1440 px. The replay took 3.1 and 5.3 s there.
- Page size: 521 KB (was 241 KB).
- Not measured: frame rate and turn length on a real phone.

## Push 1: guards that speak, moves from behind, called shots, teamwork, weight and sound

Every number below is a guess and can change.

### Guards speak, search and check in
- A guard says a line when its state changes: notices, searches, sees a character, loses them, gives up, wakes, finds a body, is hit in a limb, is held, breaks free. The line shows above the guard for about 3 seconds, with a blip.
- The alert, search and stand-down cycle is the one from before: alert, search after 2 turns unseen, suspicious after 4 more, then calm. It now has spoken lines and music.
- Radio check-in every 4 turns. The count is at the top. A guard that is stunned, down, held or carried off does not answer. For each one, the nearest calm or suspicious guard goes to search its place. A guard is reported once per time it is out.
- Changed: what guards and props bump into during the enemy's own move no longer alarms anyone. Before, patrol guards walked into crates and made each other suspicious on turn 1.

### From behind
- Behind means the rear 145 degrees of a guard. The wedge at its back is blue, and green when Moth stands in it. It shows for guards within 9 m of Moth.
- A shove from behind makes no sound, and the fall of that guard makes none.
- A guard hit in a limb from behind turns suspicious where it stands. From the front it searches toward the shooter.
- Grab: 1 point, guard within 1.6 m, from behind, not an armored guard. Holds 2 turns while Moth stays within 1.8 m.
- Hold up: 1 point, calm or suspicious guard within 5 m, from behind, clear line. Hands up for 3 turns while Moth stays within 6.5 m.
- Choke: 2 points, held guard within 1.6 m. Stunned 6 turns. Silent.
- Question: 1 point, held guard within 6 m, once per guard. Answers come in turn: a code that answers the next two check-ins; 3 darts and 2 rifle rounds; a stand-down word that sends every searching or suspicious guard back to calm.
- When a hold ends, or Moth leaves, the guard shouts and the alarm is up. A guard that sees a held comrade goes on alert.
- Fixed: a shove could pass between a guard's legs and miss. It now feels along five lines.

### Called shots
- With a dart, heavy shot or rifle aimed within 1 m of a jointed enemy, pick Head, Body, Arm or Leg. One more point. The round is solved to arrive at that part.
- Measured on seed 12345 at 6 m from the front: a level dart hits the chest plate and does nothing; head stuns; arm drops the rifle; leg hangs limp. A rifle round: head kills, arm or leg is torn off, body stuns.
- The thawed can be called on too.

### Teamwork
- Tag: Moth, free, once a turn, enemy within 30 m in sight. The mark stays until that enemy is out. Rook calls shots on tagged enemies for no extra point.
- Overwatch: Rook, 2 points. After the enemy moves, Rook fires one round at the body of the nearest tagged enemy he can hit within 40 m; with none, the nearest alerted one. Fences stop rounds, so a target behind a fence is passed over.
- Sync: Moth, 2 points, plus 2 of Rook's, one dart and one round. Moth's dart goes for the head of the tagged enemy aimed at. Rook's round goes for the body of the nearest other tagged enemy he can hit, or the same one.

### Weight and sound
- The picture holds for 0.09 s when an enemy is stunned or killed, and 0.12 s when a character is hit.
- The camera kicks back on heavy and rifle shots and toward hard impacts.
- A thud for the hardest contact of each step, at most one every 70 ms.
- Music: a low drone, with a heartbeat at caution, a bass line at search and a driving pulse at alert. It rises at once and falls one level every 3 seconds. Menu has Music on/off.
- Sound and music were checked for errors only. Nobody has listened to them.

### Not built in this push
- Guards do not take cover or call each other by name. Lines are one per state change, not conversations.
- Question has no choice of what to ask. The three answers come round in turn.
- Overwatch fires once after the whole enemy move, not at the moment an enemy steps into view.
- Sync shots leave at the same instant; they are not timed to land together.

### Measured (Node v22, this sandbox)
- 26 of 26 tests pass in Node (345 s) and the quick set in headless Chrome. Four new tests, all on seed 12345, with characters placed by hand next to a guard: speech and check-ins; moves from behind; called shots; teamwork.
- Replay proof: seed 1699582423, 47 inputs, 9847 steps, hash 750268a4. It holds 3 tags, 7 called shots and 2 overwatch orders. It matched in headless Chrome at 390 px and 1440 px. The replay took 5.3 and 7.0 s there.
- No console errors at either size. Page size 560 KB.

## Model pass (version 7, 2026-11-27)

Request: "i'd like to see better models for the characters. right now they look pretty unrefined". Read as every figure plus the Walker; that reading is not Jeff's words.

### What changed
- Drawing only. No physics body, rule, test or replay input changed. The proof hash is the same as version 6.
- The renderer gained three shapes (rounded box, tapering round limb with domed ends, the old ball) and four surfaces (cloth weave, camouflage blotches, skin, matte gear).
- Moth: hooded suit, goggles that glow, headset, chest rig with pouches, slim pack with a light strip, wrist screens, knee and elbow pads, thigh holster.
- Rook: camouflage, brimmed hat, scarf, eyepiece, cape, long rifle with scope and suppressor (slung upright on the back, shouldered when aiming, laid ahead when prone).
- Guards: camouflage parka with fur collar, fur hat with ear flaps and badge, radio with aerial, pack, belt pouches, rifle with wooden stock. A drawn-only walking stride.
- Armored guards: helmet with glowing visor slit, mask with filters, shoulder, chest, thigh and shin plates, power unit on the back.
- The thawed: bare forearm, torn trouser leg, bare ribs patch, frost on head, shoulders and back, glowing eyes, open mouth.
- Varga: orange parka, fur hood down, hair in a bun, glasses, badge.
- The Walker: rounded hull and armour, round legs, round cannon with a collar and muzzle. Same parts in the same places.

### Guesses
- Every colour, outfit and piece of kit above.
- Faces are kept simple because the camera looks down from above.

### Not done or partial
- No phone frame rate was measured. Drawn pieces rose from 471 to 1235 with the whole map in view (seed 12345).
- Rook crouched and Rook prone were not looked at up close. Moth crouched, Moth prone, Rook aiming were.
- Collapsed, stunned and torn-limb guards were not looked at up close after the change.
- The guard's back view close-up is blocked by a container in the screenshot.
- Limbs turn only front to back, so a slung rifle cannot sit across the back and Varga's bound hands are not behind the back.
- Hauler truck, crates, drums and scenery are unchanged.

### Measured
- Quick tests 26 of 26 in headless Chrome at 390 px. Seeds: 12345 for the staged tests. Full Node suite not rerun: no file it loads changed.
- Replay proof: seed 1699582423, 47 inputs, 9847 steps, hash 750268a4, matched at 390 px and 1440 px. No console errors. Page size 575 KB.

## Cover readout (version 8, 2026-11-27)

Request: "we need a good way to know if a spot where the figures stands provides cover".

### What it does
- `coverAt(g, x, z, stance, skipBody)` in game.js asks, for every guard, armored guard and the Walker in reach, what it would make of a figure at that spot: hidden by something solid, seen if it turned that way, or seen now. It uses the same two sight points, reach, stance factor and cone as the guards' own sight test. It reads the world and changes nothing.
- Where the character stands: the name label adds CLEAR, IN COVER, IN THE OPEN or SEEN. Each stance button carries a dot for that stance at this spot (green ring: nothing in reach; green: in cover; amber: seen if one turns; red: seen now).
- While aiming Move: the same word and the three stances sit in the aim tag for the spot the move ends on, with a coloured ring there.
- Red line: from a watcher that sees the spot now. Amber dashed line: from one that would see it if it turned. Green shield: the point where a watcher's line of sight is stopped, with a thin green line to the spot.
- "Shots stopped" shows when every watcher that can see the spot has its straight line of fire blocked (a fence does this).

### Guesses
- The four words, the colours, the shield at the blocking point instead of on the side of the cover piece.
- "In the open" as the name for "seen if a guard turns".

### Not done or partial
- The path of a move is not judged, only its end.
- Watchers are judged where they stand now. Their patrol moves next turn are not.
- Shots are judged as straight lines along the three lines a guard tries, not by the full forward shot the guards use. The Walker's shots are not judged.
- The thawed are left out: they hunt by sound.
- Other verbs (Drag, Hide, Box) show no target readout.
- No switch to turn the readout off.

### Measured
- New test on seed 12345: 24,960 guard-and-spot pairs over the whole map in three stances; "seen now" matched the guards' own sight test every time. Hidden 1327, seen if it turns 1229, seen now 624. Prone seen from 125 spots against 297 standing.
- Quick tests 27 of 27 in headless Chrome at 390 px. Full Node suite not rerun. Replay proof matched at 390 and 1440 px: seed 1699582423, hash 750268a4. No console errors. Page size 584 KB.

## Chained actions (version 9, 2026-11-27)

Request: "we should be able to chain together multiple actions like long moves".

### What it does
- With a target set, the bar shows ✕, ＋ THEN and CONFIRM. THEN adds the aimed action as a step and the next aim starts from where that step ends.
- Any aimed action can be a step: Move, Drag, Dart, Heavy, Rifle, Shove, Decoy, Charge, Tag, Sync, with a called body part.
- Each step is run on a full copy of the game (`forkGame` in game.js), so the next preview, the points left, ammunition and cover are those of the real result.
- Each planned step shows its path, a ring where it ends in the cover colour, and a numbered label with the cover word there. A step that would kill the character reads DOWN.
- The big button reads GO · n STEPS · k AP. GO runs the steps in order. ✕ takes back the current aim, then one step at a time. Keys: Shift+Enter adds, Enter goes, Backspace takes back, Escape clears.
- The run stops by itself, with a radio line, when an enemy newly notices, a character is hit, or a step is refused.

### Guesses
- The THEN / GO wording and button layout.
- The stop rules.

### Not done or partial
- A far tap does not split itself into several dashes. Each dash is placed by hand.
- No path finding around obstacles: each dash is a straight line as before.
- A chain covers one character and one turn. It ends when that character's points run out.
- Stance changes, switching character and the close moves (Grab, Hold up, Choke, Question, Hide, Box, Free, Overwatch) cannot be steps. Using one drops the plan.
- Total noise is not summed. Each step's noise shows while that step is aimed.
- Cover at a waypoint is judged against the watchers as they stand after the earlier steps, in the same turn.

### Measured
- New test on seed 12345: three steps planned on a copy leave the real game untouched; the real run of the same steps ends on the same hash (18d94d4a) with the same points and the same character up next.
- Driven in headless Chrome at 390 px and 1440 px on seed 12345: three moves planned, one taken back, re-added, GO; the log holds the three moves and Moth's points read 0.
- Quick tests 28 of 28. Full Node suite not rerun. Replay proof matched at both sizes: seed 1699582423, hash 750268a4. No console errors. Page size 592 KB.

## Aiming fix (version 10, 2026-11-27)

Report: "the tap to aim could use some work as it fires when i try to fine tune where I want to shoot".

- Cause, read in the code: a tap within 34 pixels of the target marker, or a still touch within 36 pixels of it, counted as confirm.
- Now no touch on the map fires. Only CONFIRM or GO does (and Enter on a keyboard).
- A tap anywhere, also on the marker, moves the target to the finger.
- Dragging the marker moves it at half the finger's speed, starting from where it was. The grab area is 44 pixels.
- Dragging from the character aims at the finger as before.
- Guess: the half speed and the 44 pixel grab area.
- Not done: nudge buttons, a zoomed aim view, snapping to enemies.
- Checked with real touch events in headless Chrome at 390 px, seed 12345: five taps on and near the marker, one 60 by 80 pixel drag (marker moved 30 by 38), one small wobble: no shot, darts stayed at 8. CONFIRM then fired one dart. Quick tests 28 of 28, proof hash 750268a4, no errors.

## Supply run (version 11)

Asked for: more dead, fewer human opponents; the mission cast as survivors going out for supplies and information; echoes of a survival game where you search, carry and listen for the dead. The Walker stays. Frozen dead are not built yet.

Built:
- The dead are the main threat. 16 at the start: 4 lying in the cold store, 12 walking the yard in 4 groups of 3. Each group roams around its own spot.
- The living are 4 holdouts: 2 at posts (one armored), 1 on patrol, 1 at the gate. The Walker is unchanged.
- The dead pick prey by smell (4 m, through walls) or sight (10 m, less if crouched or prone, blocked by cover). They keep chasing prey they already have within 14 m. They still follow sound. They hunt the holdouts too.
- 14 caches (two in each room, four outside). Search: stand within 1.8 m, 1 point, noise heard 4 m away. A cache gives food, medicine, fuel, papers (information) or ammunition.
- Each character has a pack of 6. The first 3 are free. Each one more takes a tenth off the dash and makes steps louder.
- Medicine (1 point) cleans a bite or mends one hit point and uses one medicine up.
- Leave: when every living character stands in a green zone, a Leave button appears and asks first. The mission ends with what is carried. Camp asked for 6 supplies.
- Goals line, briefing, radio lines, end screen and score rewritten for the supply run. Map shows unsearched caches as yellow squares.
- The cover readout counts the hunting dead as watchers.

Not built, partial or changed (worst first):
- Doors that close: not built.
- Frozen dead: not built. The lying-still state the cold-store dead start in is the room left for it.
- The holdouts still talk and act like the old guards: barks, radio check-ins, Varga as their prisoner, the tapes. Only the briefing and radio words changed.
- Changed: the dead used to go for any living thing within 14 m. Now they need smell or sight first.
- Changed: leaving used to happen by itself in a green zone. Now it is a button with a confirm.
- Changed: kills no longer cost score. Varga, the mast and the Walker are side goals, not needed to leave.
- Pack weight is per character; the medicine count is shared by both.
- Phone frame rate not measured. More figures are drawn than in version 10.

Guesses: 16 dead, 4 holdouts, 14 caches, pack 6 with 3 free, a tenth per extra item, search noise 4 m, smell 4 m, sight 10 m, camp asking for 6, all score and rank numbers, what each cache holds, the name Halden.

Reading: "the dead in loose groups, humans as hostile holdouts, search costs points and noise, limited carrying, bite clock" is the reading of the request, not its words. Nothing is taken from the shows or games named; names and setting are this game's own.

Cost: enemy turn on seed 12345 about 100 ms in the test runner, about the same as version 10. Rigid bodies 230 to 266.

Proof replay is a new run: seed 2086306259, 23 inputs, 3398 steps, hash dd405cb3.

## Aim readout off the map (version 12)

Report: the aim popup often covers the target or destination.

Built: the readout (action, cost, points left, noise, cover word, the three stance words) no longer floats by the target. It sits in a fixed strip above the action bar, phone and desktop. On the map only the target ring and ghost remain. Step markers of a plan are now a small number on the step's ring, colored by cover (green, yellow, red), instead of a wide label above it.

Changed: move steps of a plan no longer show their cover word on the map, only the color. Steps that are not moves still show their action word.
Not changed: the predicted labels over enemies (SPOTS YOU, STUNNED) and the green shields stay on the map.
Not checked: a real finger on a real phone. The strip takes about 42 px of map above the action bar while aiming.

Checks: 9 targets near every edge and the middle at 390 px and at 1440 px on seed 12345; the strip never covered or came within 40 px of the target. Quick tests 30 of 30 at phone size; the desktop size printed no count. Proof replay matches at both sizes (seed 2086306259, hash dd405cb3). Rules unchanged.

## Rook alone, kits, weapons, hits by part (version 13)

Asked for: an inventory with fitting items and weapons for every character; everyone can be looted; weapons with their own ammunition that is never unlimited; one controlled character ("maybe rook"); weapons for the zombie apocalypse; real physics and reactions for the different places a figure can be hit; keep the box; hand weapons wear out; no fall the same way every time, a headshot from the front different from one from the side.

What was found in the old build: rounds were already real objects, so the push on the struck part did come from the shot's direction. Two things were not physics. A stunned figure was given a fixed spin away from the shooter. And every joint was a one-way hinge, so a body could only fold forward or back: a figure shot dead from the side stayed standing.

Built:
- Rook goes alone. Moth is the voice at camp. Tag and Sync are gone. Overwatch stays, for Rook's ready gun.
- Rag-doll joints. When a body goes slack (dead, knocked out, knocked down, crawling) every joint becomes a ball joint. The fixed spin is gone. Bodies fall from the push of the hit and their own weight.
- Weapons: knife, pipe, hatchet, crossbow, .22 rifle with the wearing suppressor, revolver, pump shotgun (7 pellets, each its own object), hunting rifle. Thrown: bottle, brick, petrol bomb, flare, pipe bomb.
- A swing is a real object too. It starts beside Rook (to the side for the pipe, above for the hatchet, straight for the knife) and travels to the struck part.
- Ammunition by kind: bolts, .22, .38, shells, rifle rounds. Counted. Hand weapons have a number of swings and then break.
- Two weapons ready, the rest in the six-slot pack with the supplies. Kit panel on Rook's button: swap from the pack (1 point), drop (free).
- Every holdout has its own gun, a counted number of rounds, a hand weapon and one supply. It fires only what it has, then comes at Rook with the hand weapon.
- Every one of the dead has a kit from its life: nobody, medic, guard, worker, hunter, cook, driver.
- Loot (1 point) next to anyone down, knocked out, held or given up. Bolts stuck in a body come back.
- Hits by part. The dead: head, hard, down for good; head, weak, staggers and loses its move; chest, shoved by the real push, knocked down for two enemy turns when the push is big (shotgun, pipe, hunting rifle), never killed; leg broken or torn, it falls and crawls; arm broken or torn, weaker lunge. The living: chest wound bleeds and kills in 3 turns; gun arm broken, drops the gun and gives up for good; leg, falls and is out; knife from behind, silent kill.
- Preview words over the target: DROPS, CRAWLS, KNOCKED DOWN, STAGGERS, ARM BROKEN, GIVES UP, BLEEDS, FALLS, KILLED.
- Darts, heavy rounds, charges and decoys are out of play. The box stays. The Walker stays.

Not built, partial or changed (worst first):
- One thing in a fall is not from the hit: a body going slack gets one small forward lean at the chest (0.35 m/s). Without it a body made of rigid boxes balances on its slack legs when nothing pushed it. Everything after the lean is simulated.
- Damage is not the push alone. Each weapon has an "edge" number that multiplies its push to decide the wound, so a light .22 round can kill through the head without throwing the body. The push itself is the real mass and speed.
- A bolt does not pin a body to a wall.
- The pipe does not pry caches open. There is no crowbar; the pipe stands in for both.
- Fire is a rule, not physics: a petrol bomb marks a 2.2 m patch for 3 turns; whoever is in it at the start or end of an enemy turn dies (Rook loses 1 hit point).
- Holdouts do not pick up weapons, do not loot, and do not fight the dead.
- A holdout that gives up never recovers. Holdouts do not surrender for any other reason than a broken gun arm.
- Dropped weapons are gone. Thrown bricks and bottles are gone after use. No reloading step: a gun fires as long as its rounds last.
- Thrown things and ammunition weigh nothing.
- The old two-character rules and the old kit still exist in the code as a test fixture. 9 older tests run on that fixture.
- Holdouts still speak the old guard lines.
- Phone frame rate not measured. Sounds for the new weapons reuse the old shot and thud sounds and were not listened to.
- Changed: a playable character hit by a heavy round no longer loses the next turn.
- Changed: arm joints tear at twice the old load, and slack joints at four times, so a body is not pulled apart by its own fall.

Guesses: every number in the weapon table (mass, speed, edge, noise, points, swings); the starting kit (.22 with 8 rounds, knife, 2 bottles, 1 flare); what holdouts carry (shotgun 3, hunting rifle 4, revolver 5, revolver 4); what the dead carry and how often; wound limits (head 60, break 30, tear 110, knock-down 55, wound 18, chest kill 150); knock-down lasting two enemy turns; crawl speeds; bleed 3 turns; swap costing 1 point; the knife going for the head when no part is called; Moth as the camp voice; the lean of 0.35 m/s.

Checks (version 13): full suite 32 of 33, then the failing test ("Every turn ends within the step limit": a spent overwatch round rolled on for 900 steps) fixed by removing spent rounds after 2.5 s and re-run on its 12 bot seeds (1000 + i x 7919), 0 actions at the limit. Quick tests in the page at phone size 33 of 33; at desktop size the count did not print. Staged tests on seed 12345. Proof replay: a new run, seed 715922312, 71 inputs, 12230 steps, hash 2b766d37, matching at 390 and 1440 px. Headshot test, seed 12345, dead figure 6 m away: .22 front on its back, side on its side, behind on its face; revolver front on its back, side on its face 0.86 m to the side, behind on its face; crossbow front on its back, side on its face, behind on its side. A hunting rifle takes the head off, and the headless body then falls much the same from front and behind, so it is not in that test. Screens 60-66.

## Limb targeting, chance to hit, skills, a dead near the start (version 14)

Asked for: "we need the ability to target limbs similar to fallout. maybe targeting is an additional action point?"; "there also needs to be a probability to hit (with and without targeting) and this needs to be based on both physics and skills"; "let's have a zombie spawn near character at the start. it should be close enough to character to reach in 2 moves".

**What was already there.** Since push 1 a row Level / Head / Body / Arm / Leg appeared when a weapon was aimed within 1 m of a figure, for 1 more point, with both ready weapons. It did not tell left from right and did not say what each part would do before it was picked.

**New: the picker.** Titled AIM AT, laid out like a body: right arm, head, left arm above; right leg, torso, left leg below; "No call" beside them. Left and right are the target's own sides; its right arm is the gun arm. Under every part: the chance to hit and the outcome word (DROPS, CRAWLS, ARM OFF, ...), taken from one preview per part. A called part costs 1 more point. A limb that is gone sends the shot to the other one. A yellow ring on the figure marks the called part. A swing called on an arm or leg comes in from that limb's side.

**New: chance to hit.** Every shot and every swing leaves its line by an error drawn from the game's seeded roll (`s.roll`, four rolls summed, no sine or logarithm). Width = weapon number x (1.9 - 1.4 x skill/100) x stance (crouched 0.8, prone 0.6) x 1.35 after moving this turn x 1.25 when hurt. Weapon numbers: .22 rifle 0.011, hunting rifle 0.007, revolver 0.018, shotgun 0.02, crossbow 0.014 (radians); knife 0.05, pipe 0.09, hatchet 0.08 (metres). The round is still a real object; where it flies decides the hit. The percentage is the share of 32 fixed sample lines, spread the same way, whose first strike is the target (no call: any part of the figure; called: that part or the plate on it), so range, the size of the part, the way the target stands, walls, cover and other bodies all count. The preview shows the shot flying true, with the chance beside it. All numbers are the builder's guesses.

**New: skills.** Rook: rifle 75, pistol 45, shotgun 55, crossbow 60, hand weapons 60 (shown in his kit). Holdouts: 35 to 60 with their gun. Anyone without a listed skill: 40. Skills do not grow. Holdouts' shots stray by the same rule.

**New: a dead near the start.** One walking dead 8.5 m from Rook's start (two moves of 6 m), ahead of him where the ground allows, outside its 4 m smell. 17 dead in all. Moth says so on the radio.

**Not done / changed.** Previews no longer show a certain result for shots: they show the true-flying shot and a chance. Thrown things have no chance number and fly true. Target movement does not enter (targets stand still on the player's turn). A worn suppressor does not change aim. The outcome words in the picker take a moment to fill in; the cost on a phone is not measured. Fixtures and the old two-character game fire with no stray (`{ sure: 1 }`, `s.sure`, `s.old`); the "preview hash equals result" test runs with the stray off.

## The nearest dead walks on coldsnap's machine legs (version 15, published 2026-11-27 about 23:45 UTC)

An earlier torque-balance walk was rejected and is not published (backup game.v15torque.js; never ship it).

The dead nearest Rook (8.5 m ahead on seed 12345, skull mark) is coldsnap's walking machine built by coldsnap's own code in a second machine world, at 1/4 size and a person's build: 75 kg, feet 0.25 m by 0.52 m, hips 0.22 m apart, joints at half the machine's strength (a guess). The six steadying rockets are on (up to 113 N each against 735 N weight) and drawn as flames whenever they fire. Off: hull damper, foot latch, height rail, sway shaper, touchdown ease, runaway brake, and the rocket roll-over after a fall (no gas store; it flung the body 6 m).

Rules, not physics: it always goes for Rook; it halts and turns on the spot when its heading is off by more than 0.35 rad, else walks; after a fall it is set back on its feet after two turns, facing Rook. Head hit kills (all joints slack). Three .22 hits on a leg tear the hip. Chest hits tear the waist.

Measured, seed 12345: 8.5 m to 3.4 m in 10 turns with no fall; falls on its side in turn 11, the fall tears the left arm joint, and after that every set-up falls within a turn (five tries). A falling turn runs about 800 steps.

Still the machine's: torso (1 m wide), arms, head; the solver's joint clean-up twice a step. No bite, no loot, peaceful mode stops it. No test for the walk yet. Proof seed 2037104800 hash bd1fb6b0. Screens 79 (rockets forced on for the picture), 80, 81.

## One zombie in a small yard, movement found by search (version 16, first piece)

Scope: one zombie, bare ground, a 20 m by 20 m walled yard. The other dead, the holdouts, the Walker, caches and exits are set aside for now (`newGame(seed, {yard:1})`; the big map still builds without it and is what the tests run on).

Body (body.js): 25 parts, 24 hinges, 75.1 kg. Pelvis 11.0, chest 26.3, head 6.1, upper arm 1.8, forearm 1.2, hand 0.45, thigh 6.5, shank 3.4, foot 1.0 kg (foot 10 x 26 cm). Simulated in its own solver world at 4 times size and half speed so the solver stays steady; all numbers here are real scale. Joint strength limits in newton metres (design choices, not checked against a published table): neck 30, waist 250, shoulder 70 and 90, elbow 70, wrist 18, hip 200 / 130 / 60, knee 220, ankle 150 and 40. Muscle torque falls with joint speed, top joint speed 8 rad/s. Parts collide with each other.

Walking: where to put the next foot is worked out each step from where the body is falling (catch step). Step time 0.7 s, width 0.2 m, arm pose and lift height are set by hand. A search over those numbers (seed 7701) scored 8% better on the bench and fell in the game, so the hand-set numbers stayed. Rockets fire only when the catch point runs past the reach of a step; they are drawn. Measured: 8.45 m to 0.74 m in 2 turns (seeds 12345, 777, 4242), rockets mean under 5 N, peak 150 N when it stops beside Rook.

On the ground: nothing is written about how to crawl. `found()` gives every joint kind a resting angle, a swing and a timing, the right side an offset, and one number for turning. `search()` rolls the real body forward from its real state under many sets of numbers and keeps the set that closes most ground on its prey. Bench searches (search2.cjs) score three prey positions, ahead and 60 degrees to each side, over 6 s, counting only steady ground. Results, metres in 6 s (ahead, left, right): whole body face down 2.23 1.83 1.58 (seed 5501); torn right knee 1.36 1.47 1.84 (5503); no legs 2.54 1.74 2.22 (5504); face up 1.11 1.19 1.25 (5603). A roll from back to front was found the same way in 3 s (roll.cjs, seed 5601); not yet found for a body with no legs (seeds 5602, 5605). These sets are in lib.js.

In the game (`learn()` in body.js, `zLearn` and `zTick` in game.js): after a fall, each new injury, a roll onto the other face, a turn that closed under 0.6 m, or 0.1 m of lost ground, the engine tries every set in lib.js forwards and backwards from where the body lies for 2 s (3 s on its back), then 5 variations of the best, and a wider 20 if nothing closes 0.25 m. Lying face down is valued at 1.26 m over face up (the measured pace difference over one turn), which is why it rolls over. Seeded from the mission seed, the turn and the count of searches; two runs of the same game matched exactly.

Measured in the game: shot down at about 8 m by two shotgun hits to a leg (hip at half strength), it closes 0.7 to 1.0 m a turn. Bench turn-by-turn from 8 m, unhurt body laid down: face down 8.0 to 1.35 m in 5 turns; no legs 8.0 to 2.5 m in 2 turns; prey behind it 8.0 to 0.72 m in 3 turns; prey to the side is the weak case, 0.3 to 0.9 m a turn.

Known gaps: no getting up from the ground; no choosing to drop and crawl when that is faster; it does nothing on reaching Rook; a crawling body passes into Rook's body; the search does not see obstacles (there are none yet); each search holds the page for some seconds.

Things in the solver that may be doing work the body should do: joints are cleaned up twice a step; ground contact gives about 2 mm; muscles are stiff speed servos with no slack; the standing ankle runs at 0.3 strength; foot grip 0.95 on ground taken as 0.9; parts are boxes; 36% of foot contacts sit at the grip limit while walking.

Version 16 follow-up (published 07:50 UTC 2026-11-28): full suite on the first publish was 34 of 35 in 83 minutes. The failure was the bot's game on seed 48514: overwatch aimed at a figure with no limb record; `partBody` now aims at its body. Seed 48514 plays to the end after the fix. Overwatch now fires at the new zombie (it never did); one .22 round to the head puts it down under the present head rule. lib.js gained a set found with prey ahead, 90 degrees each side and behind (seed 5701). Replay proof seed 1848458357, hash df25f53f. The full suite was not rerun on this build.

## Getting up, and walk or crawl by measured pace (version 16, second piece, published 2026-11-28 ~11:50 UTC)

Getting up: a movement is 5 poses (a target for each of 12 joint kinds, both sides alike) with a time for each; `keys()` in body.js plays it. The numbers were found by search (rise.cjs seed 6102 first found one; rise3.cjs seed 6304 found the kept set, scored from four lying poses: as it fell, and after 1 s, 2.5 s and 5.4 s of its own crawl). Kept set: face down to standing in 3.5 s, pelvis 0.98 m, chest upright, rockets mean about 20 N once up. From 8 lying poses it was never scored on it stood from 6 (riselive.cjs). It is in lib.js as `rise`.

In the game (`riseG` in body.js, zTick in game.js): on the ground, face down, both legs attached, at the start of an order, up to 6 tries (the kept set, then small variations) are rolled forward in a copy of the world: the get-up, a 0.5 s pause on its feet, then 5 s of walking at its prey. The first try still on its feet at the end is kept with the walking pace it showed. It is used only if get-up time plus the rest of the way at that pace is less than the rest of the way at its crawl pace (the lesser of what its crawl search promised and what its last whole order on the ground made). A try that fell is never used.

On its feet with hurt legs (`walksG`): 5 s of its walk is rolled forward once per injury state; if it falls, or walks slower than 0.37 m/s (the steady face-down crawl found on the bench), it goes down and crawls.

Walk changes: the first step is taken with the foot on the side it has to turn to; the wanted heading never runs more than 0.4 rad ahead of where the hips point. Turning to prey straight behind from a standstill still falls.

Measured in the game (harness lays it down unhurt): face up at 9.43 m, 0.67 m after 4 turns; face down at 7.47 m, 0.67 m after 5 turns; face down at 8.47 m (seed 777), 0.80 m after 3 turns. Replay proof seed 1419300772, hash 9b507100. Full suite not rerun.

Gaps: no get-up from its back without rolling first; none with a leg missing; no picture of the get-up was captured (the test browser could not catch it mid-motion); the page does not redraw while a trial runs.

## Rounds as real material, and health by part (version 16, third piece, published 2026-11-28 about 12:45 UTC)

A gun round no longer shoves the zombie by rule. The round's line is followed through every body part it meets, nearest first, one millimetre at a time. Flesh, bone and brain each slow it by their density and strength (game.js, block "ROUNDS AS REAL MATERIAL": `RND`, `MAT`, `zMat`, `zRound`). It stops inside, glances off the skull at a shallow angle, or comes out the far side slower and flies on. The body is pushed by exactly the momentum the round lost, at the point it went in.

What the round did sets the health of that part (`zHealth`, 0 to 100 for head, body, each arm, each leg): muscle cut by the share of the cross-section the wound took, a bone broken if the round spent more energy in it than the bone can take, the spine cut, the brain destroyed. A broken thigh or shin stops that leg bearing weight; a cut spine stops both legs; a destroyed brain ends it. The top status shows the six numbers once it is hurt. Moth reads out each round.

Measured in the game (sure-aim harness, centre shots): .22 at the thigh, 6 cm of flesh, bone broken, stopped 8 cm in. .22 at the head, through the skull, brain destroyed, stopped 19 cm in. .22 through one thigh missing the bone, out at 120 m/s, stopped in the other thigh. Hunting rifle at the thigh, bone broken, out at 246 m/s and flies on. .38 at the upper arm, bone broken, out at 82 m/s. Shotgun, 3 of 7 pellets hit, one cut the spine. Bolt at the chest, a rib, spine cut, stopped 16 cm in.

Turns to reach after one broken thigh at 8.4 m: seed 12345 distance by turn 5.55, 5.36, 4.20, 3.91, 3.02, 2.95; seed 90211 6.14, 5.84, 4.08, 3.56, 3.37, 2.18. That is 0.1 to 1.8 m a turn, about 0.6 on average. Replay proof on this code: seed 1667684397, hash 24cd73ab.

Guesses, all mine: every number in `RND` (round weights, speeds, widths, drag), `MAT` (flesh 1040 kg/m3 and 1 MPa, bone 1900 and 150 MPa, brain 0.3 MPa), `ZBONE` bone widths, `ZBREAK` energy to break each bone (thigh 80 J, shin 60, upper arm 50, forearm 30, hand 15, foot 25, spine 40), wound width per round, the skull as a 6 mm shell, ribs every 3.5 cm, the 0 to 100 health scale and how muscle and bone combine into it, the zombie having no blood loss.

Not built: health by part, blood loss and treatment for Rook (nothing in the yard can wound Rook yet). Blades and thrown things still use the old shove and nearest-joint path. A broken bone leaves the part in one piece with its joints limp. Only the last round's line shows when several pellets hit. The full test suite has not been rerun since the first piece. Top-of-screen buttons moved down 20 px so the health line clears them.

## Yard items, first batch: toolbox, crowbar, latched locker (version 16, fourth piece, published 2026-11-28 about 13:45 UTC)

Two things stand in the yard. A toolbox near the start holds a crowbar good for 20 pulls. A steel locker on a side wall holds 2 medicine. The locker is fixed to the slab; its door is a separate 6 kg body on a real hinge, held by a latch that is a joint with a breaking force of 4500 N (game.js, block "YARD ITEMS": `TOOL`, `PRY`, `yardItems`, `pryForce`, `pryChance`, `pryStep`).

Pry is a new action, 2 points, offered at the locker with a crowbar in the kit. The bar is a lever. The hand force is what Rook's feet can hold on this ground (friction 0.8 times his weight) times a share set by Brawn (half at 0, all at 100), times a seeded draw between 0.8 and 1.0. The tip seats 2.5 cm past the frame at Mechanics 100 and 7.5 cm at 0; the tip force is hand force times 0.6 m over that. The tip force is put on the door edge for half a second, the same hand force pushes back on Rook, and the solver decides whether the latch lets go. The bar stops pushing once the door edge has moved 2 cm. A freed door swings open on its hinge. The label and the button show the chance (share of 32 evenly spaced draws that reach the latch strength) and the force against the latch strength before the press. Every pull wears the bar by one and makes noise (12 m if it opens, 6 m if not).

Measured, Brawn 55 and Mechanics 40: chance 47%, 4474 N against 4500. Seeds 777 and 4242 opened on the first pull (4595 N, 4797 N). Seed 12345 failed four pulls in a row (4309, 4056, 4521, 4326 N): the 4521 N pull held although it is over 4500, because the latch carries slightly less than the tip force. Brawn 20 and Mechanics 20: 0%.

Seven work skills are on Rook's record: Mechanics 40, Brawn 55, Athletics 55, Stealth 65, Scavenging 50, Medicine 35, Throwing 50. Only Brawn and Mechanics do anything yet.

Guesses, all mine: every number above; the skill numbers; where the two items stand. Not built: the other caches, door, window, shelves, drums, car, fence gap, generator, ladder, the other tools, the other five skills' effects, the bar as its own body (the lever is worked out, its forces are put on the door and on Rook). Replay proof and full suite not rerun on this code. Three zombie turns on seed 12345 ran as before (reaches Rook in 2 turns).

## Yard items, second batch: shelves, pinned crate, Lift, counted chance (version 16, fifth piece, published 2026-11-28 about 14:15 UTC)

A 60 kg steel shelf unit stands on one side; the existing Shove tips it over in the solver. A 120 kg unit lies across a crate with 2 food and pins it: Search is refused while a loose body rests on the crate (`covering`). Lift is a new action, 2 points (`LIFT`, `liftStart`, `liftPush`, `liftStep`). Both hands go under the edge nearest Rook. Force is 400 N plus 5 per point of Brawn, times a seeded draw between 0.8 and 1.0. It points up at first and leans away as the edge rises 0.9 m; the same force goes back into Rook. The solver decides whether the unit goes over or comes back down.

Chance is now counted, not worked out, for both Pry and Lift: the same action is run on a copy of the yard for evenly spaced draws (16 for pry, 8 for lift) and the share that succeeds is shown (`trialWorld`, `pryChance`, `liftChance`). Pry at Brawn 55 and Mechanics 40 now reads 44% (was 47% by formula).

Measured: Lift at Brawn 55 reads 100% (608 N under 120 kg); it went over on seeds 12345, 777 and 4242. At Brawn 42 it still reads 100%, because the unit pivots on the crate's far edge and needs about 470 N, not half its weight. The standing shelf went over on one shove (seed 12345). Three zombie turns on seed 12345 unchanged.

Guesses, all mine: both weights, the lift force numbers, the 0.9 m rise, noise 10 m, where the items stand. Not built: the rest of the yard list. Lift is always 100% for Rook as he is, so it is no gamble yet. Replay proof and full suite not rerun.

## Crawl on a broken thigh, first aid cabinet with glass (version 16, sixth piece, published 2026-11-28 about 15:10 UTC)

Crawl with one thigh broken. search3.cjs is search2.cjs with a `cut` option that leaves the named joints limp. Two sets were found with the right thigh's joints limp, scored on prey ahead and 60 degrees to either side over 6 s: face down seed 8101 (1.17, 1.28, 1.14 m), face up seed 8102 (1.42, 2.17, 0.10 m). They are in lib.js as `downLeg` and `upLeg` and are tried live with the others. In the game after one .22 round breaks the thigh at 8.4 m (sure-aim harness): seed 90211 distance by turn 6.14, 4.04, 1.74, 0.86 (at Rook on turn 4; before, 2.18 after 6 turns). Seed 12345: 3.53, 2.16, 2.33, 1.92, 1.80, 0.47 (at Rook on turn 6; before, 2.95 after 6). Two further sets (seeds 8103, 8104; saved as x3.json, x4.json, lib.leg4.js) scored higher on the bench but did worse in the game on seed 12345 (2.62 after 6 turns), so they are not in. Face up with prey to one side is still the weak case.

First aid cabinet on a side wall: a fixed white box behind a front of four glass pieces of 0.45 kg, each welded to the cabinet (`GLASS`, `glazed`, `glassCheck`, `glassRound`). A shove or thrown thing breaks it when the solver's load on a weld passes 2000 N; a round breaks it when it arrives with more than 3 J. The pieces fall as loose bodies. Noise 14 m. Search is refused while the glass holds. Inside: three bandages and one medicine. Bandages have no use yet.

Fixed: the yard's latch and welds were made before the world's step count was set back to zero, so none could break in the first second of a game. This also affected the locker.

Guesses, all mine: glass strength 2000 N, 3 J, piece weight, noise, contents. Not built this piece: Rook's health by part, blood loss and treatment; blades and thrown things through the material model; the five idle skills; the rest of the yard list. Replay proof and full suite not rerun.

## Blades, blows and thrown things as real material (version 16, seventh piece, published 2026-11-28)

A knife thrust, a hatchet chop, a pipe swing, a thrown brick and a thrown bottle that reach the zombie no longer shove it by rule (game.js, block "BLADES, BLOWS AND THROWN THINGS AS REAL MATERIAL": `BLOW`, `CUTB`, `BLUNT`, `ZSEVER`, `zLine`, `zBlow`). Each is worked out at the weight and speed of what really strikes: the tool plus the share of the arm behind it (knife 1.6 kg at 7 m/s, 39 J; hatchet 1.3 kg at 14 m/s, 127 J; pipe 1.4 kg at 13 m/s, 118 J), or the thrown thing at the speed it is really flying when it lands (brick 2.5 kg, 27 to 44 J from 3 to 4 m; bottle 0.35 kg, about 4 J).

Blades: the edge is followed into the body a millimetre at a time, split into slices across its width (5 for the knife, 9 for the hatchet). Each slice in flesh pushes back with flesh strength times its area; in bone with bone's shear strength (60 MPa) over the edge's own 2 mm. The knife point widens to full width over its first 2 cm; the hatchet is a wedge 0.5 mm at the edge, 12 mm thick 4 cm back. The edge lies square to the blow: level for a thrust, in the plane of the swing for a chop, so a chop from above runs along a hanging arm and across a limb lying on the ground. A bone breaks when the edge puts more energy into it than the bone takes, or cuts through more than 60% of its width. A limb part cut clean through (edge out the far side, bone split, edge at least as wide as the limb) comes away at the joint above it, because each part is one rigid piece. The knife stops at 12 cm (the hilt), the hatchet at 8 cm (the eye); what energy is left then pushes the part.

Blunt: a collision between what strikes and the part it strikes (bounce 0.2). The energy that collision loses is taken first by the flesh over the bone (it can crush 40% of that flesh's depth at flesh strength over the contact patch), the rest goes into the bone. Head: skull breaks past 50 J, brain destroyed past a further 15 J. Ribs break past 25 J (no effect on the zombie). Crushed flesh weakens that part's muscle (half its muscle at 60 J).

Measured (sure-aim harness, Rook 1.1 m away, seed 12345 unless said): knife to head, through the skull to the hilt, brain destroyed. Knife to thigh, 7 cm in, stopped at the bone (37 J into it), leg 94. Knife to upper arm, 9 cm, bone struck. Hatchet to head, through the skull, brain destroyed. Hatchet to upper arm, 6 cm, bone split, arm 0. Hatchet to standing thigh, 8 cm, bone struck, leg 78. Pipe to head, skull broken, brain destroyed. Pipe to thigh, 84 J into 8 cm of flesh, bone struck, leg 71. Brick to belly, 33 J into flesh, body 82. Bottle to chest, 4 J, rib struck. Lying face down (sever2.cjs), a hatchet chop straight down: forearm cut off; hand, shin, upper arm and thigh split but not cut off. After a hatchet split the right upper arm it still reached Rook from 6 m in 2 turns (seed 12345); after a knife in the thigh (seed 777) it fell and crawled from 6 m to 2.5 m in 3 turns.

Yard changes: the toolbox now also holds a hatchet (goes into the pack if both ready slots are full); Rook starts the yard with 2 bricks. A blow or thrown thing is now worked out however lightly it lands (the old 1.5 impact floor kept bottles from counting).

Guesses, all mine: every number in `BLOW`, `CUTB`, `BLUNT`; the moving masses and speeds; the blade shapes; sever rule; the 60% cut rule. Known wrong-way risk: the knife goes through the 6 mm skull very easily (under 1 J of the 39) because its point is modelled as perfectly sharp and the head has no scalp; a real knife through the front of a skull is hard. Not built: blades and blows against Rook or holdouts (they keep the old path); the bottle breaking; petrol, flare and pipe bomb on the material path; a pipe lying in the yard (the pipe is in the material model but nowhere to pick up). Replay proof regenerated: seed 380721536, hash 6fced2d3. Full suite not rerun.

## Auto-pause, and tapping a figure to aim (version 16, published 2026-11-28 about 14:10 UTC)

Asked for (13:50 UTC): "let's try incorporating the auto-pause please". Built beside the turns, as a switch in the briefing (Menu, How to play), ticked by default for a new yard game. Game command 'l' switches it, 'w' is Wait; both are logged, so replays hold (seed 777 replay matched with it on).

With it on there are no turns. One action point is 140 steps of time (2.3 s: a turn's 7 s over 3 points). When Rook acts, the zombie is given that much time to go for him and moves while he acts (`LIVE`, `liveGo`). Wait lets 2.3 s pass with Rook still (`applyWait`). Time stops by itself, mid-stride, when it comes within 1.6 m, falls, starts to get up, is hit, or is down (`livePause`); Moth says why. Every 7 s of time counts as one turn on the counter. Overwatch fires as soon as the action's time is up. Measured: standing still and pressing Wait, it closed 8.4 m to 1.6 m in 5 waits (11.7 s) and paused "within reach" (seeds 12345, 777), the same pace as before.

Not done: the preview ghost does not show the zombie moving during Rook's action; queued orders are the existing THEN/GO chain (each step gives the zombie its time); pausing by hand mid-action is not possible (actions are short); timers that run in the enemy phase (sickness from a bite, fires) do not run with it on; the big map does not have it (yard only); the time per point and the 1.6 m distance are my guesses.

Aiming fix: a tap on a figure's drawn body landed on the ground behind it (the screen point of a chest or head lies over ground about 1.5 m further back), so no target was found, no chance showed and no AIM AT panel opened. Now, with a weapon picked, a tap within 48 px of any part of a figure aims at that figure (`setAimScreen` in app.js). Checked at phone size: the tap on the zombie now shows 100% to hit and the AIM AT panel.

## Inventory screens (version 16, published 2026-11-28 about 14:25 UTC)

Asked for (14:05 UTC): "let's add an inventory screen for our own inventory and then another for when dealing with searches and (eventually) bartering".

Own inventory (Rook · KIT on the left, `showKit` in app.js): the six pack slots drawn as boxes (amber past the 3 that do not slow him), the two ready weapons as tiles with rounds or swings left, noise and cost, pack weapons with → 1, → 2 (1 point) and Drop, goods, then ammunition, thrown things and tools (no slot), then skills.

Containers (yard only): each container now holds a list of things (`boxItems` in game.js, built the first time it is opened from what it held before). Search (1 point, a little noise) opens it and no longer takes anything by itself. The two-sided screen (`showBox`) shows the container on the left and what Rook carries on the right; a tap moves one thing across (goods one at a time). Take all, Close. Moves are free while it is open and he stands within 2.2 m; any other action closes it. New logged commands: 'T' take, 'P' put, 'C' close. The right-hand side is a plain list, so a trader's goods can sit on the left later; bartering itself is not built.

Not built: bodies still use Loot, which takes everything it can at once; dropping goods (only weapons can be dropped); the big map's caches keep the old search. Taking and putting cost no time, which is my choice.

Redesign (published about 14:45 UTC), after Jeff's "this look awful" on the first version: both screens are now one slot layout (`invScreen` in app.js). Drawn line icons for every item, square slots in rows of six, counts on the icon, a wear bar under hand weapons and tools, two wide ready slots with the rounds left on the gun, six pack slots (one per thing carried; past the third outlined amber), a belt row for things with no slot, and a detail bar for the picked thing with its actions (Take, Put, To 1, To 2, Drop, Take all, Close). The container's slots sit above Rook's; both fit a phone screen with no scrolling.

## Combat review: leg wounds, nerves, misses, looting the body, item pictures

What was wrong when the .22 hit the leg and nothing happened: most .22 hits on the thigh passed through flesh and missed the bone, cutting about 6% of the muscle; hits on the bone put in 33 to 79 J, just under the 80 J that breaks a thigh bone, so nothing broke; and some rounds missed with no message at all.

Changes. Bone damage now adds up: each hit cracks it, and the energy of all hits counts toward breaking it (a guess at how bone fails). The readout says "bone cracked (66 of the 80 J that breaks it)". A broken thigh or shin bears no weight, so it falls and crawls. Nerves now run down each limb (back and front of the thigh, back, side and front of the shin, the upper arm and forearm), at places, widths and shares that are my reading of the human limb, not measured. A wound channel or edge through one cuts it, and the muscles it drives go silent in one direction only (the knee can bend but not straighten, the foot cannot lift, and so on). The motor of each joint now has a separate budget in each direction (mech.gen.js motorRow, hP and hN). A round that misses now says so. In the yard a truly dead body can be searched like a container ("The body"): food, 3 .22 rounds and a bottle, my choice. New painted item pictures with a colour tag for each kind of thing.

Measured: see the reply for numbers. Harnesses nervewalk.cjs, multishot.cjs, lootz.cjs, artbrowse.cjs.

## Real-speed playback, Rook's pace, short opening (Jeff's go 18:23 UTC 2026-11-28)

The yard plays at real speed (rate 1). The fast-forward for still stretches and the tap speed-up only apply while the zombie's real body is not moving (app.js zMoving; its main-world pieces are fixed shapes, which the stillness check skipped). Rook's Move in the yard is no longer a shove that slides to a stop (6 m used to take 1.2 s). The ground now pushes him toward a speed, no harder than 4.5 m/s² (a guess) or than his grip allows, with his sliding friction set to zero while his feet carry him (game.js walkStep, paceFor). Each Move, start to stop, takes the action's own 2.3 s: 2 m at 1 m/s, 4 m at 2.3 m/s, the full 6 m a hard run peaking at 5 m/s. Crouched or prone, the shorter longest Move makes him slower. The old map keeps the slide. The opening popup is four lines. The full text and the switches are under Menu, How to play.

## Time keeps running, Pause and Play (2026-11-28 ~19:10 UTC)

Jeff: "maybe we need an initial pause but also a pause button for player?", then "time should continue running". Built: the game starts paused. The bottom button is Play or Pause, and the space bar does the same. While playing, the page lets time pass in slices of a quarter second, each a logged command ['w', 15], so a replay repeats it exactly. Time stops only on Pause or an auto-pause rule. An order given during a slice starts as soon as that slice ends. An order given while paused starts and holds until Play. Pause in the middle of an action holds it where it is. No slices start while a screen (inventory, menu) is open. The zombie's orders still last one point (140 steps) across slices (liveGo `until`), so its checks at the start of each order keep their spacing. The old Wait button is gone in this mode. Checked: zombie pace unchanged (seed 12345 and 90211, 8.4 m to 4.4 m in 6 s), replays match, old-map proof 6fced2d3 unchanged.

## Aiming lag (2026-11-28 ~19:30 UTC)

Jeff: "it's very laggy when targeting", "takes a long time to calculate". Cause: each aim preview ran the action on a copy of the yard, and the copy's zombie walked through the whole action, its body solved four times a step. A Move preview took 341 ms in node (most of a second on a phone), a rifle preview 31 ms, and the AIM AT panel ran seven of them. Fix: in a preview the zombie holds still (game.js preview, s.still); a round or blow is still followed through its body as it stands. Now 11 ms for a Move and 1 to 4 ms for a shot in node, 1 to 7 ms in the test browser. With time running, the preview is retaken about four times a second.

## Movement stick (2026-11-28 ~19:50 UTC)

Jeff: "maybe we need a joystick for movement? i'm trying to get the feel right", then "let's try it". A thumb stick at the bottom left, shown only with time running. Each slice command carries its push (['w', 6, x, z], -100 to 100 in world directions, worked out through the camera so up on the stick is up the screen). While it is held, the ground's grip drives Rook toward push x top speed (game.js stickStep, STICK.v: 5 m/s standing, 1.6 crouched, 0.5 prone, all guesses), with his sliding friction off while his feet carry him. Let go and he eases to a stop. Any action plants his feet. It costs time, not points. Running upright makes step noise. Slices shrink to a tenth of a second while the stick is in use. Pushing it while paused presses Play. WASD or arrows on a keyboard (a jog; Shift for a sprint). Slices now end on time even if things still move. Checked: seeds 12345 and 90211, replays match; old-map proof unchanged.

## Two-stick play after coldsnap's unit control; tag and laser sight (versions 32 and 33)

Version 32 (two-stick play): left stick moves Rook, right stick aims, ATTACK fires along the aim, FOCUS stops time to call shots on parts (each costs focus from a meter that refills; FOCUS = max 100, cost 34, fill 10, cooldown 0.35 of the weapon's points), the called shots play slowed (rate 0.4). USE does search, pry and lift. No pause, no action bar. All focus numbers are guesses.

Version 33, taken from coldsnap's direct control of a unit (src/depot/DepotGame.jsx about 1013-1060, sight.js, state.js): the aim is a reticle carried as an offset from Rook. The right stick steers it at up to 14 m/s (coldsnap's RETICLE_SPEED), it holds where it is on release, and walking carries it along. It keeps within 25 m and on screen. Within 4 m of one of the dead it locks on, and the lock holds until the raw point moves more than 4 m off (coldsnap's POSSESS_SNAP_R and stickyLock). ATTACK is held to keep firing as fast as the weapon allows (coldsnap's fireHeld). The camera stays on Rook and leans up to 4 m toward the aim (coldsnap locks it exactly; the lean is mine, because the phone view is narrow). Mouse places the reticle; left button fires; T tags.

Tag: a tap on one of the dead tags it if Rook can see it (tap again to clear). A marker sits over it; hollow at the last seen spot when he can't see it. The tag holds the reticle on it while Rook moves, until the stick or mouse pulls more than 4 m away. FOCUS opens on the tag first. The tag is a marker in the page only; it changes nothing in the game state, so replays are unaffected.

Laser sight: a straight beam from the muzzle along the bore (pointed at the locked figure's middle, as the shot is solved to arrive there, else level), stopped by the first body or ground it meets (engine raycastSolid, and game.js zLine for the zombie's parts, now exported). It wanders over the same spread the shot's error is drawn from, using a smooth wander, not the game's dice. The zombie does not notice it (open question for Jeff).

Not taken from coldsnap: its spread cut to a quarter under direct control (POSSESS_ACC 0.25), its landing ring (predictRing), its ballistics. Coldsnap's rounds are points flying 70-120 m/s with gravity and wind drag, aimed by a ballistic arc solve with lead on a moving target, scattered by a sigma that grows with range, height and grazing past cover, and doing damage by numbers and blast radius. This game's rounds fly at their real speed (.22 at 330 m/s) with gravity, are followed through flesh, bone and brain a millimetre at a time, have no wind and no lead on a moving target, and their error is an angle set by weapon, skill, stance, movement and wounds (so misses widen with distance only by geometry; no extra range penalty, no height effect, no grazing past cover, no bracing on cover).

Found: a hard bump from the zombie's body counts as a hit on Rook and is named "the Walker" in the radio (old contact rule, line ~1689 game.js). Screens 136-138. Old-map replay proof unchanged (seed 380721536, 6fced2d3).

## Version 34: focus fix, real rounds, wind, scent

- Stuck focus (Jeff's screenshot): a weapon that dropped out of the list of usable actions (as when Rook was knocked by the old bump rule) reset the aim to Move inside focus, which hid the parts, FIRE and cancel, while focus hides the sticks. Now focus keeps its weapon, always shows its parts, FIRE and cancel, and closes itself ("Lost the shot") when the target is gone or no weapon is in hand.
- Bump rule removed in the yard: a hard contact no longer takes Rook's hearts. On contact now: bodies push each other, nothing else.
- Stick: slices are always a tenth of a second in two-stick play (before, a quarter second when idle); push-off up to 6 m/s/s (STICK.acc, guess) under the snow's grip; no spin left in his body after turning. Measured: 1 m/s in 12 steps (0.2 s), 3 m/s in 36 (0.6 s), seed 12345.
- Two-stick play hides the blue preview ghost and the dashed move ring, and shows a clock instead of turns.
- Rounds in the yard fly at their real speed and weight (.22 330 m/s 2.6 g; .38 260; buckshot 370; rifle 820; bolt 100), slowed by air drag (AIR rho 1.34, cd 0.32, guesses). Rounds now reach the wound code whatever their impulse (the old 1.5 impulse cut let a 2.6 g round through untouched).
- Wind: one per yard from the seed (1.5-7.5 m/s), gusting 35% and veering 0.35 rad (guesses), shown top right; snow drifts with it. It acts on rounds in flight through drag against the moving air. At yard ranges this is millimetres for bullets. Rook aims into it by 0.8 x skill of what he reads.
- Lead: a shot at a figure aims where it will be after the round's time of flight (two passes, as coldsnap). Bracing: within 1.2 m of something solid standing 0.6 m high (static or 40 kg up, not a body), not moved this turn, not prone: spread x0.85 (coldsnap's numbers).
- Laser dot carries a faint ring: two widths of the shot's spread at that distance (coldsnap's landing ring, in spirit).
- Scent: a puff every 0.5 s where Rook is; each rides the wind, spreads (s0 0.3 m, still-air 0.05 m2/s, eddies 0.15 x distance gone), lasts 40 s. The zombie: sees him (10 m standing, less low) -> goes at him; hears a noise -> goes there; smells over 0.05 -> walks upwind, leaning to the stronger side; else to where it last knew him; else casts across the wind. Replaces knowing where Rook is at all times. Checked (seed 12345): flat 8 m upwind of it, it smells him; flat 8 m downwind, it loses him. Scent and flight math use plain arithmetic (no exp), so replays match in every browser.
- Not brought over from coldsnap, conflict with real physics: spread growing faster than range (+4.5%/m past 16 m), height changing spread, grazing past cover widening spread, the quarter spread under direct control (Rook is always under direct control; his skill sets his spread).
- Old-map proof unchanged (seed 380721536, 6fced2d3). Screens 139-140.

## Version 35: the zombie's search runs while time runs

- Before (seed 12345, 43 s of play with a shot leg and Rook backing off, zjobold.cjs): 17 searches, time stopped 87 s in all, worst single stop 15 s (node; a phone is slower).
- Now: a search starts from a copy of its world at that step, is worked on 8 ms of each frame (20 ms while time is stopped), and its answer is used a fixed game time later (ZJOB: learn 12 s, refine 4 s, walk trial 2.5 s, get-up 8 s; guesses), so replays match. Meanwhile it keeps moving by the set it found before in the same injured state, else its last set, else the library's. A search for a state it has been in before is a small refinement (refineG: no library tries, one round of 5). A get-up that would not pay is not tried again in the same state; a get-up is used only if it still lies as it did when the trial began.
- Measured (zjobt.cjs, 8 ms per step for the search, also 3 ms on seed 4242): seeds 12345, 90211, 4242: no wait at all; replays match. Browser (zbgbrowse.cjs, seed 90211): no frame waited on the search.
- Cost: it finds better sets later than before. Seed 12345, same play: it ended 3.06 m from Rook against 1.27 m before.
- Rockets (checked, unchanged since version 16): body.js RK, on the chest, only while walking upright (not standing still, not getting up), up to 150 N each way, firing only when its weight runs more than 0.3 m fore/aft or 0.22 m sideways past what the legs can catch; drawn when over 4 N. Walking 7.5 s (seed 12345): mean 0.7 N, peak 37 N, so they are rarely seen. The walk is version 16's catch-step foot placement on a 75 kg body, not coldsnap's machine walk (version 15, rejected as too slow).

## Version 36: the zombie is coldsnap's walking machine again (2026-11-28)
On "yeah, get rid of crawl and wounds … we'll work on it from coldsnap mech". The yard's zombie is version 15's body again: coldsnap's machine built by its own code at a person's build (ZBODY), six steadying rockets drawn when they fire, mechCommand walk at pace 0.55, turning on the spot past 0.35 rad. Version 15's hit rule is back: a blow wears the nearest joint (impulse / 60, at most 0.5), a leg joint worn through ends it, a hard blow on the head ends it. Gun rounds still fly at real weight and speed with drag and wind, but on striking it they count with version 15's game-sized weight times speed (WPN m x v) so hits do what they did in version 15. Fallen, it lies 2 turns of time (14 s) and is then set back on its feet facing Rook by rule (respawnMech).
Removed from the zombie and kept in src/pre-mech/ (game.js, body.js, lib.js, app.js, scene.js, ref.js): search-found crawl and getting up, background search, rounds and blades through flesh and bone, part health, nerves.
Kept: two sticks, ATTACK, FOCUS, tag, laser, wind, scent and senses (it goes by sight, hearing, smell), inventory screens, yard items, real-time clock.
Measured (reach36.cjs, side36.cjs, seeds 12345, 90211, 4242): Rook standing still, it comes from 8.5 m to 1.6 m in 45.0 s on all three, no falls. With Rook stepping sideways 3 s in every 10, it fell at 6 s and then every 15 to 17 s, was stood up by rule 7 to 8 times in 150 s, and never reached him. Three .22 rounds called at its right thigh: on two seeds a right leg joint wore through and it was finished; on one they wore the right arm and left leg instead. Called head shots end it, but from Rook's height the wide torso often stands in front of the head (head chance 22 to 41 %).
Readout: only hurt parts are listed (joint wear 0 to 100), else "unhurt". Focus words: DROPS, FALLS, or JOINT WORN.
Main-map reference run remade (mkref.cjs, seed 1753534620, hash 99da7726); the old one (seed 380721536, 6fced2d3) was recorded with the version 16 zombie on that map and no longer replays. Screens 141-146.

## Version 37: the zombie's steering, its stand-up, and its look (2026-11-28)
On "please work on making the zombie look like a zombie and improving its walking abilities".
Walking. (1) Steered the way coldsnap's own game steers its machine from a stick (DepotGame feedMechCommands): forward share of the way to its prey as travel, heading target led at most 0.5 rad past where it faces, a hard turn held 0.6 s sent through coldsnap's march-in-place pivot (game.js zFeed, ZD.feed). (2) The rule stand-up now lets it settle on its feet as at its first placing (480 machine steps, no game time); before, it was set down unsettled and fell again within 3 s. It costs about 0.2 s of the page's time when it happens. (3) Its shoulders take 3 times the machine's rated load before an arm tears off (ZD.armK, my guess): falls were tearing an arm off, and without that arm it fell again and again.
Measured (zbench.cjs; step = Rook steps 1 to 2 m aside every 4 to 6 s, pattern set by the seed): still Rook 42.0 s from 8.5 m to 1.6 m (version 36: 45.0 s), no falls. Sidestepping, seeds 1 to 6: reached on all six in 69.8, 72.0, 84.5, 87.3, 89.0, 96.5 s, 2 falls in all (version 36 with its old stand-up: reached on 4 of 6, 71 to 135 s, up to 7 falls). Rook backing away steadily: reached at 124 s with 3 falls (version 36 never). Rook sprinting 15 m aside every 10 s: never reached, 3 falls in 150 s (version 36: 8 to 9).
Tried and not kept: a faster pace command (0.62, 0.8) fell more; stronger legs (0.6, 0.7 of the machine's strength for its weight) were faster on a still Rook (29.5 s) but fell over and over after the first fall; a person-shaped upper body (0.4 m wide chest, longer arms, smaller head; mech.gen.js RIG.upper, left in, off) fell every 15 s.
Look. Drawn as a dead person on its real parts, each piece inside its own link's box: trousers torn on one leg, one bare foot, a coat over a hunched chest with grey skin and old blood, grey arms with open hands, a grey head with sunken eyes and a hanging jaw, the two tanks on its back drawn as a torn pack. Its shapes are still the machine's (1 m wide chest), so up close it still reads as a machine.
Not done: getting up by itself (still the rule), pace. New main-map reference run seed 1452529503 hash 07b39e3a. Screens 147-150.

## Version 38: the chest narrowed to 0.4 m

The zombie's chest is now 0.4 m wide in its body, not only in the drawing (the machine's was 1.02 m). The shoulders came in with it (arm pivots 0.5 m apart instead of 1.12 m), and the six steadying jets moved in to the narrower chest. Chest depth (0.575 m), arm length, head and hips are unchanged from the machine at this scale. Width sweep, each with 6 seeded sidestep runs and one run with Rook still: 0.75 m reached 6 of 6 (73.5 to 138 s, 5 falls), still 93 s with 2 falls; 0.6 m reached 5 of 6, still 45 s; 0.5 m reached 6 of 6 (69.5 to 123 s, 4 falls), still 96.5 s with 2 falls; 0.4 m reached 6 of 6 (87.5 to 118 s, 4 falls), still 49.5 s with 0 falls. A person's chest depth (0.25 m) at 0.4 m wide was also tried: still 98.5 s with a fall and one sidestep run never reached Rook, so not kept. Rook sprinting sideways 3 s in every 10: never reached him at any width (same as version 37); at 0.4 m one run of 5 tore the right hip off in its first fall and it stayed down for good, the other 4 fell 1 to 3 times and stood back up, coming as close as 2.3 m. Rook backing away at 0.25 m/s: reached in 97.8 s with one fall. Reference run seed 862506380 hash 707131f8. Bench: src/zbench.cjs (U.* keys set the upper body). Screens 151-152.

## Version 39: Focus on the phone, a person's shape, a dead person's drawing

Focus, Use, Swap and Stand now act when the finger lands (pointerdown), as Attack already did; before, they waited for a click, which a phone does not send for a tap made while another thumb holds a stick. This is the likely cause of "nothing happens at all"; it was not reproduced here. The zombie's readout now refreshes four times a second in live play (it stayed "on its feet, unhurt" after a kill). Body reshaped toward a person, each step measured with zbench (6 seeded sidestep runs plus Rook still): person head (0.16 m wide, 0.23 tall, 0.2 deep) alone: 5 of 6 reached, 5 falls, still 45.8 s; plus hips 0.25 m deep: 5 of 6 reached (73 to 84 s), 0 falls, still 45 s; plus chest 0.3 m deep (kept): 6 of 6 reached (62.5 to 113.8 s), 2 falls, still 51.5 s with 0 falls. Chest 0.4 m deep: 5 of 6, 2 falls, still never reached with 3 falls; a taller chest (0.4 m) also fell more; neither kept. Chest height (0.29 m) and arm length unchanged. Drawing redone inside each link's box: open coat over a stained shirt with ribs showing, bite torn into the right shoulder, neck, skull face with milky eyes in dark sockets, brow, cheekbones, ears, nose, hanging jaw with teeth, patchy hair, sleeves torn at the elbow, veined forearms, hands with four curled fingers and a thumb, belt and buckle, shirt tail, trouser seams and knees, a laced shoe, the bare left foot with toes. Reference run seed 1685319956 hash 9a0558ab. Screens 153-154.

## Version 40: Rook's shooting stance, and the zombie's parts destructible

Rook's aiming pose is drawn new (scene.js rookAim): body bladed 0.6 rad left side forward, left foot forward, knees soft, the long rifle's butt against the right shoulder, head down on the stock behind the scope, right hand on the grip with the elbow out, left hand under the fore-end with the elbow under it; arms placed by two-part reach from shoulder to hand. Drawing only: Rook's body in the engine is unchanged. Zombie: each link of the machine is named as the person's part it stands for (game.js zCr) and gun rounds, blades, blows and thrown things are followed through it in flesh, bone and brain with the version 16 code (zRound, zBlow). Effects: muscle cut takes the same share of strength from the joints that part works; nerves cut silence one direction; a broken bone leaves the joints it levers 8% of their strength (guess); wounds lower the load a joint takes before it tears; a torn joint lets its limb go as a loose body; brain destroyed or spine cut leaves the joints limp and the jets off. The machine's motor now takes those strengths each way (mech.gen.js, j.hP/j.hN on the mech motor; the Walker never sets them). A broken thigh or shin, a cut spine or a torn-off leg: it lies where it fell and no rule stands it up (no crawl yet). Measured on seed 11: a rifle round breaks the thigh and it falls; .22 rounds crack the thigh bone (39 J, then 29 J; 80 J breaks it); a .22 in the upper arm breaks it (85 J) and the arm hangs; a rifle round in the chest cuts the spine; a .22 in the head destroys the brain. A hatchet chop went 8 cm into the arm and stopped: a limb comes off only when one chop goes all the way through, and chops do not deepen an earlier cut. Its arm is one piece on one joint (no elbow or hand). The bullet passes through the gas-tank pack as if it were not there. Walk with no wounds unchanged (still 51.5 s). Reference run seed 1375379330 hash 219e4305. Screens 155-156.

## Version 41: Rook walks again, zombie elbows, a dry brick wall

Rook: in version 40 the shouldered pose was drawn whenever an aim line existed, which in two-stick play is always, so his legs never strode. Now the rifle comes up only while the aim stick is held, a shot is fired or called, or Focus is open, and stays up 1.2 s after; otherwise he walks with it slung. Moving while aiming, his legs keep their stride. Desktop mouse aiming does not raise it until a shot. Zombie: each arm is now two links on a real elbow hinge (mech.gen.js, RIG.upper.elbow; upper arm 0.19 m, forearm with hand 0.21 m, 55/45 of the arm's mass), forearm links are 19 and 20 so every other link keeps its index; the elbow is held 0.25 rad bent by its own muscle (1200 s^3 machine units, a guess), its strength cut by wounds in the upper arm; a hatchet or a tear at the elbow takes the forearm off. Elbow bend measured: 0 rad: 5 of 6 sidestep runs, 6 falls, still never; -0.5: 5 of 6, 5 falls, still 74 s; -0.25 (kept): 6 of 6 in 78 to 117 s with 1 fall, still 98 s with 2 falls (version 40 was 51.5 s with none). Arm total length unchanged at 0.4 m (a person's is about 0.65 m). Brick wall: 60 loose bricks (215 x 65 x 102.5 mm, 2.3 kg, brick-on-brick friction 0.6 a design choice), 8 courses in running bond with half bricks at the ends, 1.5 m long, 0.52 m high, one brick thick, no mortar, at x -1.6, z -3.2, beside the line from the zombie to Rook. Stands still for 10 s untouched; Rook walking into it brought 28 bricks down in one test. The preview word for the zombie is WOUNDS (was JOINT WORN). Reference run seed 802437930 hash 523d2fb5. Screens 157-159.

## Version 42: a person's arm length, Rook's walk, starting and stopping, slowed sound

Zombie arms are 0.65 m (upper arm 0.31 m, forearm 0.34 m), elbows held at -0.8 rad. Two faults found and fixed on the way: each forearm's box was pressing on its own upper arm at the elbow every step (forearms now join the upper body's no-self-contact set like the upper arms), and the arm sway dampers were tuned for the old one-piece 0.4 m arm (now tuned to both pieces' mass and real lever). Arm mass is still the machine's (about 1.3 kg each against a person's 3.75 kg). Bench (zbench.cjs), seeds 1 to 6 step and 1 to 2 still: Rook still 52.8 s, no falls; Rook sidestepping 5 of 6 reached in 77 to 136 s, one never (seed 1, 3 falls). At the old -0.25 elbow the long arms reached 5 of 6 but never with Rook still. Reference run seed 1640705065 ref hash 13c4cb7c.

Rook: stride length follows ground covered (no foot sliding), step rate a person's, small bob; faces where he walks unless readying to fire; turns at 7 rad/s (10 while aiming) instead of snapping; speeds up at 3.5 m/s² and brakes at 4.5 m/s² with a lean from the acceleration, feet come together on stopping. All these rates are guesses. Rook is still one body with a drawn figure; his joints are not simulated.

Sound: during the slowed playback of called shots every world sound is played like a slowed recording: 1/0.4 as long and pitch down by the same factor. Interface clicks stay normal. Music is not slowed.

## Version 43: Rook's rifle as a real body, zombie arms at a person's weight

Rifle (game.js GUNB, buildGun, gunStep, gunFire): a 2.6 kg, 1.2 m body on one lift joint at his right shoulder pocket (per stance), motor stiffness 320 N m/rad, damping 38, limit 60 N m (guesses), with his arms carrying its weight. He turns it left and right by turning his body (a light second joint for the turn would not hold against the rifle's weight in this solver). Not readying: low ready, 0.75 rad down. Readying: each step the line a shot must leave on is solved (called part with lead and drop, else level; aimed into the wind by his skill) plus a wander of the point of aim (half-second memory, spread = the shot spread for skill, stance, movement, wear), and the joint is driven there. A shot waits until the bore is within 0.012 rad of that line and steady, at most 0.75 s; the round leaves the muzzle along the bore with the rifle's velocity added and kicks the rifle back by its momentum. From low ready the first shot leaves 0.5 to 0.7 s after the press (seeds 7, 11, 23). The laser leaves the real muzzle along the bore. Drawn hands sit on the real rifle; the shouldered pose shows once its bore is within 0.35 rad of level. His arms, legs and body are still drawn, not simulated.

Zombie arms 3.75 kg each (U.aM 998 machine units), taken from the hips so it still weighs 75 kg; elbows held at -1.1 rad. Bench with the rifle in the yard: Rook still 68.8 s (1 fall); sidestepping 5 of 6 in 83 to 114 s, one never (seed 6). Light arms in the same bench: still 52.8 s, 5 of 6 in 69 to 101 s. Reference run hash 8dcf941a.

## Version 44: camera held on Rook

Two-stick play: the camera is locked on Rook every frame, his chest (0.9 m up) at the exact middle of the screen, using where he is drawn between physics steps, at any camera turn, Focus included. Removed: the lean of up to 4 m toward the aim, the easing lag, and the fixed 3 m offset that only fit one camera turn. Measured in the phone browser walking and standing: 0 px from the middle.

## Version 45: Focus as an aiming mini-game

FOCUS (button; F on desktop) slows time to a quarter (world sounds too) and opens a panel over the top of the screen. The panel is the target as Rook sees it: a line is traced from his eye through each of 48 x 72 points of a frame fitted round the zombie's real body (zLine on its real links), so its pose, its facing and parts hidden behind its own body are as he sees them; parts behind cover (first hit in the yard nearer than the body) are grey. Each part shows its chance to hit (the game's own estimate) and its health, and is coloured green to red by health. A reticle starts at a random point; the aim stick steers it (200 px/s at full push; mouse or arrow keys on desktop) and it sways by his rifle's real hold wander at that range. FIRE (or ATTACK, or Enter) sends the shot along the exact line under the reticle: the rifle is driven onto that line (raised for the drop at the target's range), with his hold's wander, and fires when on it; the part under the reticle is called and spends the focus meter (34 of 100). Old pick-parts Focus remains only outside two-stick play. Panel size, grid, slowing and reticle speed are my choices. Reference replay 8dcf941a unchanged. Screens 168, 169.

## Version 46: rounds go where the reticle is

Every slice while readying carries the line from the rifle's shoulder pocket to the spot aimed at: the locked figure's middle, else the top of whatever is under the reticle (a downward ray; the yard floor when bare), as up/down (fy) and range (fr), with the across-ground direction to 1/10000. The rifle tilts onto it (raised for drop at that range, as a sighted-in scope) and the round leaves along it. Fixed: the held line was not kept unit length after the hold wander was added, so a steep aim never counted as on the line and shots went at the time limit; limit raised to 1.5 s. Node checks, seeds 77 and 5, ground spots 2.7 to 9 m: the round's line meets the ground 0.01 to 0.57 m from the spot; the larger misses are the hold wander (about 0.01 rad) stretched by the low angle at range. Still: the reticle locks onto a figure within 4 m of it. Reference replay 8dcf941a unchanged.

## Version 47: no reticle snap

The reticle no longer locks onto a figure within 4 m of it; the shot goes to the spot under it. A tag still holds the aim on its figure's middle (until the stick or mouse pulls more than 4 m away). Browser check: ground spots 1 m beside the zombie at 7 m, rounds' lines met the ground 0.10 and 0.18 m from them.

## Version 48: The Yard, unnamed characters, sight cone, rule stand-up out of sight

Title "The Yard". On screen Rook is "the survivor" / "YOU", Moth is "camp" / "CAMP", Kestrel Station is "the station" (app.js unname(); the game keeps its names inside). Sight (game.js OSEE, seesPt, seesZ): a 120 degree cone from his eye (0.65 of body height up) the way his body faces, out to 40 m, blocked by anything solid on the line; plus a 1.2 m ring he senses without looking. The screen is darkened outside it (a ground fan of 72 rays at eye height; walls seen face-on can be partly darkened above their base), and the zombie, its skull marker, its prediction word, its map dot and its distance are hidden while he cannot see any of its head, chest, hips, a hand or a foot. Sounds still play. The rule stand-up now waits until he cannot see it. Cone width and near ring are my choices. Reference replay 8dcf941a unchanged. Screens 170, 171.

## Version 48, view cone fix (2026-11-29 ~00:50 UTC)
Jeff, phone: "vision cone doesn't originate at player and doesn't track correctly when player turns". Cause: the dark layer's canvas had no on-screen size, so on screens with 2x or 3x pixels it showed at double size from the top-left corner (desktop at 1x looked right). Fixed by sizing it in screen points like the game canvas. Also fixed: his own rifle stood in his sight lines and cut the cone short (sightRay in game.js skips it; seesPt uses it too, so what he sees of the zombie changed with it), and the lit area kept 16% of the darkness. Crawl work in game.js is present but switched off (ZD.noCrawl 1). Screens 172 (phone, four facings), 173 (desktop). Reference replay 8dcf941a.

## Version 49: assault rifle, grenades, Focus damage colours (2026-11-29 ~02:00 UTC)
Jeff 01:08: "can we make associated limb in focus go redder as it gets more damaged? also can you give my character a grenade and an assault rifle as additional weapons? make them polished."
- Focus: each part keeps its own damage (e.zDam, from the impulse of each hit on that part; the head's scale is twice the blow that ends it), shown as min(joint wear, own damage). Unhurt green; any damage orange, then deeper red; the part just struck flashes. The head never shows 0 until it is ended. Scales are builder's choices.
- Assault rifle (WPN.ar, RND.ar 5.56 3.6 g at 990 m/s, published M193 load; drag in flesh guessed): ready in slot 2, .22 in slot 1, knife moved to the pack, 90 rounds. Each pull fires three rounds 5 steps apart (750 a minute), each from wherever recoil has put the muzzle. Same held-rifle body as the .22 (2.6 kg; a real one is about 3.4 kg). Own model and icon.
- Grenades (3; VERB.GREN 31): SWAP cycles .22, assault rifle, grenade; THROW sends it to the reticle spot at the 45-degree speed for that range from hand height (arm not simulated), off by Throwing skill (seeded). No air drag (under 1% at this speed), rolling resistance on snow Crr 0.3 (guess). Goes off 4.5 s after release. 300 fragments (0.6 g, 1400 m/s, guesses) as real rounds through the zombie's material path; fragments stop in ground and walls. Blast push: 60 Pa·s at 1 m falling off as distance^-1.6 times each part's area (guesses); walls block it. Measured on seed 12345: blast 0.8 m from it, 13 fragments struck, legs to 89-95; 3 m, 4 struck; 5 m, 1. It does not knock it over. Fragments cannot hurt the survivor yet.
- Crawl code present, still off (ZD.noCrawl 1). Reference replay 8dcf941a. Screens 174-176.

## View fix: zombie no longer hides itself (2026-11-29 ~02:10 UTC)
Jeff 01:58 "zombie obscures self at start": the drawn view treated its body as a wall, darkening it and a wedge behind it. The drawn view now ignores its body and rounds in flight (sightRay stat flag); walls, cover and loose objects still cast view shadows. The sight rule (seesZ) was already right. Screen 177.

## Version 53: army crawl (2026-11-29 ~03:05 UTC)
Each yard and main-map dead now has a second shoulder joint (mech.gen.js armAb: a small block on a hinge along the chest's front-back line carries the fore-aft swing; links 21/22 appended so other indices hold; held by a muscle while walking). Army crawl in game.js zCrawl (P.army): one arm reaches overhead along the ground while the same-side knee draws up, then the forearm presses and sweeps back while that leg shoves; stroke changes when the reaching arm arrives (or P.aT), seeded wobble per stroke (zJit, from the game seed, no rng draws). Designed: the cycle. Found by search (cem6.py seed 1952098351, scored head-first): the angles and stroke time. Guessed: strength and reach. Bench seed 12345: 7.3 m in 13.3 s straight; 3 of 4 off-line starts close, yaw -1.2 crawls away. Pivot turned off (pvOn 9, kSt 0.8). Crab walk branch written (ZC.back 1/2) but barely moves; off. Reference replay now db3c9617 (was 8dcf941a, still replays ok); re-recording was refused by the session's permission check. Screens 178-181.

## Version 54: crab walk, getting up with jets, switching on speed (2026-11-29 ~03:45 UTC)
Crab walk (zCrawl, c.back 'crab'): diagonal pairs on hands and feet, belly up, feet-first or head-first toward prey; settings from cem7.py seed 1890258344 (gen 0 best). ZC.back 2: each fall chooses crab or roll. Switching: over 4 s windows (ZCW win 4, min 0.1 m/s): on its back it swaps crab/roll; on its front it asks to get up. Getting up: coldsnap's self-righting (mech.right: jets roll, gas vent hoist ~1.15 x weight, legs tuck, STAND) with the gas store on (full at start, 500 kW recharge while down); auto-trigger held off (_downT2) unless walking measures faster (ZD.walkV 0.15 vs crawlV 0.45, rough bench figures) or the crawl stalls; 8 s between tries; needs 4 MJ. armAb now gets the x3 tear rating like armSwing (a crab run tore the left shoulder off in version 53's rating). zbench: still 46.0 s, step 49.5 s, side never (closest 3.96), back never. Ref hash 93743c80. Screens 182-184.

## Version 55: Menu button on phones (2026-11-29 ~14:20 UTC)
Jeff: "the menu button seems to fail pretty often after playing a few seconds and/or switching apps". Cause: Menu acted on click, and a phone sends no click while another finger is down (a held stick). Also a stick held when the page was hidden never got its lift, so it stayed held (Rook kept walking) and the phone kept treating that finger as down. Fix (app.js): Menu acts on the finger landing (pointerdown) with the following click ignored; sticks let go on blur, pagehide, visibilitychange hidden and lostpointercapture. menutest.cjs (Playwright, real touch events at 390x844): old build failed tap-with-stick-held and tap-after-hide, new build passes all four checks.

## Version 56: the zombie hurts the survivor (2026-11-29 ~15:00 UTC)
Jeff 14:10: a bite "starts the infection. that's what meds are for so let's make that work". game.js: survivor health by part (opBody: head, torso, arms, legs 0-100), blood 5 L, wounds bleed L/s, death at 3 L left (40% lost, ATLS class IV) or head/chest at 0. zHold (after each zombie-world step): a forearm touching his box takes hold of that point with a 3000 N/m spring, both bodies pulled equally (impulse on his box and on the hand link with its lever), capped at 250 N x arm strength, slips past 1.4x or 0.3 m stretch, a torn arm takes no hold, 1 s before that hand can hold again. Head touching him bites: 25 damage to the part touched, 0.01 L/s bleed, starts the infection (240 s, shown as a countdown), 1.5 s between bites. zReach: within 1.5 m and on its feet its arms come up and forward with muscle. Bandage verb (USE shows BANDAGE): one use, stops the worst bleed on a Medicine skill roll (0.5 + skill/200), else slows it to 60%. Medicine clears the infection. Grenade fragments now hit him (own collision group 77): 12 damage and 0.003 L/s per fragment. Menu button now sits below the top bar's lines. Bench seed 1: still survivor first bitten 48 s, bled out 23 s later; fleeing after the first bite he pulls free. Grenade at 2 m: 7 fragments in him. All numbers but blood volume and the 40% are guesses. Ref hash 93743c80 unchanged. Screens 185-188.

## Version 57: better at grabbing and biting (2026-11-29 ~15:30 UTC)
Jeff 14:23: "it's not very good at grabbing or biting". Measured on v56 (grab.cjs, seed 1): standing survivor, 41 touches but holds lasted 0.8 s in all; a survivor strafing near it was never reached. Causes: a hold dropped the instant its force passed the grip; and a fallen zombie dropped every hold each step. Now: past its grip the hold slides along him (anchor moves so the spring stays at the grip), it lets go only when its hand is 12 cm off him or after 1.5 s straining at the limit; holds kept while on the ground; in the army crawl within 2.2 m the reaching hand goes out toward him (arm straight), within 1 m both hands do, and a holding hand hauls (sweep back, elbow bends) bringing its head in. Bench 120 s: seed 1 still 11 grabs/42 s held/10 bites; seed 1 step 60 s held/8 bites; seed 2 step 9 grabs/7.5 s/3 bites; seed 3 still 9 grabs/0.8 s/0 bites; strafing survivor still never reached. Ref 93743c80. Screens 189-191.

## Version 58: rocket flames hidden, opening shot
- Rocket flames are hidden by default. Menu has a switch "Rocket flames: shown/hidden", remembered on the device. The jets still push; only the drawing is off.
- A new yard game opens with a 3.2 s camera shot: it swings round and in toward the zombie, then back to the survivor, turning as it goes, and ends on the normal camera. Time waits during it. Any touch or key skips it.
- Reference replay still 93743c80, ok. Screens 192 (phone), 193 (desktop).

## Version 59: lunge, leaning in to bite, standing reach fixed, scratches, a look per game, slower Focus, fps
- Lunge: coldsnap's leap (crouch, piston drive from the gas store, flight, cushioned landing) aimed where the survivor will be 1.1 s on; between 1.5 and 3.2 m, at least 2.5 s apart, must come to a stand first, re-aims while crouching (game.js ZL, zLunge). Numbers are guesses.
- Waist bend: new hinge across the body below the waist ring (mech.gen.js waistBow, link 23, block 150 kg-scale; a bigger block made it fall while walking). Within 1.7 m it bows toward his neck and bows further while no bite lands, up to 1.5 rad (ZB, zLean).
- Standing reach never worked before: the machine's balance code set the arms back to hanging every step. Now a reach the game asks for holds (arms.ovr).
- Scratches (OPS, opScratch): a hand sliding 6 cm along him or torn off him rakes him; cloth stops it by part (head 1, arms 0.4, legs 0.25, chest 0.15 get through); through the skin 3 damage, small bleed, 1 in 4 infects on an 8 minute clock. All guesses.
- Look per game (scene.js zLook): skin, coat, shirt, trousers, hair from the seed; drawing only.
- Focus 0.25 to 0.12, called shots 0.4 to 0.2. Fps at the right end of the top bar. Opening shot now centres on the zombie (the edge-follow was pulling it back to the survivor).
- Measured, seed 1, 90 s: still 1 grab held 16 s, 2 bites, 1 lunge; sidestep 3 grabs, 3 bites, 2 lunges; strafe 1 grab, 0 bites, 1 lunge; circle 0 grabs, 0 bites, 4 lunges. Reference replay now b8ac2622, ok.
- Screens 194 (looks, seeds 11-66), 195 (fps).

## Version 60: infection speeds up, red countdown, bite and scratch signs
- Once infected, each further bite takes 30 s off what is left (OPB.more) and each infected scratch 10 s (OPS.more); a bite still cuts a longer scratch clock to 4 minutes; one medicine clears it. 30 and 10 are guesses.
- Red countdown "INFECTED · TURNS IN m:ss" level with the Menu button, centred between it and the map, while infected; it jumps (pulses) when time is taken off. Old small HUD line removed.
- Each bite or skin-breaking scratch: red edge flash, a sting sound, jaws snapping shut (bite) or four claw marks raking (scratch), big label with the part; INFECTED or "−N s" label follows. Cloth that held: thin grey claw marks and a small label. Drawn from the game's record of wounds (s.hurt), deciding nothing.
- Reference replay b8ac2622 unchanged, ok. Screens 196 (phone), 197 (desktop).

## Version 61: what stops his view is seen
- The darkness is a screen layer with the ground he sees cut out at ground height, so walls and objects standing at the end of a sight line were dark above their foot. Now, for each pair of neighbouring sight lines that end on something within 1.5 m of each other, the face between them is cut out too, from the ground to the top of the thing hit (its bounding box top). Only what lies behind stays dark.
- Checked at four camera turns on a phone-size screen, survivor facing a yard wall. Screen 198 (top before, bottom after).
- Not changed: the top of a wall taller than his eyes stays dark (he cannot see it); things lower than his eyes never stop a sight line, so the ground behind them stays lit.

## Version 62: three zombies
- Three full zombies in one machine world (shared, so their bodies collide), each with its own entity (e.mi, mech.eid), damage, grab, bite, lunge, crawl, getting up and look (look seeded by game seed and entity id). zOf(g, e), zEnts, zNear; zTick split into zPre / one world step / zPost. Spots: first 8.5 m ahead; two more at (-6, 7.5) and (6.5, 7) from the start (about 9.6 m), first clear spot from a list (ZD.more = 2). All settle together once.
- Display: each zombie hidden on its own when out of sight; "Nearest: ... · N of 3 up"; map dots, skulls, laser, Focus, auto aim, tag handle each.
- Cost on this server (node, same engine as the page): one zombie 0.14 s of computing per game second, three 0.51 to 0.68 s. A phone is usually several times slower, so the page may not keep real time there.
- Measured 90 s seed 1, survivor still: first zombie bites 5 times; the other two close to 1-4 m but fall a lot and do not bite. Strafing: 1 bite, all fall often. Seeds 1 and 3 start the same (seed does not change the yard).
- Auto-pause (old mode) watches only the first zombie. Reference replay b8ac2622 unchanged.

## Version 63: six zombies
- ZD.more = 5: three more at about (-8, 3.5), (8, 4) and (-3.5, 2.5) from the start, all within about 10 m of him and at least 3 m from each other; each a full body in the one machine world.
- Old auto-pause now watches every zombie (s.lw keyed by zombie; "one of them is hit" and so on; pausing stops all of them).
- Cost on this server: three 0.51-0.68 s of computing per game second, six 0.97-1.03 s (right at real time here).
- 90 s, seed 1: standing still he was bitten 8 times (all by one zombie) and bled out at about 50 s; strafing, 1 grab and 1 bite in 90 s, most of them falling often.
- Reference replay b8ac2622 unchanged. Screen 200.

## Version 64: fog of war off

Jeff asked to disable the fog of war for now. A Menu switch "Fog of war" now controls it, off by default and remembered on the device. With it off there is no dark layer, and every zombie, its map dot, its skull marker and the distance line show at all times. The code is kept whole. The rule that stands a fallen zombie up only when out of his view still uses his real sight cone, so the fog switch changes only what is drawn. Screens 201 (phone) and 202 (desktop).

## Version 65: Focus shot slow motion, strafing, containers and vehicles, held zombies

- Focus: a shot fired from the Focus panel keeps time at 0.12 (the panel's own rate, sound slowed with it) while the rifle comes onto the line, through every round of a burst, until no round of his is still in flight; then normal speed. Called shots use the same rate (0.2 before).
- Strafe: the left stick moves him without turning him. He keeps facing his last aim, or the way he faced. His legs are drawn (shuffle sideways, run backward), as before; the body is moved by ground grip as before.
- Two 20-foot containers (6.06 x 2.44 x 2.59 m, 2,200 kg), a van (5.0 x 2.0 x 2.1 m, 2,000 kg) and a car (4.5 x 1.8 x 1.45 m, 1,400 kg, body and cabin welded) as solid bodies with mass; they stop sight, rounds and bodies. Placement and friction 0.8 are my choices. Zombie spots: one in the open 8.5 m ahead, one behind each container, one behind the van, one behind the car, one far up the lane between the containers.
- Held zombies: each one is held by rule (not stepped, joints not solved) until it sees him, hears a sound he made (a crash elsewhere turns its head but does not wake it), smells him, is struck, or is touched by something moving. On waking by its senses it gets a route round the containers and vehicles (1 m route grid, half a metre to spare), is turned by rule to face the first leg while still held, then let go.
- Measured: computing per game second with six zombies 0.36-0.38 s while the others are held (was about 1.0 s). Four zombies woken by sound at 1 s, two seeds, 40 s: with the turn first they move off and round the cover but fell 5 and 6 times in all; without it they stood turning on the spot and never left (0 falls, 0 progress).
- Screens 203 (phone) and 204 (desktop).

## Version 66: grenade fix

Jeff: "when i throw grenade it doesn't explode until i switch weapons". Found at phone size with taps: with the grenade still in hand, the throw preview (run four times a second) simulated the live grenade's blast and its own, 300 fragments each, and ran out of room in the world (720 bodies), so it failed every frame and the rest of the frame (the explosion's flash and sound) was skipped. The grenade itself did go off on time in the game. Fixed three ways: room for 2,400 bodies in the yard, the throw preview runs 2 s (to where it lands, not through a blast), and a failed preview no longer stops the frame. Not reproduced: a grenade that truly waited for the swap; in every run here the fuse ran its 4.5 s.

## Version 67: larger map made from the seed, six zombies at random spots

Jeff: "let's go back to a larger map which we randomly generate and we also generate zombies randomly (like 6 again)". The yard is now 40 m square (was 20; my choice of size). Each seed lays it out (game.js yardLayout, YGEN): his start on the south side at a random x; toolbox near him; locker on the east wall and first aid cabinet on the west wall at random places along them; 4-6 containers, 1-2 vans, 2-3 cars, each turned along x or z, kept 1.6 m apart and 5 m clear of his start; the standing shelf, the food crate under its shelf and the brick wall placed at random. Six zombies: at least 11 m from him, 4 m apart, clear of everything, each with a route to him; the first three placed where something stands between it and him; facing random ways; held until they notice him. All counts and distances are my choices. The old main map's buildings, holdouts, Walker and walking groups are not brought back.

Measured (this server): six held, 0.2 s of computing per game second; all six awake 1.3 s per game second (slower than real time here). Seeds 47463, 62349, 27582: 3 of 6 zombies in his view from the start in each. Screens 205-207.

## Version 68: zombies go back to unaware

Jeff: "do zombies ever go back to an unalerted state? we need that". Before this, no: once woken a zombie went to where it last knew him and then cast across the wind for ever. Now each zombie is hunting (sensed him by sight, a sound he made, or smell within the last 2 s), searching (noticed him, nothing since; goes to where it last knew him, then casts across the wind), or unaware. After 25 s with nothing of him it gives up where it is and is unaware again; once its middle moves slower than 0.2 m/s it is held by rule as at the start (computing comes back: about 0.16 s per game second with all six held). One that is down and unaware lies where it is and is held once at rest; it is not stood up by rule. 2 s and 25 s are my guesses (game.js ZG). Status line: "Nearest: on its feet, unaware" and counts of hunting and searching; the top badge reads HUNTED, SEARCHED FOR or UNSEEN from the same states. Also fixed: in the browser all six read as noticed at the start (a sound check that counted "never heard" as heard). Screen 208.

## Version 70: wounds add up, three or four .45 rounds put it down

Besides the flesh a round's channel cuts, each round now tears flesh round the channel in proportion to the energy it leaves in the part: a part loses all its muscle at ZE joules (1200 J chest and belly, 900 J each limb part; my guesses, set so three or four .45 rounds to the body put it down). The muscle left in chest and belly now scales the hips and knees as well as the waist. It is not stood up by rule, does not right itself with its jets and does not leap once its trunk muscle is under 35% or a leg's is under 30% ("its body is too torn to carry it", "a leg is too torn to stand on"). The extra energy tear does not lower the load its joints take before tearing (tried; legs tore off by themselves while crawling and the body was flung across the yard). Hand grip raised from 250 N to 450 N, near a grown man's measured grip, so a downed one can haul itself to him by a hold and bite. Measure with `node src/hits.cjs <seed> <weapon> <part> <range>` and `node src/downed.cjs <seed> <weapon> <part> <range> <secs>`.

Measured (seeds 12345, 4242, 90211, 8 m and 4 m, struck rounds to down for good): .45 to the body 3-4 (5 of 6 runs; in one it fell after 2 and later shots missed it lying), .45 at the right leg 3-4; 5.56 2-4; .22 down only on a lucky spine cut (2-6) or a broken thigh, otherwise still not down after 3-8 struck. Downed, in 60 s it reached him and bit in 1 of 6 runs, grabbed in 2; the others crawled slowly or not at all.

## Version 71: why the frame rate drops with several zombies (measured, first fixes)

Measured in Node on the cloud machine (seed 12345, six zombies hunting, two shot down and crawling): the physics alone took 1.1 to 1.7 s of machine time per second of game time, so even this machine cannot keep the yard at real speed, and a phone is slower again. About 70% of that is the zombies' own joint and contact solver (four solver steps per game step), 14% was finding which bodies each zombie link might touch, and a zombie stood up again by rule adds its 480 settling steps in one game step (several seconds of work at once). Downed limbs move at 2.5 to 4 m/s most of the time while crawling, with spikes of 5 to 11 m/s.

Changed, with the same results (same hashes on seeds 12345 and 4242, same hit runs, quick tests unchanged): the bodies a zombie could touch are found once per step instead of once per link (about 18% less total time in the test run), and the page lets go of the steps a frame had no time for after 30 ms instead of running up to 40 catch-up steps in one frame, so when it falls behind, time runs slower instead of the page freezing. Not changed (would change how they move): fewer solver steps, simpler far-off zombies, the rule stand-up's 480 settling steps, the crawl's stroke speed.

## Version 72: firmer legs, and a stand-up that no longer moves the others

Measured first (tools/walk-test.cjs: one zombie, him 8 m away straight ahead or 60 degrees to its side, 40 s, seeds 12345, 4242, 777, 90211, 31337, 555): none of 12 runs reached him. In single support the standing leg sagged up to 12 cm, the walk's own height reflex cut its travel to nothing every step, and it toppled within a few seconds. The cause: the machine's gain law makes a joint's firmness proportional to its strength, so halving the strength for a person's build also halved how firmly each hip and knee is held.

Changed: once it stands settled, its hips and knees are held 5 times as firmly as that law gives, eased in over 1.5 s (ZD.legGain, ZD.legRamp). Strength is unchanged, so it still cannot push harder than a person. After it: 9 of 12 runs reach him, in 16 to 40 s (about 26 s on average). It still falls about once a run, most often in its first two seconds of walking: its hips reach their full strength during the machine's long single-support step (0.95 s) and it tips. After that fall the crawl usually carries it to him. Making the upright walk hold needs the step itself fitted to a person (shorter, quicker steps), not done yet.

Fixed: when a zombie was stood up by rule, its 480 settling steps also ran every other zombie forward 4 s in a single frame. A downed one could jump 0.6 m at 36 to 48 m/s, and could even start its jet self-righting while too torn to stand. The others are now held still during those steps. With that gone, a downed zombie's hands and feet move at a median of 0.3 to 1.9 m/s while crawling (feet fastest), with spikes to 11 to 13 m/s only in the moment it falls.

Tried and left out: a top turning speed for the arms (8 radians a second): the crawl closed far less ground (2 of 12 runs reached him).

New reference run recorded (seed 1718867504, hash de666bfa).

## Version 73: a scripted walk, with real physics on contact

While a zombie walks upright and nothing touches it, a walk cycle poses its body instead of the solver (src/game/zombie-walk.js, ZW). Its hips move toward its goal at 0.9 m/s, or straight at him while hunting within 4 m, and turn at up to 1.6 rad/s. Steps last 0.62 s, with both feet down for 18% of each. A foot that is down stays exactly where it was set (measured 0 mm of slide). The legs reach their feet through their own hinges, at angles worked out from where the hips and feet are; the body's pose is rebuilt from joint angles to within about 2 mm of the real body. The arms swing 0.18 rad. Its links are held out of the solver meanwhile, as an unaware zombie's are.

It goes to the real physics body, from the exact pose and speeds the cycle had, when: a round, blow or thrown thing strikes it (before the strike is worked out); any of its links touches anything but the ground (Rook, another zombie, a wall, a prop); or it comes within 1.2 m of him. It comes back into the cycle, eased in over 0.3 s, after standing steady on its own for 0.75 s: upright, slower than 0.35 m/s, unhurt in the legs, more than 1.7 m from him, and going somewhere. A held (unaware) zombie that notices him walks off in the cycle directly. Since walking is now faster than its crawl, ZD.walkV is 0.9 m/s, so a downed zombie that can stand tries to get up.

Measured (tools/walk-test.cjs, 6 seeds, him 8 m ahead or 60 degrees to the side): 10 of 12 runs reach him, in about 8 s (version 72: 9 of 12 in about 26 s, mostly crawling). The 2 misses: one walked into something and was handed to physics, then fell; one stood still with its goal out of reach (31337, 60 degrees). While walking, one zombie costs 70 to 160 ms of machine time per game second (version 72: 250 to 400). Once they are on him and on the ground, the cost is as before.

Shortfalls: after a handover while walking, the physics body usually falls within about 3 s, because coldsnap's balance cannot catch its walking speed. So a hit nearly always knocks it down, and it falls as it reaches him. In 1 of 3 test hits it stayed up and walked on 4 s later. A part can jump about 5 cm at handover (a foot meeting the ground). The head and the pack are posed rigid on the chest while walking. The walk does not climb steps or slopes beyond following the ground height; anything it meets hands it to physics. Real gun rounds were not fired in the Node test (the harness's rounds did not fly); the hit path was tested with the strike rule directly.

New reference run recorded (seed 184832932, hash 47f21fcd).

## Version 74: zombie voices

Generated in code, no recorded files, by the method of coldsnap's sound engine: a buzzing throat (sawtooth at the pitch, one at half the pitch, breath noise) shaped by three vowel formants (Peterson and Barney 1952), chopped slowly for growls (vocal fry) and fast (30 to 150 times a second, Arnal and others 2015) for screams, with a soft clipper for grit. Placed by distance (full within 2 m), air darkening, arrival delay at 343 m/s, and left or right on the screen. Each zombie has its own pitch, throat size, roughness and grit from the seed and its number by a separate hash, and screams or bellows.

When: moans when unaware (within 25 m); growls and shouts while searching; growls, shouts and close snarls while hunting; effort grunts while down or crawling; on noticing him, a scream or bellow if it is within 5 m or out of his sight (the surprise), else a snarl; pain on a wound or torn limb; a snarl on a grab; a growl and tooth click on a bite; a shriek on the lunge; a rattle on a head kill. At most 6 voices at once. The page only reads the game's state; play is unchanged (tools/same-play.cjs identical before and after). Soundboard: open the page with ?sounds=1. Every pitch, length, level and timing is a design choice, and none was heard by the builder.

## Version 75: no freeze when a zombie is stood up, a grenade you can follow, and a bigger blast

- Freezes. A zombie stood up by rule (out of his sight, after lying long enough) settled on its feet in 480 of its own steps inside one game step: 60 to 95 ms on the test machine, likely a third to half a second on a phone. The settling now runs 40 steps in each of the next 12 game steps (about 5 ms each). While it settles the others are held during its steps and it is held during theirs, as before.
- A game step that throws an error now stops the game with a message on screen (the error, seed and step), instead of a silent freeze.
- The grenade blast step itself takes about 40 ms on the test machine (300 fragments made and stepped at once). Not changed.
- The thrown grenade is drawn with a ring of the same size on screen at any zoom, a trail, a line down to the ground while in the air, and on the ground a red warning disc with the fuse left as a shrinking arc that pulses faster near the end.
- The blast looks bigger (drawn only): a white core flash, a larger fireball, sparks, snow and earth thrown out and falling back, a dark smoke column lasting several seconds, a shock ring over the ground, a full-screen flash and harder shake the closer he is, and a sharp crack before a longer boom. Counts, sizes and colours are my choices.
- Measured, not changed: the blast wave pushes a zombie 1.5 m away by roughly 0.2 m/s across its whole body, about what a real hand grenade's wave does to a person; the harm comes from fragments: 7 to 11 hits at 1.5 m, 3 to 4 at 3 m, 0 or 1 at 5 m (seeds 12345, 4242, 777). It fell in 1 of 3 runs at 1.5 m and none farther; none were killed, since only a brain wound kills one.

## Version 76: the joint solver does the same work faster

- With three zombies down and flailing near him the game needed about 400 ms of work per second of game time on the test machine (seed 12345, four zombies), so a phone fell behind real time. 60% was the joint solver.
- Each joint's effective masses are now worked out once per tick instead of in every one of its 20+ passes, and the joint locks are written out as plain arithmetic instead of calls to small vector helpers. Same operations in the same order: play is bit for bit the same (tools/same-play.cjs identical line for line before and after, reference run hash unchanged). The downed case dropped from about 400 to about 300 ms per game second.
- Tried and not used: fewer solver passes for downed bodies. At 8 passes instead of 20 the crawl stopped working (on two of three seeds it crawled away from him instead of toward him).

## Version 76b: zombie voices, second pass

Jeff: "pretty unrefined and happen too often". Rebuilt: a glottal pulse source falling 12 dB per octave instead of a sawtooth; tremor, jitter and shimmer; vocal fry as separate uneven pulses; roughness as an uneven flutter; cracks in screams and yelps; half-pitch patches that come and go; a gasp before screams, bellows and the lunge, breath under every voice and air out after; a wet gurgle; four formants in a row gliding through two or three vowels; a short outdoor echo. Every sound is drawn fresh each time. Far less often: idle sounds only from the two nearest zombies, at least 4 to 8 s apart across the yard, and per zombie every 20 to 45 s unaware (within 15 m), 9 to 20 s searching, 7 to 15 s hunting (4 to 9 s within 4 m), 5 to 10 s crawling; one surprise per 2.5 s. In a 40 s headless run with six zombies, 8 sounds played (version 74: 53). Levels balanced by rendering each sound offline. Not heard by the builder.

## Version 77: zombies die from their wounds, and dead bodies rest

- Before, only a brain shot killed a zombie; any other wound left it crawling. Measured in the page with real bursts: rifle rounds did land on walking and downed zombies, they just never died.
- Death from wounds: the energy every round leaves in it is added up (head, chest and belly in full, arms and legs at half). At 1000 joules it dies, as from a brain shot. A 5.56 through the chest leaves about 1500 J, a .45 that stops in the chest about 460 J, a graze far less. My number, set so about two rifle rounds or about four .45 rounds through the body kill.
- Measured in the page (trigger held, reticle on it, seeds 12345, 4242, 31337): rifle at 8 m on a walking zombie killed after 6 to 9 rounds fired (1 or 2 striking); rifle at 5 m on a downed one, 3 to 15 fired (3 to 6 striking). The .45 at 8 m, walking, 3 to 5 fired; at 5 m, downed, 5 to 6 fired (3 to 7 striking).
- A dead body: every muscle and jet is off for good. It falls and settles under real physics and, once every part has moved under 0.2 m/s for a second (or under 0.6 m/s after 5 s), it is held where it lies, solid but not stepped or solved, so it costs nothing. Measured: at rest 3 to 6 s after death. A round striking it, a grenade blast within 8 m, another zombie or a moving thing touching it wakes it into full physics; it rests again once still. A round into a dead body pushes it but does no more wounding.

## Version 76: the static under the voices

Jeff: "i love the sounds but there's this soft static in background ... while zombie makes the sound". Two layers were noise heard as static: the breath went through the mouth's resonance boosts whole (they lift the vowel's bands but pass all the rest), and the gurgle was 8 to 25 ms bursts of noise, which is the crackle of a bad radio. Now the breath passes only through the throat's three resonances (band-pass) under 2.8 kHz, and the gurgle is bubbles: short rising sines that die away in hundredths of a second (Minnaert's ringing bubble). The echo is shorter and darker and sent less. High-frequency energy against the whole sound, rendered offline: moan, growl, effort and death about 20 to 25 dB lower, snarl and bite about 10 dB, bellow about 5; scream, yelp and lunge unchanged (there the highs are the voice itself). Loudness unchanged. Same-play identical. Not heard by the builder.

## Version 78: grenades kill

- 1200 fragments per grenade instead of 300 (my number). Only the fragments whose straight line passes near a moving body within 20 m (any zombie part, Rook, a loose prop) are made and flown as real rounds; the rest would only strike ground or walls and are dropped. At most 300 are made per blast, so the blast frame costs about what it did (190 ms in the worst Node step with one zombie near, as before).
- Fragment energy left in a zombie counts toward death from wounds like a round's. Measured (grenade set off beside a standing zombie, seeds 12345, 4242, 777): at 1.5 m 14 to 24 fragments, dead 3 of 3; at 3 m 5 to 11, dead 2 of 3; at 5 m 0 or 1, none dead; at 8 m none.
- Not done: harm from the blast wave itself at close range. Rook took no fragments in the same test at 2 to 8 m, before and after this change; to look into.

## Version 79: hit zombies walk on, and stop before reaching him

- Why they stayed down: one .45 in the chest takes its legs' strength to 0.6 each way (the trunk's wound weakens the hips and knees), and the scripted walk refused any zombie under 0.9, so after any hit it stayed in the physics body for good, and mostly fell. And it was handed over at 1.2 m from him still walking at full speed, then sank and fell.
- Now the walk takes it back when its weakest leg joint keeps at least half its strength (ZW.legMin 0.5), at a speed scaled by that strength, and while still moving at up to 1 m/s if upright and steady for 0.75 s. Near him it slows over the last 0.6 m to a stop 0.95 m away; it is handed to physics standing still, or on touching him.
- Measured with real .45 rounds (tools/hit-walk.cjs, 3 body shots, seeds 12345, 4242, 2024, 555, 31337, 8080): went back to the walk after a hit in 6 of 6 (before: 0 of 6); fell on reaching him 2 of 6 (before: every run that reached him, 7 of 7). Arriving with no shots (6 seeds): fell 0 of 6 within 5 s (before: 3 of 6).

## Version 84: things to find, make, set and read, and twelve zombies

Asked for: "more zombies and more content ... basic crafting, research, looting, ui, and ui for interaction", then "improvised zombie traps should be in the game as well". The new rules are in `src/game/craft.js`, the screens in `src/app/craft-ui.js`. Every count, weight, time and strength here is the builder's choice.

- Finds: a workbench, two duffel bags, a pallet, two oil drums and a rubbish bin are set down from their own seeded stream, after everything else, so the rest of the yard is where it was. Cars and vans can be searched from beside them. Each place draws from its own table (the bench holds tools, nails, tape, wire; the pallet planks; the bin cans and bottles; drums fuel). The dead carry what they did in life (medic, guard, yard hand, cook, hunter, nobody). About a third of things are tucked away: each search turns each one up by a draw against Scavenging (63% at 50), and each further search of the same place is worth half the one before.
- New things: nine materials (rags, duct tape, wire, nails, plank, tin cans, cord, spirits, scrap metal), a hammer and pliers that wear, three things to read. They ride on the belt and take no pack slot.
- The USE card: above the left stick, what is in reach, what USE does to it, the tool, the skill, the chance and how far it is heard; the USE button takes the action's name. A locked locker with no crowbar says what it needs. Work in hand shows there as a bar.
- MAKE (a tab in the inventory): bandages from rags, taping a split handle, a spiked board; and, once read about, clean dressings, straightening the crowbar at the bench, a tripwire from wire or cord, a can rattle. Each shows what it needs in green or red, its skill, its time (the skill shortens it) and its noise. He stands still while he works and time runs; walking off or being hurt stops it and nothing is used.
- NOTES (a tab): things to read (15 to 20 s each, standing still) teach recipes and raise a skill. Cutting open a dead zombie with a blade: the first shows, beside the nearest zombie, how many joules more finish it; the second raises Medicine by 10. What is learned lasts for the yard he is in. This is the builder's reading of "research".
- Traps are real bodies. The tripwire is two stakes 2.4 m apart and a line at shin height; a shin that meets it is stopped by the solver like any other contact. The push on the line is measured over 0.05 s; past what the stakes hold (1800 N scaled by Brawn; 1476 N for him) or the line holds (wire 2500 N, cord 1000 N) it tears out. The spiked board is a loose 2.5 kg plank; a part pressing down with more than 300 N goes onto a 6 cm nail and the wound is worked out by the knife code with the work its weight does sinking that far. The can rattle sounds every 1.5 s to 2.5 m per m/s of wind (nothing under 2 m/s), and the dead go to the sound.
- Measured (tools/trap-test.cjs, a zombie walking 8 m to him, trap 3 m in front of him; seeds 12345, 4242, 2024, 555, 31337, 8080): no trap, it reaches him in 7.6 to 8.7 s. Tripwire: 5 of 5 that walked into it fell, and reached him 3 to 12 s later than with no trap; peak push 1247 to 2990 N, so the wire tore out in 4 of 5. Spiked board (0.9 m wide): 3 of 6 stepped on it, each took a nail in a foot, 2 of 3 fell over the board, reaching him 4 to 6 s later. The nail wounds did not weaken their legs: a 4 mm nail cuts little muscle and they feel nothing.
- Twelve zombies instead of six. A zombie held at rest is no longer tried against other bodies at rest or against fixed or sleeping things (added to the other thread's body boxes): play numbers identical (tools/same-play.cjs). Work per game second in Node here, nobody fighting: twelve zombies 25 ms with all at rest, 45 to 57 ms with one or two walking; six zombies took 64 to 73 ms before these changes.
- Not done or weak: traps do not hurt him and his own tripwire blocks him like a low wall; nothing can be picked up again once set; no fire recipes (they wait on fuel fire); no pit, snare or dropped weight; scrap metal has no use yet; learning does not carry to the next yard; set traps are small on screen; starting a yard takes about twice as long (1.5 s in Node here, was 0.8 s).

## Version 85: traps worth setting, fire in a bottle, and traps that do not take sides

Second round on the same ask. Every count, weight, time and strength here is my choice unless it says otherwise.

- A mistake of mine in version 84, found and fixed: the tripwire's line and the spiked board lay along the way he faced, not across it (the stakes stood across, the line ran between him and them). The 5 of 5 falls measured then were zombies tripping on a line lying end-on to them. Laid across, as now: staked wire, touched 5 of 5, fell 3 of 5, tore out 5 of 5 (peaks 1557 to 2263 N against a 1476 N hold); with both ends tied off (2500 N), fell 4 of 5, held 2 of 5.
- Tying off: a wire end with a wall, a container, a vehicle or another thing over 100 kg within 2.6 m along its line is tied to that and needs no stake. Both ends tied, it holds what the line holds and needs no hammer. The MAKE screen says what each end would be fixed to from where he stands.
- Spiked boards: two planks and sixteen nails now, 30 cm of nails to cross, 8 cm standing. One plank laid across was stepped over 6 times of 6. Two: trodden on 3 of 6, one fall, 2 to 3.5 s later reaching him. A nail does not weaken a leg (4 mm of steel cuts little muscle), and the dead feel nothing.
- Jaw trap (the use for scrap metal): 3 scrap and 1 wire, hammered out at the bench once the workshop manual is read. 60 N on the pan lets go two jaws sharing 160 J; each strikes the leg from its own side as a blunt blow through the same code as a pipe. Trodden on 5 of 8 walks (it is 32 cm wide); all 5 fell, shin broken in at least 2 and cracked in the rest, 2 to 5 s later reaching him, one never did in 40 s. The jaws do not stay shut round the leg and nothing chains it down.
- Petrol: found as litres in drums, cars and vans. A petrol bomb is 1 litre of petrol, a rag and a bottle; SWAP brings it to hand after the grenade and the right stick throws it. Where it breaks it leaves the same film a holed tank leaves (vehicles.js), alight; anyone within 1.1 m, him included, takes 0.12 litres on their clothes and burns: the fuel fire's own dose at flame heat, until the fuel and then the cloth (12 s) are gone. A splashed zombie was finished in about 10 s, 3 of 3; thrown at 5.5 m it still reached him burning in all 3. He rolls it out by going prone. Two litres can be poured (MAKE, 4 s) and wait for a flame: a bomb, a grenade, fire beside it, or a burning body walking in.
- Found while doing this: the fuel fire read the dead's positions at the other machine's scale (1.8 times too far from the yard's middle), so heat by distance fell on the wrong places. tick.js now sets the dead's scale round it.
- Him and his traps: he has no legs in the engine, so a footfall is counted every 0.7 m he walks, under his middle. One on the boards puts a nail in that foot (8 points, bleeding); one on the pan shuts the jaws on that leg (30 points, bleeding). A wire crossed under 1.6 m/s he steps over; faster, the line takes his weight stopped in 0.05 s (6443 N at a 4.3 m/s run, which tears any of them out), and he goes down prone with a bruised arm. That fall is a rule, not a simulated one.
- Lifting: USE beside a trap of his own lifts it back into the kit in half its setting time, bare hands, silent; a sprung jaw trap is reset the same way.
- Seeing them: each trap carries red rag, the line is drawn 2 cm thick with rags along it, and within 16 m each has its name over it. Unlit petrol on the ground is named too.
- Also: cord from rags, scrap from tin cans; more scrap in the bench, cars and vans.
- Not done: snare, dropped weight; a board that pins the foot; a trap that holds a leg; burning bodies are drawn as flames at their middle, not on each limb; the yard's start (1.2 to 1.6 s in Node, about 1 s of it the twelve settling on their feet together) is unchanged, because shortening the settle changes how they stand.
- Checks: same-play identical before and after; quick tests 34 of 35 as before. `tools/trap-test.cjs <seed> jaw`, and `TIED=1` for a tied wire.

## Version 86: a purple line round what he can use, and its name

Asked for: "let's make it more obvious that certain items can be interacted with. maybe have a purple outline around the thing we can interact with and write what the object is."

- Every thing USE can act on is outlined in purple: places to search, lockers, the cabinet, vehicles, the truly dead, and traps of his own. The line is the outline of the thing's own boxes as the camera sees them (for a body, of its parts), so it follows the thing when it moves. Code: `usables` in `src/game/craft.js`, `useMarks` in `src/app/labels.js`.
- My choices: everything usable within 14 m is outlined; its name is written within 7 m; the one USE would act on now gets a thicker, brighter line and its name on a purple plate. A place searched and found empty loses its outline. Trap names moved into this (they were yellow).
- Not done: the outline is the outline of boxes, not of the drawn shape, so it stands a little off round things like the workbench; names of things close together can overlap; an outline is not hidden where another thing stands in front of it.

## Version 87: a search opens in half a second

Reported: "this duffel bag i'm point at takes a long time to load". A search (and a bandage, and medicine) ran until every body in the yard lay still and every zombie had stopped, capped at 900 steps. Measured over 16 places in two yards: 1.6 to 15 s before the screen came up, the duffel bags 1.6 to 8.5 s. They now last 30 steps (half a second, my number) and end on time like a slice of running time; whatever still moves carries on afterwards. Measured after: 30 steps for all 16, with the dead out of play and with them hunting. Pry and lift are unchanged (they last as long as the force is applied).

## Version 88: outlines only up close, grey once emptied

Asked for: "don't highlight stuff until we're closer to it. once everything is looted we can change the color of the outline". Outlines and names now appear within 3.5 m of a thing's near side (was 14 m; my number). A place searched right through and emptied keeps an outline, dashed dark grey, and its name reads EMPTY (my colour). I read "everything is looted" as each thing once it is empty, not the whole yard.

## Version 89: a clotting spray and a life bar

Asked for: "i keep dying fast from blood loss. need a healing or clotting spray and a life bar".

- What it was: he can lose 2 of his 5 litres. A bite bleeds 0.6 litres a minute, so one bite untreated kills in 3 min 20 s, two in 1 min 40 s, three in 67 s. He came into the yard with nothing to stop bleeding (bandages only from the cabinet behind glass, or made from rags with a blade), a bandage treats one wound and fails a third of the time, and until version 87 bandaging itself could hang for up to 15 s. Bleed rates are not changed here.
- Clotting spray (`applySpray` in `src/game/craft.js`, command `['H']`): one press of USE while bleeding sprays every open wound at once, at once. Each wound falls to 20% of its bleeding, less 0.15% per point of Medicine (his 35: to about 15%), and closes if under 0.03 litres a minute. Two bites: 1.2 down to 0.2 litres a minute, 1 min 40 s becomes over 11 min. A sprayed wound gains nothing from more spray; a bandage finishes it. He starts with one can of three sprays; more on medics, in duffel bags and in cars. It is found, not made. All numbers mine.
- USE while bleeding now has its card: the spray or the bandage, how many wounds, litres a minute and the time that leaves him.
- Life bar: in the yard the three hearts in the top bar are a bar. Its length is what he has left: blood between dead and full, or his head or chest if either is worse. While he bleeds it pulses and shows the time left at the present rate. `lifeInfo` in craft.js.
- Not done: nothing gives blood back (food, rest, a drip); the bar's time is redrawn when the top bar is, not every second.

## Version 90: things already rigged in the yard

Asked for: "ways to kill zombies using the physics engine. like dropping something heavy on them, or rolling something over them, or swinging a weight into them", and "some of these could already be setup. i don't want to set them up. like zombies are standing under a suspended load and i use knife to slice rope."

- Two or three rigs stand in each yard, drawn from the seed in their own stream after everything else, each built over one of the dead where it stands (never the nearest one). Code: `src/game/rigs.js`; drawn in `scene.js` (`e.t === 'rig'`).
- The suspended load: a steel frame 5 m high, and under its beam a pallet of bricks (780 kg) or a concrete block (920 kg) with its underside 3.1 m up, on a rope that runs over a block and down a post to a cleat at 1.1 m, marked with a red rag.
- The hanging weight: a 6 m frame, a 480 kg drum of concrete on a 4.6 m chain, drawn back 72 degrees and held by a tie rope through a ring on a third post, down to a cleat. Let go, it passes the bottom at 8 m/s and keeps swinging.
- Using one: within 3.5 m the cleat has the purple outline and the name (Hoist rope, Tie rope). At the cleat the card says CUT IT and the USE button reads CUT: a knife takes 1.4 s at his Hand weapons 60, a hatchet 0.5 s; moving off stops it. Command `['X']`.
- The rope is the solver's own point lock between frame and load, breaking at 30,000 N (a 14 mm polyester rope; my number). The load falls or swings as a body; it meets the dead in their own world, both ways, so what it lands on slows it.
- What it does to them: each step, for each part it presses, the energy lost there is half the solver's push times the speed the two closed at. One meeting of load and part is one blunt blow of that energy through the same code as a pipe (`zBlow`, which now takes the energy as given and leaves the push to the solver), and it counts toward death from wounds as a round's does. A part caught between load and ground takes whatever the load has left.
- Measured, six yards, 16 rigs (`node tools/rig-test.cjs <seed>`): the dropped load killed the zombie under it 8 times of 8 (4,900 to 11,300 J handed over). The swinging drum killed 0 of 8: it handed over 900 to 2,000 J, short of the 2,000 J that kills, and left every one unable to stand (legs torn off, trunk torn). A free body struck once at 8 m/s cannot take more than about 2,100 J from the blow; what it loses hitting the ground afterwards is not counted anywhere in the game.
- A round on the rope: its straight path that step against the rope's line; it cuts the share of the rope's cross-section its own width covers, the rope keeps that much less strength there, and it parts when what is left is under the load's pull. With the aim set down on the cleat the shot is laid on the rope there. Measured (`node tools/rope-shot.cjs <seed> <range> <shots> <slot>`): the .45 from 3 m parted the tie rope at round 7 and round 10 and did not part the hoist rope in 40; from 6 m and 10 m no rope parted in 40 rounds with either gun. A 5.56 round is narrower than half the rope and cannot part it alone.
- Cost: nothing measurable while they hang (0.49 ms a step with and without, twelve unaware). The posts are on the route map so the dead walk round them; in one of two yards one zombie still brushed something and went over to physics.
- Not done or left simple: the frames are fixed and cannot be brought down; a load is one solid block; a load hangs as if on a stiff link, so it does not turn on its hook; the cut rope is not drawn; a chain cannot be cut or shot; no rolling load, vehicle on a slope or plank launcher yet; Rook under a load is hurt only by the main world's general rule for impacts, not followed part by part; the many small blows fill the message line; landing has only the general impact sound.
- Checks: quick tests 34 of 35, the same one failing as before. Test scripts move him with the gun in his hands (it is its own body).

## Version 91: a mortared brick wall that can be shoved over onto the dead

Asked for: "it'd be cool to knock over a wall of bricks like in coldsnap and that wall crushes the zombies. like all buildings should be destructible". This version is the wall. Other buildings are not done.

- The yard's knee-high stack of 56 loose bricks is gone. In its place stands a mortared wall 2.47 m long and 1.8 m high, one brick thick: 276 bricks of 215 x 65 x 102.5 mm with 10 mm joints, 748 kg. Two of the twelve dead stand 0.75 m behind it, on the side away from where he starts. `src/game/masonry.js`, placed by `src/game/yard-layout.js`.
- Method, from coldsnap: separate pieces held by joints that let go past a set force, asleep until disturbed. The engine (`src/core.js`, MORTAR JOINTS) gained a mortar joint: it carries on from the push it held last step (kept through sleep), it is broken only by being pulled apart or slid (being pressed never breaks it, and a pressed joint resists sliding by friction as well), and its drift is taken out each step. Older joints are untouched.
- While its mortar is whole the wall is one body, bonded to the ground under each bottom brick by two mortar joints, one at each face. It becomes its 276 bricks, each mortared to its neighbours and each with the speed it had in the slab, when it strikes the ground hard enough to shear along a bed, or when a blast bursts within 1 m. Reason: 276 separately solved bricks standing bent 26 cm at the top under a 430 N hand push with no joint broken, which a mortared wall does not do.
- Mortar bond 0.05 MPa (my number: lime mortar weathered almost to sand; sound mortar holds 0.1 to 0.5). A wall this tall and thin with mortar this weak is unsafe, which is the point of it.
- SHOVE on the USE card when he stands within 1.1 m of it: bare hands, Brawn. The force is what his boots hold on the ground, 365 to 456 N at Brawn 55 by a seeded draw, put on the wall at shoulder height for 1.5 s with the same force back into him. Command `['V']`.
- What falling masonry does to a zombie: the work each piece does on each part it lands on (the solver's push at the contact times half the closing speed), gathered over one arrival and worked out as one blunt wound through the same flesh and bone code as a thrown brick. That energy counts toward death from wounds (2000 J), as rounds do. `wallTouch`.
- Measured, `node tools/wall-test.cjs <seed> shove` over seeds 5, 6, 7, 8, 99, 4242, 12345, 31337: the wall went over every time; of the 16 dead behind it 13 ended with a leg torn off and unable to stand, 1 was killed outright (4874 J), 2 were hurt less and stood again. It takes between 1.5 and 6.5 s from the shove to the wall lying on the ground: when it lands on them it is held up by them until they give way.
- Cost, Node on this machine: standing, nothing (one sleeping body). The step in which it becomes bricks, about 20 ms. Then 3 to 5 ms a step in the main world while the bricks are moving, falling to 0.3 ms as they come to rest. Most of the time after a fall is the two zombies' own physics as they struggle under it. Phone frame rate not measured.
- Grenades: at 1.5 m and 3 m a burst cracks the mortar at the foot (22 and 18 of its 22 bottom joints) and the wall stays up. At 0.5 m the wall becomes bricks; what is left standing sags and comes down in place over the next five seconds or so. That slow collapse is the solver's softness with weak mortar, not something a real wall does.
- Not done: zombies or he walking into it do not bring it down in testing, not measured further; rounds do nothing to it; the yard's outer wall, the containers, vehicles and everything else are as they were; no second wall; the rubble does not slow walkers by any rule, only by being in the way.
- Quick tests 34 of 35, the same long-standing failure. Tools: `tools/wall-test.cjs` (stand, shove, grenade, cost), `tools/wallshot.cjs` (pictures).

## Version 92: an engine to drop, no swinging drum, and coming up behind them

Reported: "i can't sneak up on anyone. maybe remove the barrel trap for now and let's work on dropping an engine on some zombies or rolling some logs into them. that will require having some hills and valleys like in coldsnap".

- Why he could not come up on one: a zombie saw all round itself, to 10 m standing (8 m crouched, 5.5 m prone), whichever way it faced; and at a 5 m/s wind his smell crossed the threshold 15 m and more downwind, so of twelve some always had him.
- Now its eyes face forward as his do: it sees him only inside 120 degrees about the way its body faces, or within 1.2 m all round (`ZSEE` in `wind-scent.js`, the same numbers as his own sight). The smell threshold is three times higher (`SCENT.thr` 0.15, was 0.05), which is about 6 m downwind in a 5 m/s wind. Distances seen, noise of running (heard to 7 m above 2 m/s upright) and everything else are as they were. Both numbers mine.
- The swinging drum is not set out. Its code stays in `rigs.js`.
- Every rig is a hung load now, two or three a yard: the first is always a truck engine, 560 kg (my number), then a pallet of bricks or a concrete block, then another engine. Over four yards the engine killed the zombie under it 6 times of 6 (4,000 to 6,500 J handed over).
- Not done: one zombie stands under each load, not several; nothing shows which way a zombie faces beyond its drawn body, nor where his smell is going; hills, valleys and rolling logs are not started (the yard's ground is one flat plane in both worlds, and the engine has no round bar shape to roll).

## Version 93: a ruined brick shed, a burst that pushes walls, and rubble that lies still

Asked for: "A small brick building" (chosen when asked what to make destructible next), and "bricks and bodies are still spinning after a grenade blew up. grenade should do more damage i think".

- Walls can be any length and height and run any of the four compass ways (`wallBuild(g, ent, x, z, { n, courses, ax, az })`, `wallAt`, `wallOf` in `src/game/masonry.js`). The yard's layout lists them in `L.walls`.
- The ruin (`RUIN` in `src/game/yard-layout.js`): what is left of a brick shed, on a 4.2 m plot, turned one of four ways by the seed. A back wall 2.47 m long and 1.8 m high (748 kg) and two side walls 2.0 m long, 1.65 m (561 kg) and 1.35 m (459 kg) high. The corners are gone: each wall stands on its own, 11 cm from the next, so each can be shoved over, inward from outside or outward from inside. Two of the dead stand inside. It has no roof and no front. It is not yet a whole building: walls tied at their corners and a roof are not made.
- The spinning, found: a burst within 1 m of a wall used to turn it into its 276 bricks where it stood. That standing lattice is the thing the solver cannot hold (version 91 notes), so it sagged and churned for five to six seconds, bricks inside it turning at up to 20 radians a second. Second cause: mortar joints jammed open in a heap of rubble went on hauling at their bricks, so a heap twitched and stayed awake past twenty seconds.
- Now a burst leaves a standing wall in one piece and pushes it: the face turned to the burst is taken in 20 cm patches, each given the burst's push at its own distance (the same 60 Pa s at 1 m falling off as distance to the 1.6 that pushes everything else), doubled where the wave meets the face square on and falling with the square of the slant. Nothing between the burst and a patch is looked for. Measured, seed 7, the long wall (748 kg): a grenade at 0.5, 1, 1.5 and 3 m breaks every mortar joint at its foot and rocks it 0.1 to 0.4 degrees; it stays up (it goes over at 3.3). The ruin's lighter side walls, 0.9 m from a burst, went over.
- Mortar now cracks through when its two faces stand more than 2 mm apart (`MORTAR_GAP` in `src/core.js`; my number), as well as when the pull or slide on it is too much. A wall that lands hard now mostly lands as loose bricks. After a burst on a fallen wall nothing turned faster than 1 radian a second after the first half second.
- Shove, the long wall, seeds 5, 6, 7, 8, 99, 4242, 12345, 31337: over 8 times of 8; all 16 dead behind it ended unable to stand (a leg torn off or too torn), 2 of them killed.
- The yard may hold 6,400 joints (was 2,400): four walls as bricks need about 5,200. With 2,400 the game stopped with "joint capacity" when a second wall broke up.
- Not done or left simple: a burst no longer blows a hole in a wall, it moves the whole wall or does not; a grenade does not bring the long wall down; bricks lying on a zombie that is still moving stay awake with it; when zombies inside lean on a wall he is shoving, the report can say it held and the wall go over a moment later; the report of joules "into it" counts work done on a torn-off limb too; rounds still do nothing to a wall; the wall falling on him is untested; phone frame rate unmeasured.
- Quick tests 34 of 35, the same long-standing failure. `tools/wall-test.cjs` takes `WALL=1..3` (the ruin's walls) and `SIDE=-1` (push from the other face).

## Version 94: a hill, and logs to roll down it

Asked for: "let's work on dropping an engine on some zombies or rolling some logs into them. that will require having some hills and valleys like in coldsnap".

- One hill a yard (`game/hills.js`), placed by the layout from its own seeded stream once everything else has its place: a mound with flat faces, a level top, a long front slope of about 16 degrees, a back slope of about 30 and sides of 36 to 40. Three sizes are tried, biggest first: 2.3 m high with an 8 m front slope, 1.7 m with 6 m, 1.45 m with 5 m. Over 20 yards one had no room for any.
- The ground's height is one function, `hillAt` in `walker.js`. The zombies' world reads it for their feet (as coldsnap's walkers read their field). In the main world the same faces are boxes of earth (kind `K.HILL`), so Rook, rounds, grenades and logs rest on the same ground, and it stops sight and rounds. Where two slopes meet (the four corner pieces) the ground is metre squares with steps of a few centimetres between them.
- Those of the dead whose places the hill covers, and enough others to make two, are moved to the foot of the front slope. Everything else in the yard stands where it stood.
- The log pile: three logs 0.8 m through and 3.2 or 4 m long (green pine at 800 kg a cubic metre: 1,290 or 1,610 kg each) lie across the top of the front slope. One rope is hitched round the lowest and runs under the others to a stake near the top; it is a point lock of the solver's, as a hoist's rope is. Cut it at the stake with the knife or hatchet (`Log rope`, CUT), or shoot it there.
- A log is a row of balls welded stiff, because the engine's only round shape is the ball. It rolls 7% quicker than a true log would.
- A chock timber below the logs was tried first. Its grip on the earth held the pile with no rope at all, so it was taken out.
- Crushing (`RIGC.crush` in `rigs.js`, for every rig): a part with a load lying on it now gives way where the push on it has stayed above what it bears for four steps of the zombies' world. The load sinks 0.4 of the part's thickness and the work is that distance times the push, never more than the load's own weight. What each part bears is my number from memory of published tests; the 0.4 is a guess.
- A part held by rule (one standing unaware, or in the scripted walk) used to meet a load as a fixed thing for one step. What that step did to the load is now undone and the two meet for real from the next.
- Rook on a slope (`hillSlope`, used in `stickStep`): his feet hold him against the pull down the slope, and what grip is left is what he has to speed up with; uphill he is slower by the climb (my number). He climbs the front and the back; the sides are too steep to walk up, though a run at them gets him some way.
- `core.js`: groups 852 to 899 meet each other but not group 851 (the zombies' parts), so the logs touch each other in the main world and the dead only in the zombies' world.
- Measured over 12 yards before the ruin was merged in (`tools/log-test.cjs <seed>`): the logs reach 4.2 m/s at the foot of the biggest hill, 3.3 m/s on the middle one. Of 26 zombies the logs reached, 13 died; most of the rest lost a leg or could not stand. On the two biggest hills 4 of 5 died. Standing by costs 0.04 ms a step; while the logs roll a step takes 3 to 5 ms, the worst 20 to 50 ms.
- Not done, or done differently: this is one mound, not rolling ground across the whole yard with valleys. The hill is drawn as its flat boxes, with the squares showing on the corners. The aim reticle and the ring under Rook are still drawn on the flat floor, so they are hidden under the hill. Zombies' routes do not know the hill: one that goes over a side slope can fall. No one stands on the hill at the start. No teeter-totter, no vehicle on a slope.


## Version 95: a whole brick shed and a demolition charge

Asked for: "A small brick building", then, asked how he should bring a whole building down, "Set a charge against a wall".

- The ruin of version 93 is replaced by a whole shed (`SHED` in `src/game/yard-layout.js`, `shedBuild` in `src/game/masonry.js`): a back wall 3.37 m long (1,021 kg), two side walls 2.47 m (748 kg each) and two front walls 0.89 m either side of a 1.36 m doorway, all 1.8 m high, one brick thick. Each wall is one body while its mortar holds, as before. At each of the four corners the two walls are mortared to each other by six mortar joints up the height. Five bare rafters (100 x 50 mm softwood, 3.5 m, 8.75 kg each, each its own body) lie across the side walls; there is no sheeting, so what is inside can be seen from above. Two of the dead stand inside. The shed faces one of four ways by the seed.
- The demolition charge (`CHARGE`): a bare charge holding eight grenades' filling (my number), no fragments. He starts with one and a workbench may hold another. At a shed wall with one in his kit the USE card reads SET CHARGE (Demolition charge, Mechanics): 8 s to set at Mechanics 0, 3 s at 100, 6 s at his 40. It then lies at the foot of the wall as a body for 10 s and bursts where it lies. The burst is the grenade's burst code with the distance scaled by the cube root of eight (`grenBlast(..., big)`), so its push, pressure and reach all follow from the grenade's numbers.
- A burst right against a wall: where the burst's pressure at the nearest point of the face is 2,500 kPa or more (`MORTAR.shatter`, my number: within 0.5 m of a grenade, 1 m of the charge) the wall meets the burst as its bricks, and every brick lying inside that pressure has no mortar left. Further off the wall is pushed as one body, as in version 93.
- Measured, `node tools/charge-test.cjs <seed> <wall>`, he 12 m off: seed 7 back wall: it became its 372 bricks and came down, the other four stood; inside, one could no longer stand, one could. Seed 7 side wall: it and the front wall beside it came down (276 and 108 bricks); one inside lost a leg, one unhurt. Seed 12345 other side wall: the same two came down; one lost a leg. An earlier run of the back wall destroyed one's head. With 20 grenades' filling three walls came down, with 40 all five and one of the two inside died. So the charge as built opens one side of the shed and maims; it does not bring the whole shed down on them.
- Cost: nothing while it stands. Up to 25 ms in the step of the burst; 3 to 10 ms a step eight seconds later, mostly bricks lying on parts of the dead that still move.
- Found on the way, and changed for every wall: (1) in the yard's world a zombie's parts are fixed things, so a wall leaning on a zombie was held up by something nothing can move, and a zombie pressing on a wall that was awake shoved it aside with no limit (two of them walked the first shed's walls over). Masonry now leaves meeting the dead to the zombies' own world, where each pushes the other with its real weight (`shun` in `src/core.js`, `ZGRP` in masonry.js). Two of the dead pressing on the shed's back wall for 20 s to reach him no longer move it. (2) Each of the dead takes a pace of 0.59 to 0.70 m the way it faces as it finds its feet, so those meant to stand behind the long wall had been ending up to 1.45 m behind it. They are now set down a pace back (`ZPACE`).
- What that did to the shove (long wall, seeds 5, 6, 7, 8, 99, 4242, 12345, 31337): over 8 of 8; of 16 behind it 10 ended unable to stand, 6 could still stand, none died (version 93: all 16 unable to stand, 2 dead). The wall now bats them 1 to 1.5 m away as it comes over rather than landing on them; before, part of the harm came from their being crushed against their own immovable copies.
- A grenade 0.3 m from the long wall now breaks it up and it is down and still within 4 s.
- Not done or left simple: the charge can only be set at the shed's walls, not the long wall; it cannot be picked up again; nothing is drawn of its fuse; his own harm from the burst nearer than 12 m is not measured; the rafters are not fixed to the walls; walls have no openings other than the doorway gap; a wall the burst does not break up still cannot have a hole blown in it; rounds do nothing to walls; phone frame rate unmeasured.
- Quick tests 34 of 35, the same long-standing failure. Tools: `tools/charge-test.cjs` (`K=0..3` turns the shed, `BIG=n` tries another size of charge), `tools/chargeshot.cjs` (pictures).

## Version 96: getting to the traps

Reported: "traps aren't good or really accessible. i get noticed on my way to them. couldn't climb hill to do log trap."

- Why the hill could not be climbed: its sides were 36 to 40 degrees, more than his grip holds; the back went only at a run; and his body, a box, caught on the steps between the squares of the corner pieces.
- Now no face is steeper than 30 degrees (the sides are wider; a fourth, smallest hill of 1.2 m is tried last, so 19 yards of 20 still have one). On the hill his legs are stood in for as his grip is: each step his feet are brought to the highest ground under him (`hillFoot` in `hills.js`). Uphill he keeps 0.6 of his speed on the steepest face (was 0.4). He walks up the front, the back, the sides and the corners.
- A hung load's rope is made fast on the post behind the zombie under it, within 45 degrees of straight behind (`RIGC.behind`). Over 12 yards: 30 of 30, the cleat 137 to 176 degrees from the way it faces, 1.6 m from it.
- The dead moved to the foot of the hill face away from it, give or take 50 degrees, and are set down a pace back so they end where meant.
- No rig frame stands on the ground a brick wall or the shed keeps clear.
- The logs are green oak now, 0.9 m through: 2,240 or 2,800 kg each (were pine, 1,290 or 1,610). Over 8 yards they killed 10 of the 16 they reached (was 8 of 16); the rest lost a leg or could not stand.
- Not done: nothing marks a way up the hill, since every side goes now. On a slope he is drawn up to 0.2 m above the ground under his middle (his feet are level with the highest ground under his body). Zombies' sight was left alone (the zombie thread is giving them the 3 m and 9 m cones). Cover on the way to a trap is not arranged, and his smell on the wind still reaches about 6 m. I did not play a whole approach from the start to a rope.
- Reported after: "they don't feel right..you have to get right by zombie to activate drop trap". A hung load's rope now runs over the block, along the beam to the head of the post, and from there down to a stake 5 to 7 m from the post (the first of 7, 6, 5 m with room), where it is made fast and cut. The stake is 6.5 to 8.5 m behind the zombie under the load. The solver's lock is unchanged: a rope over a block with its tail made fast holds the load the same wherever the tail is tied. The slanting rope touches nothing that walks under it.

## Version 98: the charge brings the whole shed down

Asked for: "charge should take down entire shed".

- The charge holds 50 grenades' filling, up from 8 (`CHARGE.big` in `src/game/masonry.js`): about 12 kg of TNT, near enough one military satchel charge of sixteen 1.25 lb blocks (figures from memory, not checked against a source). It now weighs 10 kg and is 0.30 x 0.15 x 0.15 m. Nothing else about the burst changed: its push, pressure and reach still follow from the grenade's numbers scaled by the cube root of its size.
- Found on the way and fixed: at three of the shed's four corners the mortar took a pull for a push. A mortar joint's face has to look from the first wall toward the second (`src/core.js`, step 7, joint breaking); the corner joints all looked along the first wall's own +z, which at three corners pointed away from the second wall. Those corners could not be pulled apart, only sheared, and held the harder the more they were pulled. The joint now has modes 5, 6, 7 for a face looking along -x, -y or -z, and `shedBuild` picks the way toward the second wall. Before the fix the results were lopsided: a charge at one side wall left a different wall standing than a charge at the other.
- Measured, `node tools/charge-test.cjs <seed> <wall> 12` with `BIG=50`, seeds 7 11 23 42 101 202, every wall: 28 charges set (2 more were cut short when a zombie inside heard him setting it). Set at the back wall or either front wall: all five walls down, 17 of 17. Set at either side wall: every wall down but the short front wall on the far side, which rocks and stays standing, 11 of 11 (it takes the wave edge on; it fell only with 300 grenades' filling).
- The two inside, 56 in all: 23 died (20 heads crushed under the masonry, 3 from wounds), 27 alive but with a leg torn off or too torn to stand on, 6 could still stand.
- His harm from the wave (Brode and Bowen as in version 83), straight back from the back wall, seeds 7 and 23: at 2 and 3 m his torso is wrecked; at 4 m his torso takes 28 to 64 damage; at 5 to 7 m his ears ring (head 95); from 9 m he is unharmed. Nothing thrown by the burst reached him at 5 m or more in these runs. The USE card now says "get 9 m clear".
- Not done or left simple: from a side wall one short wall is left standing; in 2 of 28 runs (both at the back wall) a rafter thrown about 14 m up came down through the ground and was lost below the yard (the engine has no sweep for fast thin bodies); cost in the step of the burst up to 86 ms in the test runner, measured on this machine, never on a phone; the fuse is not drawn; the charge works only at the shed's walls; the roof is bare rafters.
- Quick tests 34 of 35, the same long-standing failure.

## Version 90: searching while hurt

Reported: "if i'm injured and beside a container i'm forced to use spray before searching the container". USE now acts on what is in reach first (search, pry, lift, cut, lift a trap). Treating himself has its own red button above ATTACK, shown only while there is something to treat: SPRAY if a wound has not had it, else BANDAGE, else MEDICINE for a bite; it shows the time bleeding leaves him. With nothing in reach, USE still treats him. `healInfo` in `src/game/craft.js`; the button is `#theal`. Placement is my choice.

## Version 91: a MAKE button on the main screen

Asked for: "yes make it clear we can craft". A gold MAKE button sits under the survivor card on the left edge. It opens the making screen on finger landing. A green number on its corner counts what he could make or set right now (recipes he knows and has everything for, and traps or petrol he carries and has room to set); with nothing ready it reads "nothing yet". Placement, colour and the count are my choices. The count follows the top bar, which is redrawn when something happens rather than every frame.

## Version 104: the gas station map for mission one

Asked for: "we need a gas station and a road and maybe some other buildings and then we add the zombies. this could all be procedurally generated". The map is still 40 m square and is laid out from the seed in src/game/yard-layout.js. A road 7 m wide runs south to north straight through it, its middle up to 6 m off the map's middle. The wall is open where the road crosses it at each end. The jeep starts on the road near the south wall facing north, he starts beside it, and the north gap is the way out (M.lay.jeep, M.lay.exit; jeep.js reads them). The gas station is on the road's wider side: a concrete forecourt, a canopy on four posts over two pump islands with two pumps each (src/game/station.js; pumps and canopy are fixed in place for now, the islands are drawn only), and a brick kiosk behind it with a 2.7 m open shopfront toward the road. A brick garage with a 3.2 m opening toward the road stands somewhere off the road. Both are built like the shed (bldgSpec in yard-layout.js, shedBuild in masonry.js) and the charge works on them. The shed, the free-standing wall, the hill with its log pile, one to three containers, the hung loads, the toolbox (on the road's verge near him), the locker and the cabinet stay. The hill is now found before the garage, shed and containers, so it fits on every seed tried (12 of 12; it fitted about half of them otherwise). Petrol (M.lay.petrol): a jerry can in the kiosk, one by the first pump island, one in the garage; a drum beside the garage and one behind the kiosk.

The dead are placed after the layout: two in the kiosk, one in the garage, two in the shed, two behind the wall, two among the pumps, one on the road north of the station, and two wherever they fit (one of them out of his sight). The road, forecourt, kiosk and hill (M.lay.res) are kept clear of anything set down at random.

Fixed with it: a zombie routing round something walked to within 1 m of each corner of its route and stopped there, as it stops short of him; from just inside a doorway the next corner could not be seen, so the dead in the kiosk stood inside for good. A corner is now walked right up to (ZCORNER 0.2 m, zombie-senses.js). Measured on seed 7 with all of them hunting him: every one, kiosk and garage included, came out and closed on him within 30 s.

Drawing: walls further than 9 m from the middle of the view are drawn a course at a time instead of brick by brick (scene.js WALL_NEAR). Three brick buildings drawn brick by brick are over 4,000 pieces, more than the renderer takes in a frame, and the road and pumps went undrawn when zoomed out. This applies to the old shed and wall too.

Not done or not measured: frame rate on a phone; pumps, canopy and islands are not destructible and the islands are not a step; no shop glass; the kiosk's petrol can and the garage's are places to search, not yet anything special. Game steps cost about the same as before (0.7 to 0.9 ms calm, seed 7). Quick tests 34 of 35 (the long-standing seed 777 preview hash).

## Version 105: the hung loads are gone

Asked for: "i think we can remove the drop traps". No hung load is set out any more: no engine, pallet or block on a frame, no rope, cleat or far stake (rigsPlace in src/game/rigs.js sets out none). Nothing had been posted for them: each was built over one of the dead where it already stood, so the dead and the ground are exactly as the layout leaves them. The hill and its log pile stay. The code for hung and swinging loads stays in rigs.js unused; tools/rig-test.cjs and tools/rope-shot.cjs find no hung load now.

Fixed with it: since version 104 none of the dead stood at the hill's foot, so the logs rolled over nobody. Two functions in hills.js were both named hillFoot (the one moving the dead to the foot, and the one keeping his feet on the slope) and the later one won. His is now hillFeet. Seeds 1 to 6: two of the dead at the foot again; seed 3: rope cut, two killed. Quick tests 34 of 35 (the long-standing seed 777 preview hash).

## Version 107: plain words, and worn item pictures

Asked for: "a lot of the explanations don't read like they're written by or for humans" and "the inventory artwork is a little too cartoonish".

Words. Everything the player reads in the yard now says what is going on in short, plain sentences, without joules, newtons, metres a second or part scores. The line at the top: "The nearest is 12 metres away and has not noticed you. All 6 are on their feet." and "Your left arm is hurt. You are bleeding." After cutting one open it says "It is close to dropping" instead of "740 J more finishes it". The USE card: "Clotting spray, 3 cans left. Losing blood fast. About 3 minutes before he bleeds out." and noise as "Quiet", "Noisy. The dead nearby will hear." or "Loud. Heard across the yard." The skill names and numbers left the card; the chance stays. Hit reports are one line: "The .45 round hit its left shin. The bone broke." The measured account (joules, depths, speeds) still rides on each radio line as a hidden detail (radio's fourth argument, r.d) for tools/hits.cjs, downed.cjs and hit-walk.cjs, which now read it. Radio lines for traps, the jeep, petrol, the walls and charge, the crowbar and the shelf, the spray and bandages, searching and reading were rewritten the same way. The aim tag no longer shows action points in the yard, and the survivor card no longer shows hearts or points there (the life bar does that job); "bite 3" is "infected". Item, trap, recipe and notes text in the kit screens was rewritten too. The yard has its own How to play now: the old one described turns, holdouts and the station. Petrol is listed as "Petrol (litres)".

Pictures. The item pictures keep their shapes but are painted dull and worn: greyed steel, dark wood, rust red, dirty cloth, a thinner dark brown outline, highlights nearly gone, and a grime filter of fine grit and stains over each one (st-grime in src/app/inventory.js, rules in src/shell.html). The category corners on the slots are muted to match. Before and after: screens/v107-before-*.png and v107-after-*.png, phone and desktop.

Not done: the old missions' text (station, holdouts) is unchanged and not reachable from the yard. The skill list under the kit still shows numbers. The pictures are restyled, not redrawn from scratch. Quick tests 34 of 35 (the long-standing seed 777 preview hash).
## Version 108: a silenced rifle as well

Jeff, 22:23 UTC 2026-11-30: "let's give the player a silent sniper rifle as well". He starts with it besides the .45 and the assault rifle; nothing was taken away.

- What it is (my choice): a bolt-action .300 Blackout with a suppressor and a scope, firing 190 grain subsonic hunting rounds at 320 m/s (12.3 g, 7.8 mm, made to open in flesh). Subsonic, so there is no crack along the round's path. 15 rounds (three magazines of 5). 3.9 kg held body, drawn as the long scoped rifle with the suppressor.
- Noise: about 128 dB at the shooter against about 157 dB for the .45 (published figures for such rifles). Fitted to the game's own hearing scale (the .45 heard at 39 m, the 5.56 at 56 m), it is noise 8, heard about 11 m away. Quiet, not silent.
- Aim: spread 0.004 (the hunting rifle is 0.007, the .45 0.018), rifle skill. A shot every 0.7 s (the bolt). Focus and called shots work with it.
- Scope: with it in his hands the reticle reaches 45 m (25 m for the others) and the view slides 0.6 of the way toward the reticle, never so far that Rook leaves the screen. It is a view, not a magnified picture.
- How it plays (node, Rook moved to a clear line, the others out of play): called head shot at 20 m, seeds 555, 777, 4242, 12345, 31337: first shot killed 3 of 5 (assault rifle 1 of 5, hunting rifle 1 of 5 by the head; the hunting rifle kills by wounds). A body hit leaves about 450 to 600 J against the 2000 J kill line, so four or so body hits; it is a head-shot gun.
- Code: a third ready slot, VERB.W3 (33); wSlot(v) and wVerb(i) in base.js map actions and slots; SWAP cycles .45, assault rifle, silenced rifle, grenade, petrol bomb (A.wsel 4 is the third slot). Old saves have two ready slots and are unchanged.
- Also: his own loud guns now play the loud shot sound; until now every shot of his played the soft "pfft" whatever the gun. Only the silenced rifle keeps the pfft.
- Not done: no .300 rounds in any loot table; no reloading (rounds are a count, as for every gun); the suppressor does not wear.
## Version 109: places to hide, and the box

Asked for: "let's add places for the player to hide! cabinets and crates and closets and boxes and dumpsters and garbage cans and the portable box! let's make it so we can go around a corner and possibly hide if out of sight".

The yard now has a dumpster, two wheelie bins (the 1100 litre kind, 1.37 x 1.07 x 1.47 m), a wardrobe, a steel cabinet, two shipping crates and two large cartons, set out from their own seeded stream after everything else, on open ground with room before the door (src/game/hide.js, hidePlace). He also starts with one carton folded flat. Each place is real panels welded into one body with real mass: four walls on the ground, a floor (raised where the real thing has wheels), and a lid. Purple outline and name within 3.5 m like the other things USE acts on.

Getting in (USE: HIDE, command ['Y']) takes time beside the door, in the open (dumpster 2 s, bin and crate 1.5 s, wardrobe and cabinet 1 s), and makes a noise (dumpster 8 m, cabinet and bin 5 m, crate 4 m, wardrobe 3 m). Then he is set down inside on the floor in the stance it has room for: lying in the dumpster, crouched in a bin or crate, standing in the wardrobe or cabinet. That set-down is a rule, as getting into the jeep is. Inside he does not move, turn or attack; USE: GET OUT puts him on the ground before the door, if nothing and none of the dead is against it.

Nothing marks him as hidden. The dead do not see him because every line from their eyes to him meets a panel; arms, teeth and rounds are stopped by the same panels. His smell gets out at a share of what it was (dumpster 0.25, bin 0.3, wardrobe and cabinet 0.4, crate 0.5), so one close downwind still finds him. One of the dead that sees him get in has seen where he went: it goes to the place and stays at it until he comes out. The places can be pushed about and over: in a test the dead pushed a wardrobe with him in it 0.6 m in 30 s, and a hard enough shove tips it. While he is shut in, his body tilts as a real body would (out in the yard it is held upright by rule), so a place going over takes him with it; he is stood up again when he gets out. A place on its door cannot be opened.

The box (USE: PUT THE BOX ON when nothing else is in reach, or GET UNDER beside a carton; command ['Z']): a 0.8 x 0.8 x 1.22 m carton with no bottom, 3 kg. He crouches and holds it over himself, 3 cm off the ground, and walks with it at a crouch. Each step it goes where his hands hold it; what that took is measured (its mass times how far the solver moved it off his way, over the step), given back to him, and past 400 N it is out of his hands and goes where the knock sent it. One of the dead walking into it knocked it off in a test. The dead see the box, not him. A box that moves faster than 0.25 m/s where one of them can see it (its own sight range and cone, with his crouch) is something moving, and it goes for it; a still box is a box. Smell is not held in by the box. TAKE THE BOX OFF folds it into his kit.

My numbers: every size, mass, time, noise, share, the 400 N, the 0.25 m/s, the counts, and the carton's 25 mm walls (real board is about 8 mm; thicker so a hand cannot slip through between steps). Left simple: doors and lids do not open on hinges (the panel is always shut; getting in and out are the timed rule above); he sees nothing from inside; rounds and fragments are stopped by cardboard and wood as by steel; the dead do not open doors or lids; places are set out at random, not in the kiosk or garage. Quick tests 34 of 35 (the long-standing seed 777 preview hash, failing the same on main before this). tools/hide-test.cjs, tools/hide-chase.cjs, tools/hideshot.cjs.

## Version 111: rounds for the silenced rifle to find

Asked through the coordinator after the version 108 report said none could be found. Every count and weight is my choice.

- .300 subsonic rounds can now turn up on a dead hunter (weight 4, 3 to 8 rounds), a dead guard (weight 2, 3 to 5) and in a duffel bag (weight 2, 3 to 5). Adding the rows changes what else those three tables draw.
- Seeds 1 to 20: 0 to 21 rounds in a yard, 5.8 on average; 6 of the 20 yards have none. The dead that wander in later carry nothing (that is the wandering code's, unchanged).
- The 15 m test shot of version 108 that missed (seed 7, phone): the reticle was set on the zombie's middle, but with no tag the shot goes to the top of whatever is under the reticle (aimSpot in attack.js casts down from 6 m). That was the crown of its head, so the line from his muzzle (1.37 m up, 14 m off) rose 0.027 rad and passed over the head; the round was at 2.0 m when it was past it. The aim and the round both did what the code says. Tagging the zombie aims at its middle instead. Not changed: how the reticle picks its height is aiming, not this rifle.
- Also seen in that test: ATTACK held fires every 0.7 s until let go, as designed; the test held it too long and spent 9 rounds.

## Version 113: the goal on screen, and tips for a first game

Asked for: "we need to tell the player to search around for gas. we need a brief tutorial for how to play the game".

The goal. The first line at the top, in amber, while the tank is short: "Find petrol for the jeep: 0 of 8 litres in the tank." When he carries some it adds "You carry 2 litres. Pour them in at the jeep." Once the tank has enough: "The tank has enough. Get in and drive out through the gate in the north wall." (goalLine in src/app/tips.js.)

The tutorial. Short tips, one card at a time just under the top lines, each shown when its moment comes in the first game: the goal; the left stick; the right stick, ATTACK and tagging; USE to search purple-outlined things; taking petrol to the jeep; the sight cones and crouching; one noticing him (SWAP, the silenced rifle, head shots); hiding places and the carried box; treating wounds; MAKE; the dead wandering in (after two minutes); and driving out once the tank has enough. A card goes when he does the thing, taps OK (on finger landing), or after 9 to 15 seconds. "No more tips" turns them off. Seen tips are kept in this browser, so they do not come back next game; How to play has "Show the tips again". The opening card is shorter: the goal and the two sticks, then the tips take over. How to play has a paragraph on hiding. Wording, order and timings are my choices.

Not done: tips do not point at the button they talk about. On a computer the tips still say "stick" first and the computer keys second. Quick tests 34 of 35 (the long-standing seed 777 preview hash).
## Version 114: the dead that wander in carry things

Jeff, 23:15 UTC 2026-11-30: "zombies that wander in can carry different items. that's something i want". Every kind, count and share below is my choice.

- Each one that comes in from outside was someone in life: a medic, guard, yard hand, cook or hunter (the yard's own kinds), or a driver or a scavenger (only from outside; drivers and scavengers twice as likely as the others). Its pockets fill from that kind's table, and it is searched once dead like the dead placed at the start; the search card says what it was.
- Driver: a fuel can with 1 to 2 litres, cord, pliers, tape, a flare, food (1 to 3 of these). Scavenger: .300 rounds (2 to 5), .45 rounds, clotting spray, medicine, rags, tape, scrap, food (2 to 3).
- So a horde does not flood him, in a crowd most were nobody you can tell and carry a rag at most. The share carrying anything: alone or in twos 85%, a group of 4 to 6 50%, a horde 25%.
- Measured over 40 seeds x 5 arrivals each: one arriving alone carries on average 0.57 .300 rounds, 0.14 litres of petrol, 0.12 clotting sprays, 0.1 medicine; a horde of 14 together about 2.8 .300 rounds, 0.6 litres of petrol, 0.5 sprays, 0.4 medicine.
- Their draws come from their own stream made from the seed and the arrival, never the game's, so replays hold. Code: zinPockets in zombie-inflow.js; tables z_driver and z_scav in craft.js.
## Version 115: pumps and canopy that come down

Asked for (from the shortfall list, Jeff "start"): pumps and a canopy that can be knocked down instead of fixed in place. In src/game/station.js each pump (280 kg) is a real body bolted to the ground at its foot, each canopy post (160 kg) likewise, and the roof (about 1,600 kg) is bolted to the head of each post; a bolt is a lock that gives way when what it must hold passes its strength (pump 160 kN, post foot and head 120 kN each: my numbers). All start asleep. Measured on seed 7: kept awake 10 s they do not drift and lose no bolt; the jeep tears a pump loose when it hits at about 7 m/s (not at 4); a post hit at 7 m/s loses one bolt and stops the jeep; SET CHARGE now works at a pump or a canopy post too (masonry.js chargeInfo, stationNear): at a pump it threw three pumps and three posts down and the roof came down on what was left. A grenade does not move them. A pump torn loose spills 6 litres of petrol (my number) as a pool that spreads and that fire lights. Falling pumps, posts and roof wound the dead as falling masonry does (wallTouch).

Burst on bolts: the solver spreads a burst's push over one step and asks the bolts to hold a sixtieth of it, which lets a bolt stand a burst that would shear it. So stationBlast reckons the push from the nearest point of the body (a post is 4.4 m long), and the bolts go when the body's energy from it is more than their strength times the 3 mm they give (my number).

Not done: the islands are still painted, not a kerb; the tank under the ground is not reached; a falling wall onto them is not measured (it meets them by contact as the jeep does). Quick tests 34 of 35 (the old seed 777 failure).
## Version 116: a refresh no longer shows a dead old screen

Jeff, 23:14 UTC 2026-11-30: "sometime when refreshing page i get this screen and sometime i get the old ui", with a phone picture of TURN 1, UNSEEN, Stand / Crouch / Prone and END TURN over a black page, build 870f165.

Cause: the save is the seed plus every input given, and a refresh plays the whole game again from the start, all in one go inside the page's start-up, before anything is drawn. Until that finishes the page shows the bare page layout, whose default text is the old turn-based top bar and buttons. The longer the game played, the longer that lasts: 90 s of play here gave a 6.7 s dead screen; in node the replay costs about 2 ms per game step, so ten minutes of play is over a minute on a fast computer and longer on a phone. A save that throws on a newer build would have left the same screen for good.

Changed (src/app/start.js, src/shell.html): a loading card covers the page from the first moment until the game is ready. A saved game is replayed in pieces of 40 ms, so the card shows "Restoring your game" with a bar, and a button "Start a new game instead". If the replay or start-up throws, the card says so with the error and where it stopped, with Try again and Start a new game; the save that failed is kept aside under silentthaw.save.failed. Nothing is saved while a restore runs. The replay is the same inputs in the same order, so the restored game is the same.

Not done: the restore is as slow as before, now only visible; a quicker restore needs the save to hold the world itself instead of the inputs. A stale cached older build was not reproduced (the picture's label is the newest build).

## Version 117: the silenced rifle first, and a heavier round

Jeff, 23:22 UTC 2026-11-30: "we're still getting bogged down with physics occasionally. maybe our character should start with silenced rifle as first weapon and it kills in 1-2 shots".

- He starts with the silenced rifle in his hands; SWAP goes silenced rifle, .45, assault rifle, grenade, petrol bomb.
- The round is now a 500 grain .458 SOCOM subsonic hollow point at 320 m/s (32.4 g, about 1,660 J; published loads, from memory), opening to about 19 mm in flesh (df, a new field: the width in flesh where it differs from the width in the air). Still slower than sound, so no crack in flight. The rifle's held body is 4.7 kg. Rounds keep their ammo key a300, now named .458 subsonic rounds.
- Noise: about 133 dB, my estimate with no published figure; noise 10, heard about 14 m away (was 11 m).
- Measured (node, Rook moved to a clear line, the others out of play, seeds 555, 777, 4242, 12345, 31337, 2024 at 10, 20 and 30 m): chest hits mostly stop inside (all 1,660 J left in it) and cut the spine or drop it; a few pass out slow. 1,660 J is under the 2,000 J kill line, so one body hit drops it and a second kills it; a head shot kills. Tried and not kept: the 12.7x55 subsonic (76 g, 3,200 J) and the .510 Whisper (48.6 g, 2,490 J): both are full metal jacket or match bullets that pass through a body keeping most of their speed, so they killed in one hit less often than the .458.
- Not shown: the tool here could not land a second shot on a body lying down (its aim is for standing ones), so "a second hit kills" is from the energy count, not a measured kill.

## Version 118: a quieter start, the jeep running dry, petrol on the map, and real item pictures

Asked for: "too many popup instructions at the start. give the mission and a general overview of the gameplay. maybe show where the jerry cans are on the map and show the jeep running out of gas", and earlier "did you every improve the artwork? make it more realistic?"

The start. The tips from version 113 are gone. The opening card is the mission (the jeep has run dry; find 8 litres, fill it, drive out the north gate; the cans are marked red on the map) and one paragraph on how the game plays. After Begin, the view starts on the jeep with "The jeep coughs and dies. Its tank is all but empty.", then visits each place that holds petrol (a caption names each), then comes back to him; about nine seconds, and any tap or key skips it. The jeep does not drive in: it stands where the game puts it, and nothing is moved or run for the opening. The amber goal line stays.

Petrol on the map. Every jerry can and fuel drum that still holds petrol is a red can-shaped mark with a slow pulse on the minimap while the tank is short; a place drops off once its petrol is taken, and all marks go once the tank has enough (petrolSpots in src/app/tips.js). This is my choice: they stay marked through the game, not only at the start.

Pictures. The item pictures are drawn again in src/app/item-art.js at real proportions with no outlines: shading for metal, wood, glass, brass and cloth, and long guns drawn wide so they fill the ready slots. Redrawn: .45 pistol, assault rifle, silenced rifle, the bolt rifles, shotgun, every kind of round (.45, .38, .22, 5.56, rifle, .458 subsonic, shotgun shells), knife, hatchet, crowbar, pipe, hammer, pliers, bandages, clotting spray, medicine, jerry can (red for petrol, olive for fuel), petrol bomb, bottle, grenade, brick, flare, food tin, papers, manuals, rags, duct tape, wire, nails, plank, tin cans, cord, spirits, scrap, demolition charge, and the traps. Not redrawn: crossbow and pipe bomb (not in the yard), and the carton is not in the kit, so it has no picture.

Quick tests 34 of 35 (the long-standing seed 777 preview hash).

## Version 120: hiding, round two (the dead get at him, doors that swing, looking out, cupboards in the kiosk and garage)

Asked for: "start", on the list of what version 109 left out (places inside the kiosk and garage, doors and lids that really swing, a view out, the outline over the box on the phone). Then, after playing 109: "haha zombies can't get me in a box…we should fix that". Done first of the two.

The dead get at him:
- One that knows he is in there goes to it and puts its hands on it. It knows if it saw him get in, saw him through a door held open a crack, or saw the box move. One that never saw him is still fooled (in a 40 s test it passed by and never took hold).
- A hand that touches the place takes hold of it as it takes hold of him: the same 450 N grip times the arm's strength, the same spring between hand and panel, the same slipping and tiring (zHoldPanel in hide.js, zHold in zombie-grip-reach.js). A flat face gives a hand nothing to close on, so it only takes hold within 8 cm of a panel's edge or at a door's handle; at the top of the front of a bin, crate or dumpster it has the lid's lip. With hold of a door or a wall it pulls back; of a lid or the box's top it heaves up (zReach). Knowing he is under a lid, it reaches over the top.
- What gives is the physics. He holds a door or lid shut from inside with his fingers on its inner edge, about 150 N at its far edge (pushing it open he still has 250 N m). A seam carrying more than its make holds for a while (its force eased over a quarter second) splits and that panel comes away: the carton at 250 N, the crate at 6500 N. Welded or folded steel (dumpster, cabinet, cupboard) and the moulded bin do not split. The wardrobe's seams are set not to split either: with its door shut, the solver loads its hinge side far past any real load (up to 6600 N and climbing), so a real chipboard figure split it with no one near. Every place can be pulled about and pushed over.
- The box: held over him at most 400 N, as before; pulled off or torn to pieces, it is off him.
- Tested, seed 12345, one of the dead that watched him get in, 40 s: the box was off him at 4, 14 and 8.5 s (seeds 12345, 777, 4242) and he was bitten in one; the wardrobe was pushed over and he was bitten; the crate's seams split and he was bitten; the bin was pushed over and it got hold of his leg; the steel cabinet went over onto its back and he was not reached; the dumpster held (its lid was held but never lifted).
- When half a place's seams are gone, GET OUT takes him out through it.

Doors and lids on hinges (hideBuild, hideDoor, hideDoors):
- The dumpster, bins and crates have a lid hinged along the back's top edge; the wardrobe, cabinet and cupboard a door hinged down one side. It is a servo of limited strength: his shoulder (250 N m) to push it open, his fingers (150 N at the edge) to hold it shut, a catch of 12 N m once he is out. The target moves at a hand's pace (2 rad/s, easing to 0.5 over the last 0.25 rad), since a door swung to at once struck its stop hard enough to split its seam.
- He gets in once it is past 0.6 open, and out the same way; something against it keeps it shut ("It will not open far enough", "It will not open. Something is against it.").
- He stands beside a side door's free edge, clear of its swing. The door laps 3 cm over the sides' edges, as an overlay door does.

Looking out:
- While he is shut in, the stance button reads LOOK OUT (SHUT IT while open): the door or lid is held open 0.2 rad. His eye, and the one point on him the dead can see in at, are both taken just inside the gap. That point is my choice, a rule for where his face is; the lines from it are real rays through the panels and the gap.
- Shut, nothing is seen either way and his 1.2 m sense-all-round ring is off; the dead he cannot see out of it now are not drawn, as with the fog of war. His drawn sight cone comes from the gap.
- Seed 12345, heads 1.55 m high 2 to 6 m before the front over 120 degrees (65 points): open a crack he sees 49 (dumpster), 40 (bin), 51 (crate), 16 to 20 (wardrobe, a door only looks out to one side); they see 59, 47, 63, 20. Shut: none, except a narrow sliver at one corner of the wardrobe and cabinet doors (about 5 degrees wide), where the hinge side twists a little out of true.

Inside the kiosk and the garage: a steel cupboard (0.9 x 0.65 x 1.3 m, 35 kg, crouch in it, side door) against the back wall, right of the middle. Not the tall cabinet: the rafters are 1.78 m up. In the kiosk one of the dead standing before it can keep its door from opening.

Also: his see-through shape is faint while he is hidden or under the box, so the box shows on the phone. A cache counted as covered by anything whose middle was a little above it, so a standing wall made the kiosk's petrol can offer LIFT (Crate under a shelf); now the thing must lie on it.

My numbers: the grips and holds, the 8 cm, the arm angles, the seams, the quarter second, the door pace, the crack, the eye point, the cupboard and where it stands.

Left out: lids are held by the dead but not lifted (the heave pushes down more than up; the arm is not strong enough at that angle); rounds and fragments are stopped by cardboard and wood as by steel; he does not move or turn inside; lying in the dumpster he looks out as if kneeling up to the gap. Quick tests 34 of 35 (the long-standing seed 777 preview hash). tools/hide-chase.cjs now prints the door's opening and which panel the hands hold.

## Version 124: things are made only at the jeep's trunk

Chosen on the card "Where should crafting work?": "Only at the trunk". The gold MAKE button under his card is gone. Making anything needs him at the back of the jeep (jeepTrunk), checked in the game itself (craftLacks), so the command is refused anywhere else. The trunk stands in for the workbench too: straightening the crowbar and the jaw trap, which needed the workbench, are now made at the trunk, and the workbench is only a place to search (my choice). Setting a trap he already carries still works anywhere, from the MAKE tab in his kit; away from the trunk that tab says where things are made and lists the recipes with what each needs. The opening card and How to play say so. Quick tests 34 of 35 (the long-standing seed 777 preview hash).
## Version 126: a refresh comes back in a moment

Jeff, 00:28 UTC 2026-12-01, on the card "Save the map as it stands so a refresh comes back fast?": "Yes, build fast restore".

Before, a refresh played the whole game again from its record of inputs. Now the game as it stands is also saved (the quick save) and read back in a moment.

- src/game/snapshot.js: Gm.snapTake(g) copies the whole game as plain data by walking everything it holds, so state added later is carried without anyone listing it. Typed arrays drop the zeros at their end (4.8 MB of arrays is 0.64 MB in use; a save is about 1.3 MB). Gm.snapRestore puts it back, makes the machine worlds' ground helpers again (Mx.bindField), and checks the restored game's hash against the one taken with it. To keep it from going wrong without a sound, taking one throws on anything it cannot copy exactly: a function other than those helpers, an object of an unknown kind (anything but plain objects, arrays, Map, Set, World and whole typed arrays), a typed array sharing memory, a symbol. The page then saves by the record alone and the console says why.
- src/app/start.js: the quick save goes into IndexedDB (localStorage is too small) every 15 s of game time and whenever the page is hidden, beside the record of inputs, which is still written every 5 s as before. On a refresh it is used only if the same build made it, for the same seed, and its inputs are the first ones of the record; the inputs after it are played on from there (at most 15 s of game). Otherwise, or on any failure, the whole record is played again as before, and the loading card says why in a line ("made by an older build", "could not be read", "no quick save yet").
- tools/snap-test.cjs: plays a game to a point partway through an input, takes a quick save, restores it in a fresh Node process and plays the rest there, and plays the whole record in a third fresh process; all three must end the same in every value (with which objects are shared), not only the hash. Default input tools/found/snap-long.json (494 inputs recorded in the page: walking, shots, weapon swaps, stance, USE); or a seed for random stick moves.

Measured (Chromium on this machine, 400 x 800): a 6.6 minute game (5,600 inputs, seed 917390, random stick moves) took 47.5 s to come back by replay, 2.8 s with the quick save (of which the restore itself 13 ms, the rest loading the page and playing 9 later inputs). snap-test: same in every value for snap-long.json, seed 615741 (2,500 inputs) and the 6.6 minute game. Taking a quick save costs 20 to 50 ms here and 45 to 75 ms with the processor slowed 4 times, once each 15 s; that is why it is not every 5 s.

Not done: the first refresh after each new build replays the whole record (a quick save from another build is not trusted). Phone timings are not measured. A quick save is a pause of a frame or a few every 15 s on a slow phone. The snap test is a separate tool, not in the quick tests.

## Version 128: the jeep drives in and stalls

Each game now opens with the real jeep coming up the road from the south end with Rook at the wheel. After the opening card the page sends one command, ['A'], which moves the jeep onto the road outside the south gap and seats him. Until the engine has died and the jeep is still, the driver holds the road's middle at half throttle and the player's input does nothing. The tank holds 0.003 L for the drive in, so the starved engine crawls in at about 3 m/s, dies about 14 m in, rolls a moment and is braked gently. It stops at the same spot on every seed tried (30 seeds, z -11.0, about 10 s). The dead do not hear the engine during the drive in. Then the petrol tour runs and he takes over, seated. A tap skips the rest by running the same steps at once, and leaves out the tour. A reload part way resumes it.

## Version 132: the box is found, equipped, and wears out

Jeff, 01:21 UTC 2026-12-01: "i think we should have to find the box we can use as a costume and hide in. then we should have to equip it. maybe it only has limited uses".

- He no longer starts with a folded box. The two large cartons set out at random in the yard (HIDEN carton: 2) are how he finds one, and so is any box knocked off him, which lies where it fell. USE beside one shows PICK UP: he folds it flat and packs it (command ['Z', id]). Getting under a carton lying on the ground is gone; it goes on from the kit.
- The kit shows it on the belt as "Large carton, folded", with a wear bar, and EQUIP or UNEQUIP (command ['Z', id, 1]). Only the equipped box goes on (USE with nothing else in reach, PUT THE BOX ON). The first he picks up is equipped for him; another packed after it is not.
- Wear runs from 0 to 1 (hide.js BOXW, my numbers): put on 0.07, taken off 0.03, knocked off 0.25, a hand of one of the dead taking hold 0.1, torn to pieces off him the rest. At 1 it falls apart. With nothing else happening, 10 times on: it is "good for about 9 more times on" when found, and the tenth time it comes apart as he takes it off. A box held so worn it would fall apart comes off him (hideStep). The cards and the kit say how many times are left in words.
- Checked: tools/hide-chase.cjs <seed> saw carton 40 knocked the box off in 6 of 8 seeds (11 22 33 44 55 66 12345 4242), as version 120's code did in 6 of the same 8; it lies with its wear shown and can be picked up again. tools/boxshot.cjs takes the pictures.
- Jeff, 02:04 UTC 2026-12-01: "i don't want the button to always say put box on". USE no longer offers the box at all: with nothing in reach it treats him when he needs it, and otherwise stays a plain dimmed USE (in the Quiet look it is not shown). The box goes on from the kit: pick the folded carton, PUT IT ON (shown only on the equipped one), and the kit closes as he gets under it. Worn, USE reads TAKE THE BOX OFF, as before.
- The version number 131 went to the interface looks; this is 132 (the version 121 notes in the code were renumbered).

## Version 153: a grenade's fragments can cut the log rope

Asked for: "a grenade landing and blowing up on top of logs doesn't move logs". Measured (tools/gren-logs.cjs): the burst does push the logs. On top of the pile the top log takes about 170 newton seconds, the next 80, the lowest 40. Each log is green oak 0.9 m through and 4 or 5 m long, 2,240 or 2,800 kg, so that is 8 cm a second for the top one: it rocks a few millimetres and settles, roped or loose. A reckoning from the charge itself (180 g of filling, its gases at 1,500 to 2,000 m/s, the half bound for the log) gives a few hundred newton seconds at most for a real one lying on the log: 10 to 20 cm a second. So the game's push is low by perhaps two or three times, and the answer is the same either way: a grenade does not shift a two-tonne log. The push figures (GREN.i1 60 pascal seconds at 1 m, falling as distance to the 1.6) are still mine, not from a source.

What was wrong: fragments are flown only along lines that meet something, and a rope is not a body, so none was ever flown at the rope. A grenade could not cut it wherever it burst. Lines that cross a rope still holding a load are flown now, first; what a fragment does to the rope is what a round does (rigRounds). Seeds 1 to 11: a burst on top of the pile cut the rope on 1 of 11; a burst 0.9 m uphill of the top log, beside the rope and stake, cut it on 6 of 8, and the logs rolled 6 to 8 m. The radio says "A fragment cut the rope".

Not done: the wave's pressure itself does nothing to the rope or the stake; the logs are not scarred or splintered. Quick tests 34 of 35 (the long-standing seed 777 preview hash).

## Version 157: the can in the stone building, and what USE reaches

A jerry can or drum standing against a stone wall offered only LIFT ("Crate under a shelf", usually 0%). The cause was the pinned-load check: since the walls became stone blocks, a wall's stone beside the can, within 0.8 m and at the can's height, counted as a load lying on it. A load now has to lie over the can (their footprints overlap). Across 20 seeds that leaves only the real shelf on the crate. The false pin also ran the lift's trial pulls near every such can.

What USE picks in reach also changed. A dead body is searched when it is nearer than any container (before, any container within 1.8 m hid it). A hiding place gives way to a nearer thing to search. A wall's charge or shove now comes after everything else, because inside a building the walls are always in reach. Seed 1, a 5 by 5 m patch round the can in the stone building: before, LIFT at 0 to 100% on 194 spots, the can searchable on none, the body on 8; now the can on 47, the drum on 105, the body on 206, and no LIFT.

## Version 160: NEXT picks what USE does

When more than one thing can be done where he stands, a NEXT button shows just above USE, with which of them USE will do ("NEXT ▸ 2/5"). Each press steps to the next, on finger landing. USE shows the action and, under it, the thing it acts on in one word (SEARCH / body). The purple label over the thing follows the pick. The list holds every action, not just every object: search, hide, set a charge, shove, cut a rope, lift, pry, lift a trap, fill the tank or get in the jeep. The first is always what USE did before; a wall's charge and shove come last. The pick holds while it stays in reach and falls back to the first when it goes. The game is told the pick with a logged command, ['N', id], which holds for the next command only, so replays are exact. Quiet puts NEXT above USE beside him.
