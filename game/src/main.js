// Starlight Survey — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. The game moves between four screens: title, play, paused and over.
//
// ?seed=N fixes the map. ?shot=start|play|discovery|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, FUEL, MISSION, SCAN, STEP } from './config.js';
import { createWorld, distance, nearestPlanet, planetAt } from './world.js';
import { createShip, driftShip, steerToward, thrustShip } from './ship.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { addLogEntry, discoveryText } from './log.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

/** Small WebAudio blips, made with oscillators only — no audio files, no network. */
let audioCtx = null;
function blip(freq, ms = 90, type = 'sine', gainValue = 0.05) {
  try {
    if (typeof window === 'undefined' || !window.AudioContext) return;
    if (!audioCtx) audioCtx = new window.AudioContext();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + ms / 1000);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + ms / 1000);
  } catch {
    // Sound is garnish: a browser without audio still plays the game.
  }
}

/** A fresh game: the map, a parked ship, full fuel and a four-minute window. */
export function createGame(seed) {
  const world = createWorld(seed);
  return {
    seed,
    world,
    ship: createShip(world.shipStart.x, world.shipStart.y),
    fuel: FUEL.max,
    credits: 0,
    timeLeft: MISSION.windowSeconds,
    elapsed: 0,
    screen: SCREEN_TITLE,
    log: [],
    scannedCount: 0,
    target: null,
    nearPlanet: null,
    scan: null,
    flash: null,
    docked: false,
    result: null,
  };
}

/** Back to the launch pad: a fresh map from the same seed, fuel full. */
export function resetGame(game) {
  const fresh = createGame(game.seed);
  Object.assign(game, fresh);
  game.screen = SCREEN_PLAY;
}

function startScan(game, planet) {
  game.scan = { planet, progress: 0 };
  addLogEntry(game, `Scanning ${planet.name}…`);
  blip(660, 90);
}

function completeScan(game) {
  const planet = game.scan.planet;
  planet.scanned = true;
  game.scannedCount += 1;
  game.credits += planet.credits;
  game.scan = null;
  addLogEntry(game, discoveryText(planet));
  game.flash = { text: `✦ DISCOVERED: ${planet.name} — ${planet.resource} (+${planet.credits} cr)`, timer: 3 };
  blip(880, 110);
  setTimeout(() => blip(1320, 140), 110);
}

function endGame(game, won, reason) {
  game.screen = SCREEN_OVER;
  game.result = { won, reason };
  game.scan = null;
  game.target = null;
  if (won) {
    addLogEntry(game, 'All six worlds surveyed — mission complete.');
    blip(523, 140);
    setTimeout(() => blip(659, 140), 150);
    setTimeout(() => blip(784, 220), 300);
  } else {
    addLogEntry(game, `Mission failed — ${reason}`);
    blip(196, 300, 'sawtooth', 0.04);
  }
}

/**
 * One fixed step of the live game. `input` is a plain snapshot:
 * { tx, ty, scan, confirm, pause, click } — thrust components, whether the
 * scan / confirm / pause keys were pressed, and a click point or null.
 */
export function stepGame(game, input, dt) {
  if (game.screen === SCREEN_TITLE) {
    game.elapsed += dt;
    if (input.confirm) {
      resetGame(game);
      addLogEntry(game, 'Survey launched from Meridian Station.');
      blip(440, 90);
    }
    return;
  }
  if (game.screen === SCREEN_PAUSED) {
    if (input.pause || input.confirm) game.screen = SCREEN_PLAY;
    return;
  }
  if (game.screen === SCREEN_OVER) {
    if (input.confirm) {
      const seed = game.seed;
      Object.assign(game, createGame(seed));
      game.screen = SCREEN_TITLE;
    }
    return;
  }

  // --- play ---
  game.elapsed += dt;
  game.timeLeft -= dt;

  if (input.pause) {
    game.screen = SCREEN_PAUSED;
    return;
  }

  // A click scans a planet in range, or sets a waypoint to fly to.
  if (input.click) {
    const clicked = planetAt(game.world.planets, input.click.x, input.click.y, SCAN.rangeExtra);
    if (clicked && !clicked.scanned && distance(game.ship.x, game.ship.y, clicked.x, clicked.y) <= clicked.radius + SCAN.rangeExtra) {
      startScan(game, clicked);
      game.target = null;
    } else {
      game.target = { x: input.click.x, y: input.click.y };
    }
  }

  // Keyboard thrust wins over the waypoint autopilot.
  let burn = 0;
  const keyThrust = input.tx !== 0 || input.ty !== 0;
  if (keyThrust) {
    game.target = null;
    if (game.fuel > 0) burn = thrustShip(game.ship, input.tx, input.ty, dt);
  } else if (game.target) {
    const steer = steerToward(game.ship, game.target.x, game.target.y);
    if ((steer.x !== 0 || steer.y !== 0) && game.fuel > 0) {
      burn = thrustShip(game.ship, steer.x, steer.y, dt);
    } else if (steer.x === 0 && steer.y === 0) {
      game.target = null;
    }
  }
  game.fuel = Math.max(0, game.fuel - burn);
  driftShip(game.ship, dt);

  // What is nearby, for the hint line and the scan key.
  const near = nearestPlanet(game.world.planets, game.ship.x, game.ship.y);
  game.nearPlanet = near.gap <= SCAN.rangeExtra ? near.planet : null;

  if (input.scan && game.nearPlanet && !game.nearPlanet.scanned && !game.scan) {
    startScan(game, game.nearPlanet);
  }

  // A scan in progress: it needs the ship to stay in range.
  if (game.scan) {
    const planet = game.scan.planet;
    if (distance(game.ship.x, game.ship.y, planet.x, planet.y) > planet.radius + SCAN.rangeExtra) {
      addLogEntry(game, `Scan of ${planet.name} interrupted — drifted out of range.`);
      game.scan = null;
    } else {
      game.scan.progress += dt;
      if (game.scan.progress >= SCAN.seconds) completeScan(game);
    }
  }

  // Docked at Meridian Station: refuel, and only here.
  const stationGap = distance(game.ship.x, game.ship.y, game.world.station.x, game.world.station.y);
  const dockedNow = stationGap <= FUEL.dockDistance;
  if (dockedNow) {
    if (!game.docked) addLogEntry(game, 'Docked at Meridian Station — refuelling.');
    game.docked = true;
    game.fuel = Math.min(FUEL.max, game.fuel + FUEL.refuelPerSecond * dt);
  } else {
    game.docked = false;
  }

  if (game.flash) {
    game.flash.timer -= dt;
    if (game.flash.timer <= 0) game.flash = null;
  }

  // --- win / lose ---
  if (game.scannedCount >= MISSION.planetsToWin) {
    endGame(game, true, 'Every world surveyed. The atlas is complete.');
    return;
  }
  if (game.fuel <= 0 && !dockedNow) {
    endGame(game, false, 'Out of fuel, adrift far from Meridian Station.');
    return;
  }
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endGame(game, false, `The survey window closed with ${game.scannedCount} of 6 worlds surveyed.`);
  }
}

// ---- screenshot scenes: the real game, played forward by an autopilot ----

/** Steer toward the nearest unscanned planet; detour to the station when fuel runs low. */
function autopilot(game) {
  if (game.fuel < 35 && !game.docked) {
    return steerToward(game.ship, game.world.station.x, game.world.station.y);
  }
  const next = game.world.planets.find((planet) => !planet.scanned);
  if (!next) return { x: 0, y: 0 };
  const dist = distance(game.ship.x, game.ship.y, next.x, next.y);
  if (dist <= next.radius + SCAN.rangeExtra * 0.6) return { x: 0, y: 0 };
  return steerToward(game.ship, next.x, next.y);
}

function idleInput() {
  return { tx: 0, ty: 0, scan: false, confirm: false, pause: false, click: null };
}

/**
 * Set `game` to the named scene (start, play, discovery or end; any other
 * name is start) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  Object.assign(game, createGame(game.seed));
  if (name !== 'play' && name !== 'discovery' && name !== 'end') {
    game.screen = SCREEN_TITLE;
    for (let i = 0; i < 5 / STEP; i += 1) stepGame(game, idleInput(), STEP);
    game.screen = SCREEN_TITLE;
    return SCREEN_TITLE;
  }
  game.screen = SCREEN_PLAY;
  addLogEntry(game, 'Survey launched from Meridian Station.');
  // The play scene is a slice of mid-mission: stop once a world or two is
  // surveyed and some fuel is spent, well before the mission can end.
  const limit = name === 'end' ? MISSION.windowSeconds : name === 'play' ? 40 : 60;
  for (let i = 0; i < limit / STEP; i += 1) {
    const input = idleInput();
    const steer = autopilot(game);
    input.tx = steer.x;
    input.ty = steer.y;
    if (game.nearPlanet && !game.nearPlanet.scanned && !game.scan) input.scan = true;
    // A slow ship scans better: stop thrusting while a scan runs.
    if (game.scan) { input.tx = 0; input.ty = 0; }
    const before = game.scannedCount;
    stepGame(game, input, STEP);
    if (name === 'discovery' && game.scannedCount > before) break;
    if (name === 'play' && game.scannedCount >= 1 && game.elapsed > 18) break;
    if (game.screen === SCREEN_OVER) break;
  }
  // The play scene should show fuel actually used and a couple of discoveries.
  if (name === 'play' && game.scannedCount < 1) {
    // The autopilot never got there in 60 s: keep stepping until it scans one.
    for (let i = 0; i < 120 / STEP && game.scannedCount < 1; i += 1) {
      const input = idleInput();
      const steer = autopilot(game);
      input.tx = steer.x;
      input.ty = steer.y;
      if (game.nearPlanet && !game.nearPlanet.scanned && !game.scan) input.scan = true;
      if (game.scan) { input.tx = 0; input.ty = 0; }
      stepGame(game, input, STEP);
      if (game.screen === SCREEN_OVER) break;
    }
  }
  return game.screen;
}

// ---- DOM boot ----

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const screen = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  return screen;
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function snapshot() {
    const dir = input.direction();
    const actions = input.takeActions();
    return {
      tx: dir.x,
      ty: dir.y,
      scan: Boolean(actions & ACTION_SCAN),
      confirm: Boolean(actions & ACTION_CONFIRM),
      pause: Boolean(actions & ACTION_PAUSE),
      click: input.takeClick(),
    };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const wasOver = game.screen === SCREEN_OVER;
    while (accumulator >= STEP) {
      stepGame(game, snapshot(), STEP);
      accumulator -= STEP;
      // The over and paused screens need no catch-up steps; the next frame
      // still steps them once, so a confirm or resume key is never lost.
      if (game.screen === SCREEN_OVER || game.screen === SCREEN_PAUSED) {
        accumulator = 0;
        break;
      }
    }
    if (game.screen === SCREEN_OVER && !wasOver) {
      if (game.credits > best) {
        best = game.credits;
        saveBest(best);
      }
      announce(game.result && game.result.won
        ? `Mission complete. ${game.credits} credits, ${game.scannedCount} of 6 worlds surveyed.`
        : `Mission failed. ${game.credits} credits, ${game.scannedCount} of 6 worlds surveyed.`);
    }
    renderer.draw(game, best);
  }

  // Leaving the tab pauses a running game rather than letting the window run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREEN_PLAY) {
      game.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Starlight Survey. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
