# Game source

`game.js` is generated from the numbered parts in this folder — **edit these, not `game.js`**, then run:

```bash
npm run build   # concatenates src/NN-*.js into game.js
npm test        # also fails if game.js is out of date
```

The parts are fragments of one IIFE that share their closure (game state, canvas, audio), so they are
concatenated in file-name order rather than imported as ES modules.

| Part | Contents |
| --- | --- |
| `01-core.js` | DOM handles, constants, helpers and the shared race state |
| `02-profile.js` | saved pilot profile: credits, upgrades, paint jobs, lifetime stats |
| `03-achievements.js` | trophy cabinet and unlock pop-ups |
| `04-settings.js` | settings, difficulty, accessibility helpers, performance mode |
| `04-native.js` | native app (Capacitor): haptics, share sheet and back button through native plugins; inert on the web |
| `05-device.js` | gyro steering and screen orientation |
| `06-i18n.js` | English → German translation (DOM and canvas text) |
| `07-track.js` | circuits, machines, track building and resizing |
| `08-nemesis.js` | named nemesis rivals (data is used by the voice clip list) |
| `09-audio.js` | audio graph and mixer buses, the shuffled Morbid Fingers playlist with radio tuning between songs, sound effects, robot voice (English/German), jets |
| `10-effects.js` | race messages, callouts, explosions, confetti |
| `11-powerups.js` | power-ups: magnet, shield bubble, time warp, multi-laser |
| `12-hyperdrive.js` | star gates and the hyperdrive |
| `13-ufos-mothership.js` | UFOs, bombs, crash paths and the mothership |
| `14-campaign-modes.js` | circuit unlocks, game modes, lifetime race stats |
| `15-daily.js` | daily challenge and streak |
| `16-race.js` | race start/pause/garage, lasers, wrecks, lives, results |
| `17-boot.js` | playful boot panel on the start screen |
| `18-weather.js` | weather and track events |
| `19-mech-bridge.js` | collapsing bridge and the giant mech |
| `19-zerog-teleport.js` | zero-g zone and teleporters |
| `19-pit-drone.js` | pit lane, repair drone and visible ship damage |
| `19-track-bosses.js` | the bosses of the four long circuits (sand worm, ice kraken, lava golem, comet swarm) |
| `19-wingman.js` | Wingman NOVA: an AI teammate with orders (draft, guard, attack), radio lines and levels |
| `19-workshop.js` | Workshop: wings, engine, cockpit and weapon parts that show on the ship and change its stats (table in 02-profile.js) |
| `19-scenery-props.js` | Destructible scenery: billboards, towers and cranes the laser topples onto the road; they crush rivals and stay as debris |
| `19-beat-sync.js` | Beat sync: a beat clock from the music's bass; neon pulses on the beat, a ring closes in on the ship, boosting on the beat gives extra thrust |
| `19-bounties.js` | Bounty board: three rotating contracts with a reward and a real-time deadline, checked at every finish |
| `19-grind-rails.js` | Grind rails along the road edge: lock on, grind faster with sparks, hop across between double rails |
| `19-focus.js` | Focus: stunts fill a meter; hold Q for slow motion while the ship stays quick to steer |
| `19-betting.js` | Betting office: stake credits on the next race (top 10, podium, win, duel with a nemesis) at odds by circuit and difficulty |
| `19-talents.js` | Talent tree: a point per pilot level for HUNTER, ACROBAT and SURVIVOR branches (data in 02-profile, stats via partStat) |
| `19-mirror.js` | Mirror circuits: the mirrored twin of every circuit with its own lap record and a mirror medal by finishing rank |
| `19-epochs.js` | Epochs mutator: every lap another era (1985 vector world with pixel walls, 2097 neon, 3000 crystal shards) |
| `19-sponsors.js` | Sponsor contracts: three races with a condition each, bonus credits, a paint, wing decals (data in 02-profile) |
| `19-escape.js` | Black hole escape mode: a black hole eats the track behind the ship, curves warp wilder every 1.2 km, score is distance |
| `19-data-chips.js` | Data chips: three hidden per story circuit (barrier edge, above a trampoline), lore in the data log, chip paints |
| `19-feuds.js` | Rival feuds: a nemesis who beats you calls a rematch; beat them to settle it and win their trophy |
| `19-galaxy-tour.js` | Galaxy tour: a roguelike star-map run of six sectors (races, elite races, repair, black-market perks, events) where hull and lives carry over |
| `19-knockout-checkpoint.js` | Knock-out mode (the back of the field is out after every lap) and checkpoint rush (a countdown; every gate adds time) |
| `19-licenses.js` | Pilot licenses B, A and S: stunt tests against the clock with bronze/silver/gold medals, rewards per license |
| `19-grand-finale.js` | Grand finale (after all 13 circuits are won: all four nemeses, a boss per lap) and New Game+ with gold ranks |
| `19-stunts.js` | Stunt combos: chained stunts raise a multiplier up to ×5, a hit breaks the combo, style grade C–S at the finish |
| `19-tutorial.js` | first-run tutorial |
| `20-update-hud.js` | per-frame update loop and HUD |
| `21-finale.js` | invasion, boss chain, final fight flow and disco |
| `22-finale-draw.js` | boss and finale drawing |
| `23-render.js` | race rendering and the frame loop |
| `24-gamepad.js` | gamepad polling |
| `25-input.js` | keyboard, buttons and touch gestures |
| `26-dialogs.js` | settings wiring, stats/profile transfer, health warning, changelog, easter egg |
| `26-track-builder.js` | track builder: 12 slots of pieces, top-down preview, race a custom layout, share it as a `#track=` link |
| `27-garage.js` | upgrade and paint shop |
| `28-share.js` | share card |
| `29-cat-chaos.js` | cats leaping at the screen, the black hole and the maze with the terminator cats |
| `30-dj-mofi.js` | sound desk, pause-menu player, DJ MoFi's club with the jukebox, and the cutscenes before the first races (elevator, car wash) |
| `31-cutscenes.js` | more cutscenes (birthday, red light, hiccups, meditation, gas station, driving test) and the scene helpers |
| `32-init.js` | start-up |

**Load order matters.** Function declarations are hoisted across all parts, but `const`/`let` values that are
computed while the script loads must be declared in an earlier part than the code that reads them — for example
the nemesis data (`08`) feeds the voice clip list in `09-audio.js`. A wrong order shows up immediately as
"Cannot access … before initialization" in every test.