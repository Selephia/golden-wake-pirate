// Golden Wake — screens around the sailing: title, sunk, legend. One job:
// the moments before the first sail and after the last one.
import { VIEW_W, VIEW_H, PALETTE, WIN_GOLD } from './config.js';
import { roundRect } from './crew-cargo.js';

export function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 22, 32, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText('GOLDEN WAKE', VIEW_W / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f3e2b8';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('Pirate Trading & Broadsides', VIEW_W / 2, 300);
  ctx.font = '19px Georgia, serif';
  ctx.fillText('Sail the charted sea. Trade low, sell high. Sink what stands in your way.', VIEW_W / 2, 350);
  ctx.fillText(`Reach ${WIN_GOLD} gold to become a Pirate Legend.`, VIEW_W / 2, 380);

  roundRect(ctx, VIEW_W / 2 - 210, 420, 420, 64, 12);
  ctx.fillStyle = PALETTE.wood;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.gold;
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('⛵  SET SAIL  —  press ENTER', VIEW_W / 2, 460);

  ctx.fillStyle = 'rgba(243, 226, 184, 0.9)';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('← → steer    ↑ ↓ raise / lower sail    SPACE fire broadside    E dock & trade    M mute', VIEW_W / 2, 540);
  ctx.fillText('Mind the wind: sailing into it is slow. Mind the storms: they hit hard.', VIEW_W / 2, 570);
  ctx.restore();
}

export function drawGameOver(ctx, state) {
  drawEndScreen(ctx, state, '☠  YOUR SHIP IS SUNK', '#d63031',
    `The sea keeps your gold. The ${state.ship.notoriety} ships you sank will tell the tale.`);
}

export function drawVictory(ctx, state) {
  drawEndScreen(ctx, state, '👑  PIRATE LEGEND!', PALETTE.gold,
    `You hold ${state.ship.gold} gold, ${state.ship.crew} loyal sailors, and ${state.ship.notoriety} sunk rivals.`);
}

function drawEndScreen(ctx, state, title, color, line) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 22, 32, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(title, VIEW_W / 2, 300);
  ctx.fillStyle = '#f3e2b8';
  ctx.font = '22px Georgia, serif';
  ctx.fillText(line, VIEW_W / 2, 360);
  ctx.font = '19px Georgia, serif';
  ctx.fillText(`Gold ${state.ship.gold}  •  Ships sunk ${state.ship.notoriety}  •  Crew ${state.ship.crew}`, VIEW_W / 2, 410);
  roundRect(ctx, VIEW_W / 2 - 170, 450, 340, 58, 12);
  ctx.fillStyle = PALETTE.wood;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.gold;
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('SAIL AGAIN  —  press R', VIEW_W / 2, 487);
  ctx.restore();
}
