// Golden Wake — sailing. One job: the ship's helm. Wind decides how fast
// each point of sail is; cargo and crew decide how much of that speed the
// ship keeps.
import { SHIP, ARC_RANGE } from './config.js';
import { clamp, angleDiff, lerp } from './random.js';
import { onLand } from './world.js';

export function makeWind() {
  return { dir: -Math.PI * 0.78, strength: 0.75, gust: 0, gustT: 0 };
}

export function updateWind(wind, dt, time) {
  // Slow veer plus gusts: sailing is reading the wind, not fighting it.
  wind.dir += Math.sin(time * 0.021) * 0.02 * dt;
  wind.gustT -= dt;
  if (wind.gustT <= 0) {
    wind.gust = (Math.random() - 0.35) * 0.5;
    wind.gustT = 4 + Math.random() * 5;
  }
  wind.strength = clamp(0.62 + Math.sin(time * 0.05) * 0.16 + wind.gust * 0.3, 0.3, 1);
}

export function pointOfSailFactor(heading, windDir) {
  // 0 = dead into the wind (in irons), 1 = running before it.
  const rel = Math.abs(angleDiff(heading, windDir));
  if (rel < 0.35) return 0.08; // in irons: barely moving
  if (rel < 1.1) return 0.55; // close reach
  if (rel < 2.2) return 0.95; // beam reach: fastest
  return 1.0; // running
}

export function cargoSpeedFactor(ship) {
  const load = cargoWeight(ship) / ship.holdCap;
  return 1 - load * 0.35;
}

export function cargoWeight(ship) {
  let w = 0;
  for (const id in ship.cargo) w += ship.cargo[id] * (GOOD_WEIGHT[id] || 1);
  return w;
}

// Weight per unit of cargo, by good. Timber is heavy: it pays, and it slows.
export const GOOD_WEIGHT = { rum: 1, silk: 1, spice: 1, timber: 2, sugar: 1 };

export function createShip(x, y) {
  return {
    x, y, heading: -Math.PI * 0.25, speed: 0, sail: 2,
    hull: 100, maxHull: 100, gold: 320, crew: 10, cargo: {},
    holdCap: 40, notoriety: 0, sunk: 0, reload: 0, wake: [],
  };
}

export function updateShip(ship, wind, input, dt, world, inStorm) {
  const turn = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const speedFactor = Math.max(0.15, Math.min(1, Math.abs(ship.speed) / 60 + 0.25));
  ship.heading += turn * SHIP.turnRate * speedFactor * dt;

  const sailTarget = SHIP.sailLevels[ship.sail] * SHIP.maxSpeed;
  const windFactor = pointOfSailFactor(ship.heading, wind.dir);
  const target = sailTarget * windFactor * wind.strength * cargoSpeedFactor(ship)
    * (inStorm ? 1.25 : 1);
  ship.speed = lerp(ship.speed, target, 1 - Math.exp(-SHIP.drag * dt));
  if (Math.abs(ship.speed) < 0.4) ship.speed = 0;

  const nx = ship.x + Math.cos(ship.heading) * ship.speed * dt;
  const ny = ship.y + Math.sin(ship.heading) * ship.speed * dt;
  if (!onLand(world, nx, ny)) {
    ship.x = nx;
    ship.y = ny;
  } else {
    // Ran aground: bounce off the shore, lose a little hull.
    ship.speed *= -0.25;
    ship.hull = Math.max(1, ship.hull - 2 * dt * 10);
  }
  ship.x = clamp(ship.x, 60, world.w - 60);
  ship.y = clamp(ship.y, 60, world.h - 60);

  ship.wake.push({ x: ship.x, y: ship.y, a: 0.5 });
  if (ship.wake.length > 26) ship.wake.shift();
  for (const w of ship.wake) w.a *= 1 - dt * 0.5;
  if (ship.reload > 0) ship.reload -= dt;
}

export function windArrow(wind) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const deg = ((wind.dir * 180) / Math.PI + 90 + 360) % 360;
  return names[Math.round(deg / 45) % 8];
}

export { ARC_RANGE };
