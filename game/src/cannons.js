// Golden Wake — cannons. One job: the broadside. Two arcs drawn on the
// water show where the guns reach; a volley flies along them, splashes or
// hits, and the crew's reload decides when the next one comes.
import { BALL_SPEED, ARC_RANGE, ARC_HALF_ANGLE, PALETTE } from './config.js';
import { angleDiff, dist } from './random.js';
import { crewReloadSeconds } from './crew-cargo.js';

export function broadsideDirs(heading) {
  return [heading + Math.PI / 2, heading - Math.PI / 2];
}

export function enemyInArc(ship, target) {
  const d = dist(ship.x, ship.y, target.x, target.y);
  if (d > ARC_RANGE || d < 40) return null;
  const aim = Math.atan2(target.y - ship.y, target.x - ship.x);
  for (const dir of broadsideDirs(ship.heading)) {
    if (Math.abs(angleDiff(aim, dir)) < ARC_HALF_ANGLE) return dir;
  }
  return null;
}

export function fireBroadside(state, dir) {
  const ship = state.ship;
  if (ship.reload > 0) return false;
  ship.reload = crewReloadSeconds(ship);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const spread = (i - (n - 1) / 2) * 0.1;
    const a = dir + spread;
    const bx = ship.x + Math.cos(dir) * 46;
    const by = ship.y + Math.sin(dir) * 46;
    state.balls.push({
      x: bx, y: by,
      vx: Math.cos(a) * BALL_SPEED + Math.cos(ship.heading) * ship.speed * 0.4,
      vy: Math.sin(a) * BALL_SPEED + Math.sin(ship.heading) * ship.speed * 0.4,
      life: ARC_RANGE / BALL_SPEED + 0.25, from: 'player', hit: false,
    });
  }
  for (let i = 0; i < 10; i++) {
    state.particles.push({
      x: ship.x + Math.cos(dir) * 52, y: ship.y + Math.sin(dir) * 52,
      vx: Math.cos(dir + (Math.random() - 0.5)) * 120,
      vy: Math.sin(dir + (Math.random() - 0.5)) * 120,
      life: 0.5 + Math.random() * 0.4, kind: 'smoke', size: 7 + Math.random() * 8,
    });
  }
  state.sfx.boom();
  return true;
}

export function updateBalls(state, dt) {
  const ship = state.ship;
  for (const b of state.balls) {
    if (b.hit) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    const targets = b.from === 'player' ? state.enemies : [ship];
    for (const t of targets) {
      if (t.sunk) continue;
      if (dist(b.x, b.y, t.x, t.y) < 34) {
        b.hit = true;
        t.hull -= b.from === 'player' ? 12 : 8;
        for (let i = 0; i < 8; i++) {
          state.particles.push({
            x: b.x, y: b.y,
            vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
            life: 0.4, kind: 'spark', size: 3,
          });
        }
        if (b.from === 'player') {
          state.sfx.splash();
          if (t.hull <= 0) sinkEnemy(state, t);
        } else {
          state.sfx.splash();
          addMessage(state, `Hit! Hull ${Math.max(0, Math.round(ship.hull))}`);
        }
        break;
      }
    }
    if (b.life <= 0 && !b.hit) {
      b.hit = true;
      for (let i = 0; i < 6; i++) {
        state.particles.push({
          x: b.x, y: b.y,
          vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60,
          life: 0.6, kind: 'splash', size: 5 + Math.random() * 6,
        });
      }
    }
  }
  state.balls = state.balls.filter((b) => !b.hit && b.life > 0);
}

function sinkEnemy(state, e) {
  e.sunk = true;
  const loot = 90 + Math.floor(Math.random() * 90);
  state.ship.gold += loot;
  state.ship.notoriety += 1;
  for (let i = 0; i < 26; i++) {
    state.particles.push({
      x: e.x, y: e.y,
      vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200,
      life: 0.9 + Math.random() * 0.7, kind: i % 3 ? 'smoke' : 'spark', size: 6 + Math.random() * 10,
    });
  }
  addMessage(state, `${e.name} sunk! +${loot} gold in plunder`);
  state.sfx.boom();
  state.sfx.coin();
}

export function addMessage(state, text) {
  state.messages.unshift(text);
  if (state.messages.length > 4) state.messages.pop();
}

// The arcs themselves: translucent fans on the water, port and starboard,
// with a dashed rim and range ticks. This is the fourth element the
// screenshots must show, so it is drawn bold and always.
export function drawCannonArcs(ctx, state) {
  const ship = state.ship;
  const cam = state.camera;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  for (const dir of broadsideDirs(ship.heading)) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, ARC_RANGE, dir - ARC_HALF_ANGLE, dir + ARC_HALF_ANGLE);
    ctx.closePath();
    ctx.fillStyle = PALETTE.arcFill;
    ctx.fill();
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.arcLine;
    ctx.stroke();
    ctx.setLineDash([]);
    // Range ticks along the rim.
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.7)';
    ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i++) {
      const a = dir + i * (ARC_HALF_ANGLE / 2.4);
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * (ARC_RANGE - 14), sy + Math.sin(a) * (ARC_RANGE - 14));
      ctx.lineTo(sx + Math.cos(a) * ARC_RANGE, sy + Math.sin(a) * ARC_RANGE);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (ship.reload > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(43, 29, 14, 0.75)';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`RELOADING ${ship.reload.toFixed(1)}s`, sx, sy + 92);
    ctx.restore();
  }
}
