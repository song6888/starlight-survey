# Starlight Survey
[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/song6888/starlight-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/song6888/starlight-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original 2D space exploration game that plays offline in a
desktop browser from its own files. No libraries, no network requests, no
external assets — vanilla JavaScript and one canvas.

## The game

You are a solo survey pilot with one ship, six uncharted worlds and a
three-and-a-half-minute survey window. Fly out from Meridian Station, scan
each planet to log its discovery and earn credits, and come home to refuel — thrust
burns fuel, and refuelling happens only at the station, so every route is
a decision. The farther worlds pay more: storm-forged Ostryn is worth
180 credits, ember-world Pyralis only 40.

**Win:** survey all six planets before the window ends.
**Lose:** run out of fuel away from the station, or let the window close.

## How to play

- **WASD / arrow keys** — thrust. Drift is real: the ship keeps its
  momentum, so brake early.
- **Mouse click** — fly to a planet (or any point), or scan a planet when
  you are in range of it.
- **SPACE** — scan a planet in range. A scan takes about a second; drift
  out of range and it is interrupted.
- **P / Esc** — pause.

The HUD always shows your fuel gauge, credits, the mission clock and how
many worlds you have surveyed. The discovery log on the right records
every scan, docking and discovery.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

Screenshot scenes (deterministic, seed 1):

- http://localhost:8080/?shot=start&seed=1 — title and how-to-play
- http://localhost:8080/?shot=play&seed=1 — mid-flight, three worlds surveyed, half a tank spent
- http://localhost:8080/?shot=discovery&seed=1 — a scan just completed
- http://localhost:8080/?shot=end&seed=1 — mission-complete summary

## Layout

- `game/index.html` — the page; loads the modules, nothing else.
- `game/src/config.js` — tuning, the planet table, colours.
- `game/src/world.js` — seeded map generation: stars, planets, station.
- `game/src/ship.js` — ship physics: thrust, drift, fuel burn.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render.js` — canvas drawing: space, planets, ship, HUD, screens.
- `game/src/log.js` — the discovery log and its wording.
- `game/src/main.js` — boot, the game loop, states, scan/collect logic.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored
  make.fun library.
- `serve.ts` — serves `game/` on http://localhost:8080 for local play.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`CHECKS.md` documents the verification: syntax checks, a scripted
playthrough in Node, the no-network grep, and the official build run
twice with byte-identical output.

## License

MIT — see `LICENSE`.
