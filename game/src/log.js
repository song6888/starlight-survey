// Starlight Survey — the discovery log: every scan and event the pilot
// should remember, and the words the end screen summarises.

/** Append an entry to the game's log, stamped with the mission clock. */
export function addLogEntry(game, text) {
  game.log.push({ time: game.elapsed, text });
  if (game.log.length > 40) game.log.splice(0, game.log.length - 40);
}

/** The line a completed scan writes: what was found and what it paid. */
export function discoveryText(planet) {
  return `Surveyed ${planet.name} — ${planet.resource} (+${planet.credits} cr)`;
}

/** The last few log lines, newest last, for the log panel. */
export function recentLogLines(game, count = 8) {
  return game.log.slice(-count).map((entry) => `${formatClock(entry.time)}  ${entry.text}`);
}

/** Mission time as M:SS. */
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest < 10 ? '0' : ''}${rest}`;
}

/** The end screen's summary: one line per surveyed world, in survey order. */
export function summaryLines(game) {
  return game.world.planets
    .filter((planet) => planet.scanned)
    .map((planet) => `${planet.name} — ${planet.resource} (+${planet.credits} cr)`);
}
