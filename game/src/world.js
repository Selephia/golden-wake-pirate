// Golden Wake — the charted sea. One job: build the world the ship sails
// on: islands, ports with their own prices, reefs, and the chart dressing
// (soundings, rhumb lines, compass rose anchor) the screenshots show.
import { WORLD_W, WORLD_H, GOODS, PORT_NAMES } from './config.js';
import { mulberry32, range, pick } from './random.js';

export function makeWorld(seed) {
  const rng = mulberry32(seed);
  const islands = [];
  const spots = [
    { x: 560, y: 480, r: 150, port: 0 },
    { x: 2950, y: 520, r: 170, port: 1 },
    { x: 640, y: 1980, r: 160, port: 2 },
    { x: 2920, y: 1960, r: 180, port: 3 },
    { x: 1780, y: 350, r: 110, port: -1 },
    { x: 1810, y: 2050, r: 120, port: -1 },
    { x: 330, y: 1180, r: 90, port: -1 },
    { x: 3260, y: 1220, r: 95, port: -1 },
  ];
  for (const s of spots) {
    const palms = Math.floor(range(rng, 3, 8));
    const blob = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      blob.push({ a, r: s.r * range(rng, 0.72, 1.05) });
    }
    islands.push({ ...s, palms, blob, name: s.port >= 0 ? PORT_NAMES[s.port] : '' });
  }

  const ports = islands
    .filter((i) => i.port >= 0)
    .map((isle) => {
      const prices = {};
      for (const g of GOODS) {
        // Each port loves one good and hates another: trade means sailing.
        const tilt = pick(rng, [0.7, 0.85, 1.15, 1.3]);
        prices[g.id] = Math.max(4, Math.round(g.base * tilt));
      }
      return {
        name: isle.name,
        x: isle.x,
        y: isle.y,
        r: isle.r,
        dockR: isle.r + 95,
        prices,
        stock: Object.fromEntries(GOODS.map((g) => [g.id, Math.floor(range(rng, 4, 14))])),
      };
    });

  const reefs = [];
  for (let i = 0; i < 14; i++) {
    reefs.push({ x: range(rng, 200, WORLD_W - 200), y: range(rng, 200, WORLD_H - 200), r: range(rng, 26, 60) });
  }

  // Chart dressing: depth soundings scattered on open water.
  const soundings = [];
  for (let i = 0; i < 46; i++) {
    soundings.push({ x: range(rng, 120, WORLD_W - 120), y: range(rng, 120, WORLD_H - 120), d: Math.floor(range(rng, 4, 42)) });
  }

  return { islands, ports, reefs, soundings, w: WORLD_W, h: WORLD_H };
}

export function portAt(world, x, y) {
  for (const p of world.ports) {
    if (Math.hypot(x - p.x, y - p.y) < p.dockR) return p;
  }
  return null;
}

export function nearestPort(world, x, y) {
  let best = null;
  let bd = Infinity;
  for (const p of world.ports) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return { port: best, dist: bd };
}

export function onLand(world, x, y) {
  for (const isle of world.islands) {
    if (Math.hypot(x - isle.x, y - isle.y) < isle.r * 0.86) return true;
  }
  return false;
}
