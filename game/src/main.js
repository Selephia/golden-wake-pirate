// Golden Wake — the game itself. One job: own the loop. Build the state,
// read the helm and the mouse, step the sea, and hand each frame to the
// renderer. A ?scene= title | sailing | battle | trade URL sets a fixed
// scene up, so screenshots are real renders of this code.
import { VIEW_W, VIEW_H, WIN_GOLD } from './config.js';
import { makeWorld, portAt } from './world.js';
import { makeWind, updateWind, createShip, updateShip } from './sailing.js';
import { spawnEnemies, updateEnemies } from './enemy.js';
import { fireBroadside, updateBalls, addMessage, enemyInArc, broadsideDirs } from './cannons.js';
import { openTrade, closeTrade, tradeClick, spawnStorms, updateStorms, shipInStorm } from './trade.js';
import { createSfx } from './audio.js';
import { drawGame } from './render.js';
import { drawTitle, drawGameOver, drawVictory } from './ui.js';
import { drawTradePanel } from './trade.js';
import { clamp } from './random.js';

const params = new URLSearchParams(location.search);
const scene = params.get('scene') || '';

window.addEventListener('error', (ev) => {
  document.title = 'GAME ERROR: ' + (ev.message || 'unknown');
});

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function createState(seed) {
  const world = makeWorld(seed);
  const ship = createShip(1500, 1250);
  ship.gold = 320;
  return {
    mode: 'title',
    time: 0,
    seed,
    world,
    wind: makeWind(),
    ship,
    enemies: spawnEnemies(world, seed),
    storms: spawnStorms(world),
    balls: [],
    particles: [],
    messages: ['Welcome aboard, Captain. Raise sail and find a port.'],
    trade: null,
    camera: { x: 0, y: 0 },
    input: { left: false, right: false, up: false, down: false },
    sfx: createSfx(),
  };
}

let state = createState(scene ? 7 : (Date.now() % 100000));

function applyScene() {
  const ship = state.ship;
  if (scene === 'sailing') {
    state.mode = 'play';
    ship.x = 1500; ship.y = 1250; ship.heading = -0.7; ship.sail = 3; ship.speed = 120;
    ship.gold = 1240; ship.crew = 12;
    ship.cargo = { rum: 6, spice: 4, timber: 3 };
    const e = state.enemies[0];
    // Upper-left, clear of the compass rose and the crew panel: an enemy
    // sail on the horizon, in the frame.
    e.x = ship.x - 380; e.y = ship.y - 240; e.heading = Math.PI * 0.9; e.state = 'chase';
    state.enemies[1].x = ship.x + 760; state.enemies[1].y = ship.y - 120;
    addMessage(state, 'Enemy sail on the horizon — the Red Marauder!');
    addMessage(state, 'Wind is fair. Full sail, Captain!');
  } else if (scene === 'battle') {
    state.mode = 'play';
    ship.x = 1500; ship.y = 1250; ship.heading = -0.4; ship.sail = 2; ship.speed = 80;
    ship.gold = 2380; ship.crew = 14; ship.hull = 78;
    ship.cargo = { rum: 8, silk: 3 };
    const e = state.enemies[0];
    e.x = ship.x + 240; e.y = ship.y + 130; e.heading = Math.PI * 0.55; e.hull = 12;
    e.state = 'chase';
    // A volley already in the air, splashes where the last one fell.
    const dirs = broadsideDirs(ship.heading);
    for (let i = 0; i < 5; i++) {
      const a = dirs[0] + (i - 2) * 0.1;
      state.balls.push({
        x: ship.x + Math.cos(a) * 150, y: ship.y + Math.sin(a) * 150,
        vx: Math.cos(a) * 520, vy: Math.sin(a) * 520,
        life: 0.3, from: 'player', hit: false,
      });
    }
    for (let i = 0; i < 6; i++) {
      state.particles.push({
        x: ship.x + 200 + Math.random() * 90, y: ship.y - 40 + Math.random() * 90,
        vx: 0, vy: 0, life: 0.7, kind: 'splash', size: 8,
      });
      state.particles.push({
        x: ship.x + 30, y: ship.y + 20,
        vx: 40, vy: -20, life: 0.9, kind: 'smoke', size: 12,
      });
    }
    addMessage(state, 'Broadside away! She is hurting — finish her!');
    addMessage(state, 'Red Marauder hull is breaking up.');
  } else if (scene === 'trade') {
    const port = state.world.ports[0];
    ship.x = port.x + port.r + 30; ship.y = port.y + 40; ship.heading = 0.3; ship.sail = 0;
    ship.gold = 1860; ship.crew = 11;
    ship.cargo = { rum: 4, sugar: 6 };
    state.enemies[0].x = ship.x + 620; state.enemies[0].y = ship.y - 380;
    state.mode = 'play';
    openTrade(state, port);
    addMessage(state, 'Docked at Port Royal. Rum is cheap here — Silk pays in Tortuga.');
  } else {
    state.mode = 'title';
  }
  updateCamera(0);
}
applyScene();

function updateCamera(dt) {
  const tx = clamp(state.ship.x - VIEW_W / 2, 0, state.world.w - VIEW_W);
  const ty = clamp(state.ship.y - VIEW_H / 2, 0, state.world.h - VIEW_H);
  if (dt === 0) {
    state.camera.x = tx;
    state.camera.y = ty;
  } else {
    state.camera.x += (tx - state.camera.x) * Math.min(1, dt * 4);
    state.camera.y += (ty - state.camera.y) * Math.min(1, dt * 4);
  }
}

function step(dt) {
  state.time += dt;
  updateWind(state.wind, dt, state.time);
  updateStorms(state, dt);
  if (state.mode === 'title') {
    updateShip(state.ship, state.wind, { left: false, right: false }, dt, state.world, false);
    updateEnemies(state, dt);
  } else if (state.mode === 'play') {
    const storm = shipInStorm(state);
    updateShip(state.ship, state.wind, state.input, dt, state.world, !!storm);
    updateEnemies(state, dt);
    updateBalls(state, dt);
    if (state.ship.hull <= 0) {
      state.mode = 'over';
      state.sfx.thunder();
    } else if (state.ship.gold >= WIN_GOLD) {
      state.mode = 'win';
      state.sfx.fanfare();
    }
  }
  // Particles always age.
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  updateCamera(dt);
}

let last = performance.now();
let firstFrame = true;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  step(dt);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGame(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'over') drawGameOver(ctx, state);
  else if (state.mode === 'win') drawVictory(ctx, state);
  else if (state.mode === 'trade') drawTradePanel(ctx, state);
  if (firstFrame) {
    firstFrame = false;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- input ----
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

window.addEventListener('keydown', (ev) => {
  state.sfx.ensure();
  if (KEYMAP[ev.code] !== undefined) {
    state.input[KEYMAP[ev.code]] = true;
    ev.preventDefault();
  }
  if (ev.repeat) return;
  if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
    state.ship.sail = Math.min(3, state.ship.sail + 1);
    state.sfx.creak();
  }
  if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
    state.ship.sail = Math.max(0, state.ship.sail - 1);
    state.sfx.creak();
  }
  if (ev.code === 'Enter' && state.mode === 'title') {
    state.mode = 'play';
    state.sfx.fanfare();
    addMessage(state, 'Set sail! Find a port, trade, and watch the horizon.');
  }
  if (ev.code === 'KeyR' && (state.mode === 'over' || state.mode === 'win')) {
    state = createState(Date.now() % 100000);
    state.mode = 'play';
    updateCamera(0);
  }
  if (ev.code === 'KeyM') {
    state.sfx.muted = !state.sfx.muted;
    addMessage(state, state.sfx.muted ? 'Sound muted' : 'Sound on');
  }
  if (ev.code === 'Space' && state.mode === 'play') {
    ev.preventDefault();
    fireAtBestTarget();
  }
  if ((ev.code === 'KeyE' || ev.code === 'Escape') && state.mode === 'play') {
    const port = portAt(state.world, state.ship.x, state.ship.y);
    if (port) openTrade(state, port);
    else if (port === null) addMessage(state, 'No port in reach — sail inside a golden ring.');
  } else if ((ev.code === 'KeyE' || ev.code === 'Escape') && state.mode === 'trade') {
    closeTrade(state);
  }
});

window.addEventListener('keyup', (ev) => {
  if (KEYMAP[ev.code] !== undefined) state.input[KEYMAP[ev.code]] = false;
});

canvas.addEventListener('mousedown', (ev) => {
  state.sfx.ensure();
  const rect = canvas.getBoundingClientRect();
  const mx = ((ev.clientX - rect.left) / rect.width) * VIEW_W;
  const my = ((ev.clientY - rect.top) / rect.height) * VIEW_H;
  if (state.mode === 'trade') {
    tradeClick(state, mx, my);
    return;
  }
  if (state.mode === 'title') {
    state.mode = 'play';
    state.sfx.fanfare();
    return;
  }
  if (state.mode !== 'play') return;
  // Click the water on one side of the ship: fire that broadside.
  const sx = state.ship.x - state.camera.x;
  const sy = state.ship.y - state.camera.y;
  const aim = Math.atan2(my - sy, mx - sx);
  let best = null;
  let bestDiff = Infinity;
  for (const dir of broadsideDirs(state.ship.heading)) {
    const d = Math.abs(((aim - dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (d < bestDiff) {
      bestDiff = d;
      best = dir;
    }
  }
  if (best !== null) fireBroadside(state, best);
});

function fireAtBestTarget() {
  let bestDir = null;
  for (const e of state.enemies) {
    if (e.sunk) continue;
    const dir = enemyInArc(state.ship, e);
    if (dir !== null) {
      bestDir = dir;
      break;
    }
  }
  if (bestDir === null) bestDir = broadsideDirs(state.ship.heading)[1];
  if (!fireBroadside(state, bestDir)) return;
}

window.__game = state;
