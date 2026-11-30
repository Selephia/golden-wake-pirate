// Golden Wake — tuning, palette and names. One job: every number the game
// balances on, in one place, so the rest of the code reads like the game.
export const VIEW_W = 1280;
export const VIEW_H = 800;

export const WORLD_W = 3600;
export const WORLD_H = 2400;

export const WIN_GOLD = 5000;
export const START_GOLD = 320;
export const START_CREW = 10;
export const START_HULL = 100;
export const HOLD_CAP = 40;

export const PALETTE = {
  seaDeep: '#0a3547',
  seaMid: '#0e5568',
  seaShallow: '#2e8b9a',
  foam: '#cfeef2',
  parchment: '#f3e2b8',
  parchmentDark: '#e0c892',
  ink: '#2b1d0e',
  wood: '#6b4423',
  woodDark: '#4a2c14',
  gold: '#f5b942',
  hull: '#7a4a21',
  hullDark: '#5a3413',
  sail: '#f7ead0',
  sailShade: '#d9c49a',
  enemySail: '#c0392b',
  enemySailShade: '#8e2a20',
  arcFill: 'rgba(255, 122, 40, 0.16)',
  arcLine: '#ffb347',
  arcEnemy: 'rgba(214, 48, 49, 0.20)',
  hpGood: '#58b368',
  hpBad: '#d63031',
  storm: 'rgba(20, 24, 48, 0.55)',
};

export const GOODS = [
  { id: 'rum', name: 'Rum', base: 18, weight: 1 },
  { id: 'silk', name: 'Silk', base: 42, weight: 1 },
  { id: 'spice', name: 'Spice', base: 55, weight: 1 },
  { id: 'timber', name: 'Timber', base: 12, weight: 2 },
  { id: 'sugar', name: 'Sugar', base: 24, weight: 1 },
];

export const PORT_NAMES = ['Port Royal', 'Tortuga', 'Nassau', 'Isla Verde'];
export const ENEMY_NAMES = ['Red Marauder', 'Black Gull', 'Sea Viper', 'Crimson Tide'];

export const CREW_WAGE_HIRE = 25; // gold to hire one sailor at a port
export const REPAIR_COST = 2; // gold per hull point
export const CANNON_RELOAD = 2.6; // seconds, before crew bonus
export const BALL_SPEED = 520;
export const ARC_RANGE = 300;
export const ARC_HALF_ANGLE = 0.62; // radians either side of broadside

export const SHIP = {
  turnRate: 1.5, // rad/s at full speed
  accel: 26,
  drag: 0.55,
  maxSpeed: 165,
  sailLevels: [0, 0.45, 0.8, 1.0],
};
