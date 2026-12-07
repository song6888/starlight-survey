# Verification — Starlight Survey

Work directory: `~/workspace/goals/make-fun/space-exploration/`
Competition: `best-space-exploration-game-20261204-1200` — "Make the best space exploration game", $175, deadline 2026-12-07 12:00 UTC.
Date: 2026-12-07. Node v24.22.1. Nothing submitted, nothing pushed, nothing signed.

## 1. Game rules (scripted playthrough in a DOM/canvas shim, `node /tmp/space-playtest.mjs`)

All 12 playtests PASSED:

| Test | Result |
|---|---|
| Title launches on confirm | PASS — fuel 100, window 210 s |
| Thrust burns fuel and drift decays | PASS — 1 s thrust burns 12 fuel; coasting speed decays |
| Scan completes and pays credits | PASS — Pyralis +40 cr, log entry, discovery banner |
| Scan interrupted out of range | PASS — scan cancelled, 0 credits, logged |
| Click scans in range, waypoints otherwise | PASS — click on planet scans; click elsewhere flies the ship there |
| Refuel only at Meridian Station | PASS — docked: 20 → 55+ fuel in 1 s; open space: no refuel |
| Fuel zero away from station loses | PASS — "Out of fuel, adrift far from Meridian Station." |
| Survey window expiry loses | PASS — mission failed at 0:00 |
| Pause and resume | PASS — clock frozen while paused |
| Full mission wins with 610 credits | PASS — all 6 worlds, 40+60+80+110+140+180 = 610 cr, time left |
| Shot scenes stage correctly | PASS — start=title, play=play (3 surveyed, fuel 49), discovery=play with flash banner, end=over won with 610 cr; end scene deterministic across runs |
| Renderer draws title/play/over | PASS — no throws on any screen |

Two real issues found and fixed during testing:
- The first tuning let the autopilot win the whole mission in 23 s, so the
  `play` shot staged as `over`. Retuned (accel 330→240, max speed 340→230,
  fuel burn 7→12/s, scan 1.2→1.5 s, window 240→210 s, dock distance 78→64)
  and capped the play scene at 40 s / first survey past 18 s. Autopilot now
  wins in ~31 s with fuel at 44 — a human pilot, who brakes late and
  overshoots, faces a real fuel and time decision.
- A playtest assertion assumed the ship starts away from the station; it
  starts docked beside it (distance ~60 < dock 64), so it correctly refuels
  there. The test was fixed, not the game.

## 2. Syntax + caps

- `node --check` on all 7 game modules (`config`, `world`, `ship`, `input`,
  `log`, `render`, `main`): OK. No inline script in `index.html`.
- No external references in `game/`: grep for `http://`, `https://` and
  `//host` returns nothing. The only `http://` strings in the repo are the
  kit's own `serve.ts` localhost dev server and the README's localhost URLs.
- `game/index.html` 839 bytes (≤ 1 MiB); `game/` 41,283 bytes in 8 files
  (≤ 48 MiB, ≤ 993 files); 0 symlinks; no `node_modules`; no build step.
- `serve.ts` verified live: `node serve.ts` serves `/` (200, 839 B),
  `/src/main.js` (200) and `/?shot=start&seed=1` (200).

## 3. Official build (`main.ts`)

- Test copy at `/tmp/space-out-test` (repo + the kit starter's 3 screenshots
  as TEMPORARY stand-ins in /tmp only — never in the real repo's
  `screenshots/`): `MAKEFUN_OUTPUT_DIR=/tmp/space-out-test/out node main.ts`
  → BUILD OK.
- `dossier.json` 129,162 bytes, schema `makefun/dossier/v1`, contains the
  game sources and the screenshots.
- Run twice from two separate copies: both `dossier.json` files
  sha256 `380c383fb61e1c1ba6abf734e1deb1b872fe466bb1208746b6c44c31398863b4`
  — BYTE-IDENTICAL. `game/` identical too.

## 4. Screenshot scenes (`shots.json`, seed 1)

| Shot | URL | Staged state |
|---|---|---|
| 1-start.jpg | `?shot=start&seed=1` | Title + how-to-play over the map, fuel 100 |
| 2-play.jpg | `?shot=play&seed=1` | Mid-flight, 3 surveyed, 180 cr, fuel 49, log entries |
| 3-discovery.jpg | `?shot=discovery&seed=1` | Just-scanned Pyralis, discovery banner + log |
| 4-end.jpg | `?shot=end&seed=1` | Mission complete, 610 cr, 6/6 worlds, summary list |

## 5. Known gaps — screenshots pending

`screenshots/` in the repo is intentionally EMPTY. Real screenshots of the
game's own code must be taken in a desktop browser at the four URLs above
(1280×720, each ≤ 256 KiB, long side ≤ 1280, short side ≥ 480) and placed
in `screenshots/` as `1-start.jpg`, `2-play.jpg`, `3-discovery.jpg`,
`4-end.jpg` before submission. The kit starter's screenshots were used only
as temporary stand-ins in the /tmp build test and are not in the repo.
The game code itself is fully verified by the playthrough tests above, and
the staged scenes were verified to render (renderer smoke test) — but no
pixels have been eyeballed in a real browser yet. Retake/verify the shots
in a real browser before submitting; the `?shot=` scenes are deterministic
(seed 1), so the frames will match what the playtest staged.
