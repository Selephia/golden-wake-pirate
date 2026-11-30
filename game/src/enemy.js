// Golden Wake — enemy ships. One job: the sails on the horizon. Enemy
// captains patrol, chase when the player comes close, and fire their own
// broadsides when the player crosses their arcs.
import { ENEMY_NAMES, BALL_SPEED, ARC_RANGE, ARC_HALF_ANGLE } from './config.js';
import { angleDiff, dist, clamp } from './random.js';
import { enemyInArc } from './cannons.js';

export function spawnEnemies(world, seed) {
  const spots = [
    { x: world.w * 0.62, y: world.h * 0.3 },
    { x: world.w * 0.3, y: world.h * 0.62 },
    { x: world.w * 0.72, y: world.h * 0.72 },
  ];
  return spots.map((s, i) => ({
    name: ENEMY_NAMES[i % ENEMY_NAMES.length],
    x: s.x, y: s.y,
    heading: Math.PI * (0.2 + i * 0.3),
    speed: 0, hull: 36, maxHull: 36,
    state: 'patrol', waypoint: { x: s.x + 260, y: s.y + 120 },
    reload: 2 + i, sunk: false, flag: i % 2 ? 'red' : 'black',
  }));
}

export function updateEnemies(state, dt) {
  const ship = state.ship;
  for (const e of state.enemies) {
    if (e.sunk) continue;
    const d = dist(e.x, e.y, ship.x, ship.y);
    if (e.state === 'patrol' && d < 620) {
      e.state = 'chase';
    } else if (e.state === 'chase' && d > 900) {
      e.state = 'patrol';
    }

    let want;
    if (e.state === 'chase') {
      // Close to broadside range, then hold a parallel course and fire.
      const aim = Math.atan2(ship.y - e.y, ship.x - e.x);
      if (d > 300) want = aim;
      else want = aim + Math.PI / 2; // run alongside: bring guns to bear
    } else {
      const w = e.waypoint;
      if (dist(e.x, e.y, w.x, w.y) < 80) {
        e.waypoint = {
          x: clamp(e.x + (Math.random() - 0.5) * 700, 150, state.world.w - 150),
          y: clamp(e.y + (Math.random() - 0.5) * 700, 150, state.world.h - 150),
        };
      }
      want = Math.atan2(e.waypoint.y - e.y, e.waypoint.x - e.x);
    }
    const diff = angleDiff(want, e.heading);
    e.heading += clamp(diff, -0.9 * dt, 0.9 * dt);
    const targetSpeed = e.state === 'chase' ? 108 : 62;
    e.speed += (targetSpeed - e.speed) * Math.min(1, dt);
    e.x += Math.cos(e.heading) * e.speed * dt;
    e.y += Math.sin(e.heading) * e.speed * dt;
    e.x = clamp(e.x, 80, state.world.w - 80);
    e.y = clamp(e.y, 80, state.world.h - 80);

    e.reload -= dt;
    if (e.reload <= 0 && d < ARC_RANGE + 60) {
      const dir = enemyInArc(e, ship);
      if (dir !== null) {
        e.reload = 3.4 + Math.random();
        fireEnemyBroadside(state, e, dir);
      } else {
        e.reload = 0.5;
      }
    }
  }
}

function fireEnemyBroadside(state, e, dir) {
  for (let i = 0; i < 4; i++) {
    const spread = (i - 1.5) * 0.12;
    const a = dir + spread;
    state.balls.push({
      x: e.x + Math.cos(dir) * 44, y: e.y + Math.sin(dir) * 44,
      vx: Math.cos(a) * BALL_SPEED, vy: Math.sin(a) * BALL_SPEED,
      life: ARC_RANGE / BALL_SPEED + 0.25, from: 'enemy', hit: false,
    });
  }
  for (let i = 0; i < 8; i++) {
    state.particles.push({
      x: e.x + Math.cos(dir) * 50, y: e.y + Math.sin(dir) * 50,
      vx: Math.cos(dir + (Math.random() - 0.5)) * 100,
      vy: Math.sin(dir + (Math.random() - 0.5)) * 100,
      life: 0.5, kind: 'smoke', size: 6 + Math.random() * 7,
    });
  }
  state.sfx.boom();
}

export function liveEnemies(state) {
  return state.enemies.filter((e) => !e.sunk);
}
