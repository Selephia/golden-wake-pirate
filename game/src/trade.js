// Golden Wake — trade and storms. Two jobs in one file because both are
// the sea pushing back: ports where cargo turns into gold, and storm cells
// where the sea tries to take the ship.
import { GOODS, PALETTE, CREW_WAGE_HIRE, REPAIR_COST } from './config.js';
import { cargoWeight } from './sailing.js';
import { addCargo, cargoCount } from './crew-cargo.js';
import { roundRect } from './crew-cargo.js';
import { dist, clamp } from './random.js';

// ---- trade ----

export function openTrade(state, port) {
  state.mode = 'trade';
  state.trade = { port, buttons: [], hover: null };
  state.sfx.coin();
}

export function closeTrade(state) {
  state.mode = 'play';
  state.trade = null;
}

export function buyGood(state, id) {
  const t = state.trade;
  const port = t.port;
  const ship = state.ship;
  const good = GOODS.find((g) => g.id === id);
  const price = port.prices[id];
  if (port.stock[id] <= 0) return 'Sold out here';
  if (ship.gold < price) return 'Not enough gold';
  if (cargoWeight(ship) + good.weight > ship.holdCap) return 'Hold is full';
  ship.gold -= price;
  port.stock[id] -= 1;
  addCargo(ship, id, 1);
  state.sfx.coin();
  return null;
}

export function sellGood(state, id) {
  const t = state.trade;
  const ship = state.ship;
  if ((ship.cargo[id] || 0) <= 0) return 'Nothing to sell';
  const price = t.port.prices[id];
  ship.gold += price;
  addCargo(ship, id, -1);
  state.sfx.coin();
  return null;
}

export function hireCrew(state) {
  const ship = state.ship;
  if (ship.gold < CREW_WAGE_HIRE) return 'Not enough gold';
  if (ship.crew >= 20) return 'Crew is full';
  ship.gold -= CREW_WAGE_HIRE;
  ship.crew += 1;
  state.sfx.coin();
  return null;
}

export function repairHull(state) {
  const ship = state.ship;
  const missing = Math.ceil(ship.maxHull - ship.hull);
  if (missing <= 0) return 'Hull is sound';
  const cost = Math.min(ship.gold, missing * REPAIR_COST);
  const fixed = Math.floor(cost / REPAIR_COST);
  if (fixed <= 0) return 'Not enough gold';
  ship.gold -= fixed * REPAIR_COST;
  ship.hull = Math.min(ship.maxHull, ship.hull + fixed);
  state.sfx.click();
  return null;
}

// Clickable trade panel, drawn in screen space. Buttons register their
// rects in state.trade.buttons so the mouse handler can hit-test them.
export function drawTradePanel(ctx, state) {
  const t = state.trade;
  const port = t.port;
  const ship = state.ship;
  const cx = 640;
  const cy = 400;
  const w = 620;
  const h = 480;
  const x = cx - w / 2;
  const y = cy - h / 2;
  t.buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(10, 20, 30, 0.45)';
  ctx.fillRect(0, 0, 1280, 800);
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`⚓ ${port.name} — Trading Post`, x + 24, y + 44);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Your gold: ${ship.gold}    Hold: ${cargoWeight(ship)} / ${ship.holdCap}`, x + 24, y + 72);
  ctx.strokeStyle = PALETTE.wood;
  ctx.beginPath();
  ctx.moveTo(x + 24, y + 84);
  ctx.lineTo(x + w - 24, y + 84);
  ctx.stroke();

  ctx.font = 'bold 15px Georgia, serif';
  let yy = y + 112;
  ctx.fillText('GOOD', x + 24, yy);
  ctx.fillText('PRICE', x + 190, yy);
  ctx.fillText('STOCK', x + 280, yy);
  ctx.fillText('YOU HAVE', x + 370, yy);
  yy += 10;
  ctx.strokeStyle = PALETTE.wood;
  ctx.beginPath();
  ctx.moveTo(x + 24, yy);
  ctx.lineTo(x + w - 24, yy);
  ctx.stroke();
  yy += 26;
  ctx.font = '16px Georgia, serif';
  for (const g of GOODS) {
    const price = port.prices[g.id];
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(g.name, x + 24, yy);
    ctx.fillText(`${price}g`, x + 190, yy);
    ctx.fillText(`${port.stock[g.id]}`, x + 280, yy);
    ctx.fillText(`${ship.cargo[g.id] || 0}`, x + 370, yy);
    buySellButton(ctx, t, x + 460, yy - 17, 62, 24, 'BUY', `buy:${g.id}`);
    buySellButton(ctx, t, x + 530, yy - 17, 62, 24, 'SELL', `sell:${g.id}`);
    yy += 36;
  }
  yy += 6;
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`Hire a sailor — ${CREW_WAGE_HIRE}g (crew ${ship.crew}/20)`, x + 24, yy);
  buySellButton(ctx, t, x + 460, yy - 17, 132, 24, 'HIRE', 'hire');
  yy += 36;
  ctx.fillText(`Repair hull — ${REPAIR_COST}g/pt (hull ${Math.round(ship.hull)}/${ship.maxHull})`, x + 24, yy);
  buySellButton(ctx, t, x + 460, yy - 17, 132, 24, 'REPAIR', 'repair');
  yy += 44;
  buySellButton(ctx, t, cx - 90, yy - 17, 180, 34, '⛵ SET SAIL  (E)', 'close', true);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#7a6a4f';
  ctx.fillText('Prices differ at every port — buy low, sail far, sell high.', x + 24, y + h - 18);
  ctx.restore();
}

function buySellButton(ctx, t, bx, by, bw, bh, label, action, big) {
  roundRect(ctx, bx, by, bw, bh, 6);
  ctx.fillStyle = big ? PALETTE.wood : PALETTE.parchmentDark;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.stroke();
  ctx.fillStyle = big ? '#fff6e0' : PALETTE.ink;
  ctx.font = `bold ${big ? 16 : 13}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, bx + bw / 2, by + (big ? 23 : 17));
  ctx.textAlign = 'left';
  t.buttons.push({ x: bx, y: by, w: bw, h: bh, action });
}

export function tradeClick(state, mx, my) {
  if (!state.trade) return false;
  for (const b of state.trade.buttons) {
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
      const [verb, id] = b.action.split(':');
      let err = null;
      if (verb === 'buy') err = buyGood(state, id);
      else if (verb === 'sell') err = sellGood(state, id);
      else if (verb === 'hire') err = hireCrew(state);
      else if (verb === 'repair') err = repairHull(state);
      else if (verb === 'close') closeTrade(state);
      if (err) addTradeNote(state, err);
      return true;
    }
  }
  return false;
}

function addTradeNote(state, text) {
  state.messages.unshift(text);
  if (state.messages.length > 4) state.messages.pop();
}

// ---- storms ----

export function spawnStorms(world) {
  // Kept away from the player's starting water: storms are a hazard to
  // sail into, not a spawn trap.
  return [
    { x: world.w * 0.78, y: world.h * 0.28, r: 260, dx: 14, dy: 9, flash: 0 },
    { x: world.w * 0.22, y: world.h * 0.78, r: 210, dx: -11, dy: 13, flash: 0 },
  ];
}

export function updateStorms(state, dt) {
  for (const s of state.storms) {
    s.x += s.dx * dt;
    s.y += s.dy * dt;
    if (s.x < s.r || s.x > state.world.w - s.r) s.dx *= -1;
    if (s.y < s.r || s.y > state.world.h - s.r) s.dy *= -1;
    s.flash -= dt;
    if (s.flash <= -3 - Math.random() * 4) {
      s.flash = 0.25;
      if (dist(s.x, s.y, state.ship.x, state.ship.y) < 900) state.sfx.thunder();
    }
    // Inside the storm: rain hammers the hull, but the wind is strong.
    if (dist(s.x, s.y, state.ship.x, state.ship.y) < s.r) {
      state.ship.hull -= 1.6 * dt;
      if (Math.random() < dt * 6) {
        state.particles.push({
          x: state.ship.x + (Math.random() - 0.5) * 120,
          y: state.ship.y + (Math.random() - 0.5) * 120,
          vx: 0, vy: 260, life: 0.4, kind: 'rain', size: 2,
        });
      }
    }
  }
}

export function shipInStorm(state) {
  for (const s of state.storms) {
    if (dist(s.x, s.y, state.ship.x, state.ship.y) < s.r) return s;
  }
  return null;
}

export function drawStorms(ctx, state) {
  const cam = state.camera;
  for (const s of state.storms) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -s.r - 50 || sx > 1280 + s.r + 50 || sy < -s.r - 50 || sy > 800 + s.r + 50) continue;
    ctx.save();
    const g = ctx.createRadialGradient(sx, sy, s.r * 0.2, sx, sy, s.r);
    g.addColorStop(0, 'rgba(18, 22, 46, 0.72)');
    g.addColorStop(0.8, 'rgba(30, 34, 64, 0.45)');
    g.addColorStop(1, 'rgba(30, 34, 64, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
    // Spiral cloud arms.
    ctx.strokeStyle = 'rgba(200, 210, 235, 0.5)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4.4; a += 0.25) {
        const rr = (a / (Math.PI * 4.4)) * s.r * 0.9;
        const px = sx + Math.cos(a + i * 2.1) * rr;
        const py = sy + Math.sin(a + i * 2.1) * rr;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    if (s.flash > 0) {
      ctx.strokeStyle = 'rgba(255, 244, 160, 0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      let lx = sx;
      let ly = sy - s.r * 0.4;
      ctx.moveTo(lx, ly);
      for (let i = 0; i < 5; i++) {
        lx += (Math.random() - 0.5) * 36;
        ly += 26;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(220, 228, 245, 0.9)';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ STORM', sx, sy - s.r - 8);
    ctx.restore();
  }
}

export { cargoCount };
