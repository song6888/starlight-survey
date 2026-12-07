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
- `game/index.html` 839 bytes (≤ 1 MiB); `game/` 43,970 bytes in 8 files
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
- Rebuilt 2026-12-07 09:50 after the §6 render fixes, this time with the
  real four screenshots (same /tmp procedure, fresh copies
  `/tmp/space-out-test` and `/tmp/space-out-test2`): BUILD OK in both.
  `dossier.json` 448,497 bytes, both runs sha256
  `2c426f0590180bcb91674678e681ee63033482f9615107eebea855b9a35030f1`
  — BYTE-IDENTICAL. (Hash differs from the earlier run because the
  screenshots are now the real ones, not the kit starter stand-ins.)

## 4. Screenshot scenes (`shots.json`, seed 1)

| Shot | URL | Staged state |
|---|---|---|
| 1-start.jpg | `?shot=start&seed=1` | Title + how-to-play over the map, fuel 100 |
| 2-play.jpg | `?shot=play&seed=1` | Mid-flight, 3 surveyed, 180 cr, fuel 49, log entries |
| 3-discovery.jpg | `?shot=discovery&seed=1` | Just-scanned Pyralis, discovery banner + log |
| 4-end.jpg | `?shot=end&seed=1` | Mission complete, 610 cr, 6/6 worlds, summary list |

## 5. Real screenshots — in place and eyeballed

`screenshots/` now holds the real shots of the game's own code, taken in a
desktop browser at the four URLs above (1280×720 JPEG, each ≤ 256 KiB),
retaken 2026-12-07 09:49 after the §6 render fixes with
`hidden_files/shot-tools/shoot.mjs` (no page errors):

| Shot | Size | Staged state |
|---|---|---|
| 1-start.jpg | 76,513 B | Title + how-to-play over the map, fuel 100 |
| 2-play.jpg | 75,986 B | Mid-flight, 3 surveyed, 180 cr, fuel 49, log entries |
| 3-discovery.jpg | 76,167 B | Just-scanned Pyralis, discovery banner + log |
| 4-end.jpg | 72,830 B | Mission complete, 610 cr, 6/6 worlds, summary list |

## 6. Visual fixes — eyeballed defects, fixed in `game/src/render.js` only

No gameplay, rules or staged shot states changed. All 12 playtests still
pass (§1), `node --check` still OK on all 7 modules, still no `http://` /
`https://` in `game/`.

1. **Discovery-log lines clipped at the panel's right edge** — the old code
   drew `line.slice(0, 46)` unmeasured; the longest line is 323 px wide
   against a 276 px inner width. Fixed: `drawLogPanel` now word-wraps every
   line with `ctx.measureText` (continuation lines indented 14 px), keeps
   whole entries newest-first inside the same 8-row budget, and falls back
   to a proper `…` ellipsis for any single word wider than the panel
   (`wrapLogLine` / `ellipsize`). The panel was also narrowed
   (`LOG_WIDTH` 300 → 280, left edge now 988) so Thessa's resource line
   ("Abyssal kelp forests", ends ~975 at seed 1) clears it. Verified in
   2-play.jpg: every log line fits inside the panel, full discovery names
   and credit values readable ("Surveyed Thessa — Abyssal kelp forests
   (+60 cr)" wraps with "(+60 cr)" on the indented continuation line);
   Thessa's resource line is fully visible.
2. **Discovery banner overlapped planet labels** — the old banner sat at
   y 92–138, covering "✓ Pyralis" (3-discovery.jpg) and the end panel's top
   edge (4-end.jpg). Fixed: `drawFlash` now draws bottom-centre at
   y 648–694, above the footer hint line (baseline 706), sized to the
   measured text (≤ 760 px), and `draw` suppresses it entirely on the end
   screen. Verified in 3-discovery.jpg: the banner sits clear of all
   planet labels with the hint line fully legible beneath it; in 4-end.jpg
   there is no banner and the MISSION COMPLETE panel is the focus, with
   "✓ Pyralis" fully visible.
3. **Scan progress bar overlapped the planet name** — the old bar sat at
   planet.y − radius − 34, overlapping the name label at −radius − 10.
   Fixed: `drawScanRange` now draws the label and bar below the planet's
   resource line (label baseline +radius + 34, bar +radius + 40 to +58).
   Verified in 2-play.jpg: "Vireo" and "Jungle world" are fully clear;
   "SCANNING VIREO… 39%" and its bar sit underneath them.

Per-shot check after the fix (all four re-read at 1280×720): no text is
clipped at any panel edge; the banner covers no planet label; the scan bar
covers no planet name; every shot still shows the HUD (fuel / credits /
clock / surveyed), the map, and the log where applicable. 1-start.jpg is
byte-identical to before the fix, as expected — no title-screen rendering
changed.

Known, out-of-scope observations left as-is: the ship sprite can sit on a
planet's name label while parked there (3-discovery.jpg, "✓ Pyralis"); the
end screen dims the map behind the panel, so off-panel labels read faint;
the log now shows the newest ~4–5 entries in the play shot instead of 8,
because wrapped entries use two rows each within the same 8-row budget.
