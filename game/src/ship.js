// Starlight Survey — the ship: thrust, drift and fuel. Thrust is the only
// thing that burns fuel, so every burn is a choice about the route home.

import { FIELD, FUEL, SHIP } from './config.js';

/** A fresh ship, parked at the given start point, at rest. */
export function createShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false };
}

/**
 * Fire the thrusters in direction (dx, dy) for dt seconds. Returns the fuel
 * burned; the caller deducts it. A zero direction burns nothing.
 */
export function thrustShip(ship, dx, dy, dt) {
  const length = Math.hypot(dx, dy);
  if (length === 0 || dt <= 0) {
    ship.thrusting = false;
    return 0;
  }
  const nx = dx / length;
  const ny = dy / length;
  ship.vx += nx * SHIP.accel * dt;
  ship.vy += ny * SHIP.accel * dt;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.thrusting = true;
  return FUEL.burnPerSecond * dt;
}

/** Coast: drag slows the ship, then it moves. The field's edge bounces it softly. */
export function driftShip(ship, dt) {
  const keep = Math.exp(-SHIP.drag * dt);
  ship.vx *= keep;
  ship.vy *= keep;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }
}

/** Current speed, for the HUD and for deciding when a scan is safe. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/**
 * Steer toward a point the way an autopilot would: aim for a speed that
 * shrinks as the target nears, so the ship brakes instead of overshooting.
 * Returns a thrust direction (or 0, 0 when it should coast).
 */
export function steerToward(ship, tx, ty) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < SHIP.arriveDistance) return { x: 0, y: 0 };
  const wantSpeed = Math.min(SHIP.maxSpeed * 0.62, dist * 1.1);
  const wantVx = (dx / dist) * wantSpeed;
  const wantVy = (dy / dist) * wantSpeed;
  const steerX = wantVx - ship.vx;
  const steerY = wantVy - ship.vy;
  if (Math.hypot(steerX, steerY) < 12) return { x: 0, y: 0 };
  return { x: steerX, y: steerY };
}
