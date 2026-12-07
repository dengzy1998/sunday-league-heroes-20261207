# Sunday League Heroes

[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun/c/best-soccer-game-20261207-1600)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node 22](https://img.shields.io/badge/node-%3E%3D22.18-green)](https://nodejs.org/)

A 2v2 side-view physics soccer game built for the
[make.fun "Make the best soccer game" bounty](https://make.fun/c/best-soccer-game-20261207-1600).
Rovers (red) vs Athletic (blue) in the Community Cup Final at Meadow Lane:
first to 3 goals, or the most goals when the 2-minute clock runs out.

## How to play

Serve the `game/` folder with any static server and open `index.html`:

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

| Control | Action |
|---|---|
| ← → or A / D | Run |
| ↑ / W / Space | Jump / head the ball |
| X / K | Kick |
| Click | Aimed shot — the ball goes where you click |
| Shift | Sprint (drains stamina) |
| C | Switch controlled player |
| P | Pause |
| R | Rematch at full time |

## What is in the game

- **Real physics:** the ball arcs under gravity, bounces off the ground, posts
  and crossbar, and spins; players jump and head it.
- **Depth:** passing shape, pressing AI, sprint stamina, aimed shots, and a
  teammate who holds support positions while you drive the striker.
- **Feel:** a pass that travels, a shot that rises, confetti and a roaring
  crowd when the ball crosses the line, plus synthesized WebAudio sounds
  (whistle, kick thump, crowd roar) — no sound files, no network.
- **A match that ends:** 2-minute clock, first to 3 goals, goal log and a
  full-time screen with a rematch button.

## Demo mode (deterministic)

The game ships with a scripted autopilot used for its screenshots. Open it
with `?demo=1&scene=goal&goalAt=1.0&freeze=2.0` (or `kickoff`, `shot`,
`fulltime`). Demo mode runs on a fixed 1/60 s step, so two runs freeze on the
same frame — verified byte-identical.

## Source layout

Each file does one job, named for it:

| File | Job |
|---|---|
| `game/src/match-config.js` | All tunable numbers |
| `game/src/seeded-random.js` | Deterministic RNG |
| `game/src/input-controls.js` | Keyboard + mouse input |
| `game/src/ball-physics.js` | Ball gravity, bounce, goals |
| `game/src/player-movement.js` | Players, AI, kicks, headers, stamina |
| `game/src/match-state.js` | Clock, score, match phases |
| `game/src/crowd-reactions.js` | Crowd + confetti |
| `game/src/sound-effects.js` | Synthesized WebAudio sounds |
| `game/src/pitch-renderer.js` | All canvas drawing |
| `game/src/autopilot-driver.js` | Scripted demo driver |
| `game/src/game-loop.js` | Frame loop |
| `game/src/main.js` | Entry point |

All art, names and sounds are original. No libraries are vendored; the only
code under `vendor/` is the make.fun dossier library from the kit, unchanged.

## Handing in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

Built for the make.fun bounty — play it, fork it, make it better.
https://make.fun/?ref=01wh7qnm
