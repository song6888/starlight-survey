// Starlight Survey — every tuning number, planet and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The survey window: survey every planet before this runs out, or the mission fails. */
export const MISSION = {
  windowSeconds: 210,
  /** Credits are a score, not a second win condition: surveying all six worlds wins. */
  planetsToWin: 6,
};

export const SHIP = {
  radius: 13,
  /** Acceleration while thrusting, pixels per second squared. */
  accel: 240,
  maxSpeed: 230,
  /** Velocity retained per second of coasting: the drift you can see and feel. */
  drag: 0.35,
  /** How close the ship must be to a waypoint before it stops thrusting. */
  arriveDistance: 26,
};

export const FUEL = {
  max: 100,
  /** Fuel burned per second of thrust. */
  burnPerSecond: 12,
  /** Fuel restored per second while docked at Meridian Station. */
  refuelPerSecond: 35,
  /** Distance from the station's centre inside which the ship is docked. */
  dockDistance: 64,
  /** Below this, the HUD fuel bar turns red and the pilot is warned. */
  lowWarning: 30,
};

export const SCAN = {
  /** A planet can be scanned from its edge plus this many pixels. */
  rangeExtra: 85,
  /** Seconds a scan takes; drifting out of range cancels it. */
  seconds: 1.5,
};

/** Home base. Refuel happens only here, so every route is a decision about coming back. */
export const STATION = { name: 'Meridian Station', x: 640, y: 360, radius: 26 };

/**
 * The six survey worlds. Positions are the map's skeleton (a seeded jitter of
 * up to 18 px is added at world creation); credits grow with distance from
 * Meridian Station, so the far worlds are worth the longer, thirstier trip.
 */
export const PLANETS = [
  {
    id: 'pyralis', name: 'Pyralis', kind: 'Ember world',
    color: '#e8703a', dark: '#8a3a16', x: 640, y: 148, radius: 26,
    resource: 'Helium-3 vents', credits: 40,
    blurb: 'Rivers of cooling lava vent helium-3 into the thin air.',
  },
  {
    id: 'thessa', name: 'Thessa', kind: 'Ocean world',
    color: '#3fa8d8', dark: '#1d5f86', x: 902, y: 218, radius: 30,
    resource: 'Abyssal kelp forests', credits: 60,
    blurb: 'Kelp forests glow beneath a planet-wide shallow sea.',
  },
  {
    id: 'kethra', name: 'Kethra', kind: 'Crystal world',
    color: '#b678e8', dark: '#6d3a9e', x: 418, y: 562, radius: 24,
    resource: 'Resonant crystal shards', credits: 80,
    blurb: 'The whole crust hums: crystals that sing back at the scanner.',
    ring: true,
  },
  {
    id: 'vireo', name: 'Vireo', kind: 'Jungle world',
    color: '#5fbf6a', dark: '#2f7a3c', x: 1052, y: 482, radius: 32,
    resource: 'Spore-canopy samples', credits: 110,
    blurb: 'A single canopy covers the continent; spores drift for miles.',
  },
  {
    id: 'nymara', name: 'Nymara', kind: 'Ice world',
    color: '#a8d8e8', dark: '#5f8fa8', x: 228, y: 198, radius: 28,
    resource: 'Frozen methane lakes', credits: 140,
    blurb: 'Methane lakes freeze in perfect mirrors under aurora skies.',
  },
  {
    id: 'ostryn', name: 'Ostryn', kind: 'Storm world',
    color: '#e8b73a', dark: '#96721c', x: 178, y: 602, radius: 34,
    resource: 'Storm-forged alloys', credits: 180,
    blurb: 'Lightning forges alloys no furnace can make. Worth the trip.',
    ring: true,
  },
];

export const PALETTE = {
  backdrop: '#04060f',
  nebulaA: '#1a2440',
  nebulaB: '#2a1a3a',
  nebulaC: '#0f2a2a',
  panel: 'rgba(8, 14, 30, 0.88)',
  panelBorder: '#2e4a6e',
  text: '#e8eef7',
  muted: '#93a5bd',
  accent: '#ffd166',
  fuelOk: '#4ade80',
  fuelLow: '#fbbf24',
  fuelEmpty: '#f87171',
  station: '#ffd166',
  scanRing: '#7dd3fc',
  ship: '#f2f5f9',
  flame: '#fb923c',
  logText: '#c7d6ea',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best credits total is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-survey.best';
