// Golden Wake — rendering. One job: paint the charted sea. Sea, chart
// grid, islands, ports, ships under sail, cannon arcs, particles, and the
// HUD — everything the screenshots show, in one pass.
import { VIEW_W, VIEW_H, PALETTE, WIN_GOLD } from './config.js';
import { drawCannonArcs } from './cannons.js';
import { drawCrewPanel } from './crew-cargo.js';
import { drawStorms } from './trade.js';
import { windArrow, cargoWeight } from './sailing.js';

export function drawGame(ctx, state) {
  drawSea(ctx, state);
  drawChart(ctx, state);
  drawReefs(ctx, state);
  drawIslands(ctx, state);
  drawStorms(ctx, state);
  drawWake(ctx, state);
  drawCannonArcs(ctx, state);
  drawBalls(ctx, state);
  drawParticles(ctx, state);
  for (const e of state.enemies) if (!e.sunk) drawShipAt(ctx, state, e, false);
  drawShipAt(ctx, state, state.ship, true);
  drawEdgeArrows(ctx, state);
  drawTopBar(ctx, state);
  drawCrewPanel(ctx, state);
  drawMessages(ctx, state);
  drawHints(ctx, state);
  if (state.mode === 'trade') {
    // Trade panel is drawn by main.js after the HUD, above everything.
  }
}

function drawSea(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.seaMid);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Swell: short foam strokes that drift with the camera and the clock.
  const cam = state.camera;
  const t = state.time;
  ctx.strokeStyle = 'rgba(207, 238, 242, 0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 90; i++) {
    const wx = ((i * 173 + 41) % 1600) - 160;
    const wy = ((i * 311 + 97) % 1100) - 150;
    const sx = wx - (cam.x % 1600) * 0.4 + Math.sin(t * 0.7 + i) * 6;
    const sy = wy - (cam.y % 1100) * 0.4 + Math.cos(t * 0.5 + i * 1.3) * 5;
    const px = ((sx % 1600) + 1600) % 1600 - 160;
    const py = ((sy % 1100) + 1100) % 1100 - 150;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + 14, py - 5, px + 30, py);
    ctx.stroke();
  }
}

function drawChart(ctx, state) {
  const cam = state.camera;
  ctx.save();
  // Chart grid: faint parchment lines every 200 sea-miles.
  ctx.strokeStyle = 'rgba(243, 226, 184, 0.10)';
  ctx.lineWidth = 1;
  const step = 200;
  const x0 = Math.floor(cam.x / step) * step;
  const y0 = Math.floor(cam.y / step) * step;
  for (let x = x0; x < cam.x + VIEW_W + step; x += step) {
    ctx.beginPath();
    ctx.moveTo(x - cam.x, 0);
    ctx.lineTo(x - cam.x, VIEW_H);
    ctx.stroke();
  }
  for (let y = y0; y < cam.y + VIEW_H + step; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y - cam.y);
    ctx.lineTo(VIEW_W, y - cam.y);
    ctx.stroke();
  }
  // Depth soundings.
  ctx.fillStyle = 'rgba(243, 226, 184, 0.55)';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  for (const s of state.world.soundings) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -20 || sx > VIEW_W + 20 || sy < -20 || sy > VIEW_H + 20) continue;
    ctx.fillText(String(s.d), sx, sy);
  }
  // Compass rose, pinned to the sea at the chart's corner.
  drawCompassRose(ctx, 116, 118, state.time);
  ctx.restore();
}

function drawCompassRose(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(243, 226, 184, 0.8)';
  ctx.fillStyle = 'rgba(243, 226, 184, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.02;
    const len = i % 2 ? 18 : 32;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -40);
  ctx.restore();
}

function drawReefs(ctx, state) {
  const cam = state.camera;
  for (const r of state.world.reefs) {
    const sx = r.x - cam.x;
    const sy = r.y - cam.y;
    if (sx < -80 || sx > VIEW_W + 80 || sy < -80 || sy > VIEW_H + 80) continue;
    ctx.save();
    ctx.fillStyle = '#1d2b33';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = r.r * (0.6 + ((i * 37) % 10) / 22);
      const px = sx + Math.cos(a) * rr;
      const py = sy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(207, 238, 242, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, r.r + 4 + Math.sin(state.time * 1.4) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawIslands(ctx, state) {
  const cam = state.camera;
  for (const isle of state.world.islands) {
    const sx = isle.x - cam.x;
    const sy = isle.y - cam.y;
    if (sx < -isle.r - 160 || sx > VIEW_W + isle.r + 160 || sy < -isle.r - 160 || sy > VIEW_H + isle.r + 160) continue;
    ctx.save();
    // Sand.
    ctx.beginPath();
    for (let i = 0; i < isle.blob.length; i++) {
      const b = isle.blob[i];
      const px = sx + Math.cos(b.a) * b.r;
      const py = sy + Math.sin(b.a) * b.r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#e8d29a';
    ctx.fill();
    ctx.strokeStyle = '#c9ae6d';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Green heart.
    ctx.beginPath();
    ctx.arc(sx, sy, isle.r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#4d8a4a';
    ctx.fill();
    // Palms.
    for (let i = 0; i < isle.palms; i++) {
      const a = (i / isle.palms) * Math.PI * 2 + 0.5;
      const px = sx + Math.cos(a) * isle.r * 0.62;
      const py = sy + Math.sin(a) * isle.r * 0.62;
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 4, py - 12);
      ctx.stroke();
      ctx.strokeStyle = '#2f6b2f';
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(px + 4, py - 12);
        ctx.quadraticCurveTo(px + 4 + (k - 1) * 9, py - 20, px + 4 + (k - 1) * 13, py - 13);
        ctx.stroke();
      }
    }
    // Port: name, anchor, dock ring.
    if (isle.port >= 0) {
      const port = state.world.ports[isle.port];
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = 'rgba(245, 185, 66, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy, port.dockR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.parchment;
      ctx.font = 'bold 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⚓ ${port.name}`, sx, sy - isle.r - 14);
      ctx.font = '13px Georgia, serif';
      ctx.fillStyle = '#ffe9ad';
      ctx.fillText('Sail inside the ring, press E to dock', sx, sy + isle.r + 22);
    }
    ctx.restore();
  }
}

function drawWake(ctx, state) {
  const cam = state.camera;
  const ship = state.ship;
  ctx.save();
  for (const w of ship.wake) {
    const sx = w.x - cam.x;
    const sy = w.y - cam.y;
    ctx.fillStyle = `rgba(207, 238, 242, ${Math.max(0, w.a * 0.4)})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 10, 5, ship.heading, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBalls(ctx, state) {
  const cam = state.camera;
  ctx.save();
  for (const b of state.balls) {
    const sx = b.x - cam.x;
    const sy = b.y - cam.y;
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  const cam = state.camera;
  ctx.save();
  for (const p of state.particles) {
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    if (p.kind === 'smoke') {
      ctx.fillStyle = `rgba(120, 120, 120, ${Math.max(0, p.life * 0.7)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * (1.6 - p.life), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'splash') {
      ctx.strokeStyle = `rgba(230, 245, 250, ${Math.max(0, p.life)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * (1.8 - p.life), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255, 200, 80, ${Math.max(0, p.life * 2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'rain') {
      ctx.strokeStyle = 'rgba(180, 200, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 2, sy + 14);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// One ship, drawn at its world position: hull, deck, two masts with
// billowing sails, stern flag, bow wave. Player sails cream, enemies red.
export function drawShipAt(ctx, state, s, isPlayer) {
  const cam = state.camera;
  const sx = s.x - cam.x;
  const sy = s.y - cam.y;
  if (sx < -140 || sx > VIEW_W + 140 || sy < -140 || sy > VIEW_H + 140) return;
  const scale = isPlayer ? 1.3 : 1.15;
  ctx.save();
  ctx.translate(sx, sy);
  // Shadow on the water.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(4, 8, 52 * scale, 20 * scale, s.heading, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(s.heading);
  ctx.scale(scale, scale);
  // Hull: pointed bow, round stern.
  ctx.beginPath();
  ctx.moveTo(48, 0);
  ctx.quadraticCurveTo(28, -15, -8, -14);
  ctx.quadraticCurveTo(-38, -13, -44, -6);
  ctx.quadraticCurveTo(-48, 0, -44, 6);
  ctx.quadraticCurveTo(-38, 13, -8, 14);
  ctx.quadraticCurveTo(28, 15, 48, 0);
  ctx.closePath();
  ctx.fillStyle = isPlayer ? PALETTE.hull : '#3a3a3a';
  ctx.fill();
  ctx.strokeStyle = isPlayer ? PALETTE.hullDark : '#141414';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Deck.
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.quadraticCurveTo(20, -9, -10, -8);
  ctx.quadraticCurveTo(-34, -7, -36, 0);
  ctx.quadraticCurveTo(-34, 7, -10, 8);
  ctx.quadraticCurveTo(20, 9, 38, 0);
  ctx.closePath();
  ctx.fillStyle = isPlayer ? '#a9713d' : '#555555';
  ctx.fill();
  // Sails: two billowing arcs across the beam, mast lines through them.
  const sail = isPlayer ? PALETTE.sail : PALETTE.enemySail;
  const shade = isPlayer ? PALETTE.sailShade : PALETTE.enemySailShade;
  for (const mx of [-16, 16]) {
    ctx.beginPath();
    ctx.moveTo(mx - 4, -34);
    ctx.quadraticCurveTo(mx + 10, -6, mx - 4, 34);
    ctx.quadraticCurveTo(mx - 16, 0, mx - 4, -34);
    ctx.closePath();
    ctx.fillStyle = sail;
    ctx.fill();
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx, -36);
    ctx.lineTo(mx, 36);
    ctx.strokeStyle = '#4a2c14';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  // Stern flag.
  ctx.beginPath();
  ctx.moveTo(-44, -4);
  ctx.lineTo(-58, 0);
  ctx.lineTo(-44, 5);
  ctx.closePath();
  ctx.fillStyle = isPlayer ? '#f5b942' : '#111111';
  ctx.fill();
  if (!isPlayer) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-49, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bow wave.
  ctx.strokeStyle = 'rgba(230, 245, 250, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, -8);
  ctx.quadraticCurveTo(58, 0, 48, 8);
  ctx.stroke();
  // Enemy hull bar.
  if (!isPlayer) {
    ctx.rotate(-s.heading);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(-26, -46, 52, 7);
    ctx.fillStyle = PALETTE.hpBad;
    ctx.fillRect(-25, -45, 50 * Math.max(0, s.hull / s.maxHull), 5);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name, 0, -50);
  }
  ctx.restore();
}

function drawEdgeArrows(ctx, state) {
  const cam = state.camera;
  ctx.save();
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const e of state.enemies) {
    if (e.sunk) continue;
    const sx = e.x - cam.x;
    const sy = e.y - cam.y;
    if (sx > -40 && sx < VIEW_W + 40 && sy > -40 && sy < VIEW_H + 40) continue;
    const cx = Math.max(100, Math.min(VIEW_W - 100, sx));
    const cy = Math.max(70, Math.min(VIEW_H - 70, sy));
    const a = Math.atan2(sy - cy, sx - cx);
    ctx.fillStyle = 'rgba(214, 48, 49, 0.9)';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
    ctx.lineTo(cx + Math.cos(a + 2.6) * 12, cy + Math.sin(a + 2.6) * 12);
    ctx.lineTo(cx + Math.cos(a - 2.6) * 12, cy + Math.sin(a - 2.6) * 12);
    ctx.closePath();
    ctx.fill();
    const labelY = cy > VIEW_H - 90 ? cy - 26 : cy + 30;
    ctx.fillText('☠ ' + e.name, cx, labelY);
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  const ship = state.ship;
  ctx.save();
  ctx.fillStyle = 'rgba(43, 29, 14, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 52);
  ctx.fillStyle = '#f3e2b8';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🏴‍☠️ GOLDEN WAKE', 16, 33);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`🪙 Gold: ${ship.gold}`, 250, 32);
  ctx.fillText(`👥 Crew: ${ship.crew}`, 400, 32);
  // Hull bar.
  ctx.fillText('Hull:', 510, 32);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(560, 18, 130, 16);
  ctx.fillStyle = ship.hull > 50 ? PALETTE.hpGood : ship.hull > 25 ? PALETTE.gold : PALETTE.hpBad;
  ctx.fillRect(561, 19, 128 * Math.max(0, ship.hull / ship.maxHull), 14);
  ctx.strokeStyle = '#f3e2b8';
  ctx.strokeRect(560, 18, 130, 16);
  ctx.fillStyle = '#f3e2b8';
  ctx.fillText(`${Math.round(ship.hull)}`, 696, 32);
  // Wind.
  const w = state.wind;
  ctx.fillText(`Wind ${windArrow(w)} ${'▮'.repeat(Math.max(1, Math.round(w.strength * 3)))}`, 760, 32);
  ctx.save();
  ctx.translate(980, 26);
  ctx.rotate(w.dir + Math.PI / 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(7, 8);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.textAlign = 'right';
  ctx.fillText(`Goal ${WIN_GOLD}g  •  Sunk ${ship.notoriety}`, VIEW_W - 16, 32);
  ctx.restore();
}

function drawMessages(ctx, state) {
  ctx.save();
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  let y = VIEW_H - 24;
  for (const m of state.messages) {
    ctx.fillStyle = 'rgba(10, 20, 30, 0.65)';
    const w = ctx.measureText(m).width + 18;
    ctx.fillRect(12, y - 16, w, 22);
    ctx.fillStyle = '#ffe9ad';
    ctx.fillText(m, 21, y);
    y -= 26;
  }
  ctx.restore();
}

function drawHints(ctx, state) {
  ctx.save();
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(243, 226, 184, 0.75)';
  ctx.fillText('← → steer   ↑ ↓ sails   SPACE fire broadside   E dock / trade   M mute', VIEW_W / 2, VIEW_H - 8);
  ctx.restore();
}
