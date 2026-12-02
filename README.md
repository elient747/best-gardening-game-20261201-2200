# Sproutkeeper — a four-season garden game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/elient747/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/elient747/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original gardening game that plays offline in a desktop browser from
static files — no network, no build step, no libraries. Tend four beds
through Spring, Summer, Autumn and Winter: plant seeds, water them,
shoo the snails, and harvest before the crops wilt. Entry for
make.fun's
[Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200)
bounty ($100, 50 places).

## Play

Serve `game/` with any static server and open `index.html`. Controls:

- **← → / A D** — move the gardener between beds (or click a bed)
- **1–4** — plant Carrot, Tomato, Pumpkin, Cabbage in the current bed
- **Space / click a bed** — water it (the gardener holds the can)
- **H / click a ready crop** — harvest · **C** — clear a wilted bed
- **X** — shoo a snail · **P** — pause · **M** — mute · **R** — restart

## The loop

- **Four crops, four seasons.** Each crop loves one season: in season
  it grows twice as fast and pays double on harvest — Carrot in Spring,
  Tomato in Summer, Pumpkin in Autumn, Cabbage in Winter.
- **Water matters.** A dry bed stops growing; watering keeps the
  moisture bar blue and the crops moving through seed, sprout, growing
  and ready.
- **Harvest in time.** A ready crop left alone for 12 seconds wilts and
  pays nothing; clear it and replant.
- **Snails** arrive on planted beds and eat a growth stage if nobody
  shoos them away in 8 seconds.
- **One year, four seasons of 40 seconds.** When Winter ends, the
  game-over panel shows the final score, the harvest tally and the
  best crop.

## Files

- `main.ts` — the hand-in program (Node 22, stdlib only): empties the
  output folder's contents (never the folder itself), copies `game/` and
  `screenshots/` to it, and writes `dossier.json` with the vendored
  make.fun library.
- `game/index.html` — the page; `game/src/` — the game, one file per job:
  `main.js` (loop + boot), `world.js` (state, growth, seasons, snails,
  scoring), `render.js` (all drawing + HUD + screens), `input.js`
  (keyboard + mouse), `audio.js` (procedural WebAudio sounds),
  `shots.js` (deterministic screenshot scenes), `random.js` (seeded
  RNG), `config.js` (tuning).
- `screenshots/` — 4 real renders of the game's own code in desktop
  Chrome: a Summer garden mid-watering, a Spring watering close-up,
  an Autumn harvest, and the title screen.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Screenshot scenes

The game reads `?shot=play|water|harvest|title&seed=1` to stage one
honest moment of play deterministically — the same code path as live
play, with the clock, coins, beds and gardener set for that scene,
rendered frozen so the capture is stable.

## Licence

MIT — see `LICENSE`.
