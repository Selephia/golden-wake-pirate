// Golden Wake — crew and cargo. One job: the people and the hold. Crew
// reloads the guns and works the sails; cargo pays for everything and
// slows the ship down. This file also draws the crew & cargo panel the
// screenshots must show.
import { GOODS, PALETTE } from './config.js';
import { cargoWeight } from './sailing.js';

export function crewReloadSeconds(ship) {
  // A full crew reloads in ~1.6s; a skeleton crew takes over 4s.
  return 4.4 - Math.min(ship.crew, 18) * 0.16;
}

export function cargoCount(ship) {
  let n = 0;
  for (const id in ship.cargo) n += ship.cargo[id];
  return n;
}

export function cargoValue(ship, prices) {
  let v = 0;
  for (const id in ship.cargo) v += ship.cargo[id] * (prices[id] || 0);
  return v;
}

export function addCargo(ship, id, n) {
  ship.cargo[id] = (ship.cargo[id] || 0) + n;
  if (ship.cargo[id] <= 0) delete ship.cargo[id];
}

// The parchment panel on the right of the screen: crew, hold, and what the
// hold is worth at the nearest port. Drawn in screen space, always visible.
export function drawCrewPanel(ctx, state) {
  const ship = state.ship;
  const x = 1010;
  const y = 64;
  const w = 246;
  const h = 252;
  ctx.save();
  ctx.globalAlpha = 0.96;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('⚓ CREW & CARGO', x + 14, y + 28);
  ctx.strokeStyle = PALETTE.wood;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 38);
  ctx.lineTo(x + w - 14, y + 38);
  ctx.stroke();

  ctx.font = '15px Georgia, serif';
  let yy = y + 62;
  ctx.fillText(`Crew:  ${ship.crew} sailors`, x + 14, yy);
  yy += 22;
  ctx.fillText(`Reload: ${crewReloadSeconds(ship).toFixed(1)}s`, x + 14, yy);
  yy += 22;
  ctx.fillText(`Morale: ${moraleWord(ship)}`, x + 14, yy);
  yy += 26;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`Hold: ${cargoWeight(ship)} / ${ship.holdCap} weight`, x + 14, yy);
  yy += 8;
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.strokeRect(x + 14, yy, w - 28, 10);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(x + 15, yy + 1, (w - 30) * Math.min(1, cargoWeight(ship) / ship.holdCap), 8);
  yy += 30;
  ctx.font = '15px Georgia, serif';
  for (const g of GOODS) {
    const n = ship.cargo[g.id] || 0;
    if (!n) continue;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${g.name}: ${n}`, x + 14, yy);
    ctx.textAlign = 'right';
    ctx.fillText(`${n * g.base}g`, x + w - 14, yy);
    ctx.textAlign = 'left';
    yy += 20;
  }
  if (cargoCount(ship) === 0) {
    ctx.fillStyle = '#7a6a4f';
    ctx.fillText('Hold is empty —', x + 14, yy);
    ctx.fillText('dock at a port to trade.', x + 14, yy + 20);
  }
  ctx.restore();
}

function moraleWord(ship) {
  if (ship.crew >= 14) return 'High — singing';
  if (ship.crew >= 8) return 'Steady';
  return 'Thin — hire more';
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
