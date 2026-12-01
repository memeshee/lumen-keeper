// Deterministic screenshot states. A `?shot=` query builds a scene that would
// otherwise take minutes of play — a dense wave, a spring tide, a finished run —
// then freezes it so the browser harness can capture the exact same frame twice.

import { TOWER } from './config.js';

function place(world, type, degrees, radius, options = {}) {
  const angle = (degrees * Math.PI) / 180;
  const moth = world.placeMoth(
    type,
    TOWER.x + Math.cos(angle) * radius,
    TOWER.y + Math.sin(angle) * radius,
  );
  moth.angle = angle + Math.PI;
  if (options.hp !== undefined) moth.hp = options.hp;
  if (options.burn !== undefined) moth.burn = options.burn;
  if (options.mode) {
    moth.mode = options.mode;
    moth.modeTimer = options.modeTimer ?? 0.3;
  }
  if (options.push) moth.push(angle + Math.PI, options.push);
  return moth;
}

export function applyShot(world, name) {
  if (!name) return false;

  if (name === 'cover') {
    world.startRun();
    world.director.wave = 6;
    world.director.state = 'clearing';
    world.director.plan = [];
    world.director.spawned = 0;
    world.director.bannerLife = 0;
    world.ledger.score = 4820;
    world.ledger.combo = 12;
    world.ledger.best = 65120;
    world.ledger.kills = 86;
    world.lanterns = 3;
    world.beam.angle = -0.55;
    world.beam.target = -0.55;
    world.beam.heat = 64;
    world.beam.burning = true;
    world.pulseCooldown = 2.3;
    world.shake = 0;

    place(world, 'darter', -31, 330, { burn: 1 });
    place(world, 'darter', -24, 408, { burn: 1 });
    place(world, 'darter', -38, 300, { burn: 0.7 });
    place(world, 'husk', -30, 420, { hp: 3, burn: 0.8 });
    place(world, 'splitter', -12, 262, { burn: 0.5 });
    place(world, 'mite', -46, 300, { burn: 1 });
    place(world, 'darter', 62, 230);
    place(world, 'mite', 118, 220);
    place(world, 'husk', 30, 300);
    place(world, 'darter', 168, 300);
    place(world, 'splitter', 200, 320);
    place(world, 'lurker', 205, 300, { mode: 'wind', modeTimer: 0.25 });
    place(world, 'lurker', 152, 380);

    world.canisters.push(makeCan(world, 191, 250));
    const hit = place(world, 'darter', -30.5, 356, { burn: 1 });
    const impactX = hit.x;
    const impactY = hit.y;
    world.flashes.push({ x: impactX, y: impactY, radius: 52, life: 0.14, maxLife: 0.2, color: '#ffd489' });
    world.flashes.push({ x: TOWER.x + Math.cos(-0.44) * 250, y: TOWER.y + Math.sin(-0.44) * 250, radius: 26, life: 0.1, maxLife: 0.2, color: '#b8a6ff' });
    world.burst(impactX, impactY, 16, '#ffd489', 190, 0.55);
    world.burst(TOWER.x + Math.cos(-0.42) * 300, TOWER.y + Math.sin(-0.42) * 300, 7, '#b8a6ff', 130, 0.45);
    world.texts.length = 0;
    world.floatText(TOWER.x + Math.cos(-0.58) * 430, TOWER.y + Math.sin(-0.58) * 430, '+68', '#ffe08a', 26);
    world.floatText(TOWER.x + Math.cos(0.1) * 240, TOWER.y + Math.sin(0.1) * 240, '+34', '#e9dcff', 20);
    return true;
  }

  if (name === 'tide') {
    world.startRun();
    world.director.wave = 10;
    world.director.state = 'clearing';
    world.director.plan = [];
    world.director.spawned = 0;
    world.director.bannerLife = 0;
    world.director.spring = true;
    world.ledger.score = 21460;
    world.ledger.combo = 24;
    world.ledger.best = 65120;
    world.ledger.kills = 312;
    world.lanterns = 2;
    world.beam.angle = 2.32;
    world.beam.target = 2.32;
    world.beam.heat = 48;
    world.beam.burning = true;
    world.pulseCooldown = 1.4;
    world.pulseRing = 0.19;
    world.shake = 0;

    place(world, 'husk', 208, 322, { hp: 2, burn: 1 });
    place(world, 'husk', 224, 400);
    place(world, 'darter', 202, 190);
    place(world, 'darter', 216, 250, { burn: 1 });
    place(world, 'splitter', 236, 340, { burn: 0.8 });
    place(world, 'mite', 194, 270);
    place(world, 'lurker', 250, 430, { mode: 'dash', modeTimer: 0.3 });

    place(world, 'darter', 342, 280);
    place(world, 'darter', 356, 350);
    place(world, 'splitter', 330, 410);
    place(world, 'mite', 12, 240);
    place(world, 'husk', 8, 440);

    place(world, 'darter', 66, 210);
    place(world, 'darter', 78, 225);
    place(world, 'lurker', 52, 300, { mode: 'wind', modeTimer: 0.2 });
    place(world, 'splitter', 92, 235);

    place(world, 'darter', 138, 240);
    place(world, 'husk', 128, 300, { hp: 4 });
    place(world, 'darter', 150, 330);
    place(world, 'mite', 118, 200);
    place(world, 'splitter', 160, 350);

    world.canisters.push(makeCan(world, 300, 300));
    world.flashes.push({ x: TOWER.x + Math.cos(2.25) * 300, y: TOWER.y + Math.sin(2.25) * 300, radius: 48, life: 0.14, maxLife: 0.2, color: '#8fe3ff' });
    world.burst(TOWER.x + Math.cos(2.25) * 300, TOWER.y + Math.sin(2.25) * 300, 16, '#8fe3ff', 240, 0.5);
    world.burst(TOWER.x + Math.cos(0.2) * 340, TOWER.y + Math.sin(0.2) * 340, 10, '#ffd489', 200, 0.5);
    world.texts.length = 0;
    world.floatText(TOWER.x + Math.cos(2.5) * 270, TOWER.y + Math.sin(2.5) * 270, '+72', '#ffe08a', 26);
    return true;
  }

  if (name === 'gameover') {
    world.startRun();
    world.director.wave = 12;
    world.director.state = 'clearing';
    world.director.plan = [];
    world.director.spawned = 0;
    world.director.bannerLife = 0;
    world.ledger.score = 38940;
    world.ledger.best = 38940;
    world.ledger.combo = 0;
    world.ledger.kills = 486;
    world.lanterns = 0;
    world.beam.angle = 1.1;
    world.beam.target = 1.1;
    world.beam.heat = 0;
    world.beam.burning = false;
    world.pulseCooldown = 3.2;
    world.state = 'gameover';

    place(world, 'darter', 30, 280);
    place(world, 'darter', 62, 300);
    place(world, 'husk', 14, 400, { hp: 4 });
    place(world, 'splitter', 340, 340);
    place(world, 'mite', 22, 230);
    place(world, 'lurker', 300, 420);
    world.texts.length = 0;
    return true;
  }

  return false;
}

function makeCan(world, degrees, radius) {
  const angle = (degrees * Math.PI) / 180;
  return {
    x: TOWER.x + Math.cos(angle) * radius,
    y: TOWER.y + Math.sin(angle) * radius,
    phase: 0.7,
    spin: 0.3,
    age: 1,
    dead: false,
    magnet: 0,
  };
}
