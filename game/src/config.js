// LUMEN KEEPER — every tunable number and colour lives here so the game can be
// balanced without reading the simulation. Logical play field is 1280 x 720.

export const VIEW = { width: 1280, height: 720 };

// The lighthouse sits at the centre of the drowned coast. Its lamp is the origin
// of the beam and the point every shadow-moth is trying to reach.
export const TOWER = {
  x: 640,
  y: 360,
  baseRadius: 50,
  hitRadius: 58,
  lampHeight: 26,
};

// The beam sweeps toward the mouse. BURN = damage per second inside the cone.
export const BEAM = {
  range: 620,
  halfAngle: 0.138,
  turnRate: 11,
  burnDps: 4.6,
  edgeFalloff: 0.18, // damage at the rim relative to the middle (rim still scores more)
};

// Heat is the price of holding the light. Max it and the lamp stutters out.
export const HEAT = {
  max: 100,
  burnPerSecond: 27,
  coolPerSecond: 24,
  stutterSeconds: 1.25,
  stutterDrainPerSecond: 78,
  restartAt: 0,
};

export const PULSE = {
  cooldown: 5.0,
  damageRadius: 155,
  damage: 2,
  pushRadius: 350,
  pushSpeed: 430,
  pushDrag: 2.6,
  ringSeconds: 0.42,
};

export const PLAYER = {
  lanterns: 3,
  regrabDelay: 3.4, // seconds of beam lock after a hit
};

export const OIL = {
  coolAmount: 46,
  score: 25,
  spawnEvery: 13.5,
  magnetRadius: 165,
  collectRadius: 32,
  speed: 26,
  maxOnSea: 3,
};

// Every moth type is readable by silhouette first, colour second.
export const MOTH_TYPES = {
  darter: {
    name: 'Darter',
    hp: 1,
    speed: 104,
    radius: 10,
    score: 10,
    wobble: 30,
    wobbleRate: 3.4,
    color: '#b8a6ff',
    glow: 'rgba(150,130,255,0.55)',
    wing: '#7d68d6',
  },
  husk: {
    name: 'Husk',
    hp: 5,
    speed: 50,
    radius: 15,
    score: 26,
    wobble: 6,
    wobbleRate: 1.1,
    color: '#9fc3e6',
    glow: 'rgba(120,170,220,0.45)',
    wing: '#4d6f96',
  },
  splitter: {
    name: 'Splitter',
    hp: 2,
    speed: 68,
    radius: 12,
    score: 19,
    wobble: 16,
    wobbleRate: 2.0,
    color: '#e08bff',
    glow: 'rgba(210,120,255,0.5)',
    wing: '#8c43b8',
  },
  mite: {
    name: 'Mite',
    hp: 1,
    speed: 138,
    radius: 6.5,
    score: 6,
    wobble: 46,
    wobbleRate: 5.2,
    color: '#d3c4ff',
    glow: 'rgba(190,165,255,0.5)',
    wing: '#7b63c9',
  },
  lurker: {
    name: 'Lurker',
    hp: 2,
    speed: 34,
    radius: 12,
    score: 24,
    wobble: 12,
    wobbleRate: 1.4,
    color: '#ff6f9e',
    glow: 'rgba(255,90,150,0.6)',
    wing: '#a82f58',
  },
};

export const WAVES = {
  breatherSeconds: 2.7,
  firstDelay: 1.1,
  spawnGapBase: 0.78,
  spawnGapFloor: 0.22,
  spawnGapStep: 0.04,
  springEvery: 5,
  springMultiplier: 1.65,
  springInterval: 0.34,
  speedStep: 0.025,
  speedCap: 0.62,
};

export const SCORE = {
  comboStep: 0.15,
  comboMax: 5,
  waveClear: 60,
  bestKey: 'lumen-keeper-best',
};

export const COLORS = {
  seaDeep: '#04081a',
  seaMid: '#081029',
  seaRing: '#12204a',
  seaFar: '#0b1433',
  beam: '#ffd489',
  beamCore: '#fff6dc',
  amber: '#ffb545',
  lantern: '#ffcf6a',
  ink: '#050b1d',
  hud: '#fff3d9',
  hudDim: 'rgba(255,227,180,0.55)',
  danger: '#ff5f7a',
  violet: '#b8a6ff',
};

export const FONTS = {
  display: '"Trebuchet MS", "Gill Sans", system-ui, sans-serif',
  hud: '"Consolas", "DejaVu Sans Mono", ui-monospace, monospace',
  body: '"Trebuchet MS", system-ui, sans-serif',
};
