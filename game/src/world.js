// Starlight Survey — the map: a seeded starfield, six survey worlds and
// Meridian Station. The same seed always builds the same map, which is what
// makes the screenshot scenes repeatable.

import { FIELD, PLANETS, STATION } from './config.js';

/** A small seeded random number generator (mulberry32). */
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Straight-line distance between two points. */
export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Build the whole map from a seed: stars, nebula blobs, planets and the station. */
export function createWorld(seed) {
  const random = createRandom(seed);
  const stars = [];
  for (let i = 0; i < 240; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 0.6 + random() * 1.8,
      twinkle: random() * Math.PI * 2,
      tint: random() < 0.12 ? '#ffd166' : random() < 0.24 ? '#7dd3fc' : '#ffffff',
    });
  }
  const nebulae = [
    { x: 220 + random() * 60, y: 140 + random() * 60, r: 190, color: 'nebulaA' },
    { x: 1020 + random() * 60, y: 130 + random() * 60, r: 170, color: 'nebulaB' },
    { x: 880 + random() * 60, y: 580 + random() * 60, r: 180, color: 'nebulaC' },
  ];
  const planets = PLANETS.map((def) => {
    const jitterX = (random() - 0.5) * 36;
    const jitterY = (random() - 0.5) * 36;
    const craters = [];
    const craterCount = 3 + Math.floor(random() * 3);
    for (let i = 0; i < craterCount; i += 1) {
      const angle = random() * Math.PI * 2;
      const reach = random() * 0.55;
      craters.push({
        x: Math.cos(angle) * reach,
        y: Math.sin(angle) * reach,
        r: 0.12 + random() * 0.16,
      });
    }
    return {
      ...def,
      x: def.x + jitterX,
      y: def.y + jitterY,
      craters,
      scanned: false,
    };
  });
  return {
    seed,
    stars,
    nebulae,
    planets,
    station: { ...STATION },
    /** Where the ship starts: parked beside Meridian Station, fuel full. */
    shipStart: { x: STATION.x + 52, y: STATION.y + 30 },
  };
}

/** The nearest planet to a point, and how far away its edge is. */
export function nearestPlanet(planets, x, y) {
  let best = null;
  let bestGap = Infinity;
  for (const planet of planets) {
    const gap = distance(x, y, planet.x, planet.y) - planet.radius;
    if (gap < bestGap) {
      bestGap = gap;
      best = planet;
    }
  }
  return { planet: best, gap: bestGap };
}

/** The planet whose disc (or scan ring) a point falls inside, if any. */
export function planetAt(planets, x, y, extra) {
  for (const planet of planets) {
    if (distance(x, y, planet.x, planet.y) <= planet.radius + extra) return planet;
  }
  return null;
}
