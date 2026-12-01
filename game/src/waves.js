// Wave pacing: what comes out, from which bearing, and how tightly. The
// director never touches the moth list itself — it asks the world to spawn and
// waits for the world to say the sea is clear.

import { WAVES } from './config.js';

/** The cast of a wave, as a script of spawn times. */
export function composeWave(wave, rng, spring) {
  const plan = [];
  const darters = 5 + Math.floor(wave * 1.45);
  const husks = wave >= 2 ? Math.floor(wave * 0.62) : 0;
  const splitters = wave >= 3 ? Math.floor((wave - 2) * 0.8) : 0;
  const lurkers = wave >= 4 ? Math.floor((wave - 3) * 0.55) : 0;

  const cast = [];
  for (let i = 0; i < darters; i += 1) cast.push('darter');
  for (let i = 0; i < husks; i += 1) cast.push('husk');
  for (let i = 0; i < splitters; i += 1) cast.push('splitter');
  for (let i = 0; i < lurkers; i += 1) cast.push('lurker');

  // Shuffle, but pull two darters to the front so a wave opens quickly and the
  // player gets a beat to read the next threat before it lands.
  for (let i = cast.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [cast[i], cast[j]] = [cast[j], cast[i]];
  }
  for (let slot = 0; slot < 2; slot += 1) {
    const found = cast.indexOf('darter', slot);
    if (found > slot) [cast[slot], cast[found]] = [cast[found], cast[slot]];
  }
  const ordered = cast;

  const gap = Math.max(WAVES.spawnGapFloor, WAVES.spawnGapBase - wave * WAVES.spawnGapStep);
  const step = spring ? Math.min(gap, WAVES.springInterval) : gap;
  const count = spring ? Math.round(ordered.length * WAVES.springMultiplier) : ordered.length;
  const sides = spring ? 4 : 1;
  let baseAngle = rng.angle();

  for (let i = 0; i < count; i += 1) {
    const type = ordered[i % ordered.length];
    let angle;
    if (spring) {
      // A spring tide rises on every side at once.
      const quadrant = Math.floor((i % (sides * 2)) / 2);
      angle = quadrant * (Math.PI / 2) + rng.range(-0.42, 0.42);
    } else if (i === 0) {
      angle = baseAngle;
    } else {
      // Walk the bearing around the tower so the light has to travel.
      baseAngle += rng.range(0.7, 1.9) * (rng.next() < 0.5 ? -1 : 1);
      angle = baseAngle;
    }
    plan.push({ type, angle, at: i * step + rng.range(0, step * 0.3) });
  }
  plan.sort((a, b) => a.at - b.at);
  return plan;
}

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.state = 'idle';
    this.plan = [];
    this.spawned = 0;
    this.clock = 0;
    this.breather = 0;
    this.spring = false;
    this.banner = null;
    this.bannerLife = 0;
    this.clearBonus = 0;
  }

  reset() {
    this.wave = 0;
    this.state = 'idle';
    this.plan = [];
    this.spawned = 0;
    this.clock = 0;
    this.breather = 0;
    this.spring = false;
    this.banner = null;
    this.bannerLife = 0;
    this.clearBonus = 0;
  }

  start() {
    this.reset();
    this.beginNext();
  }

  beginNext() {
    this.wave += 1;
    this.spring = this.wave % WAVES.springEvery === 0;
    this.plan = composeWave(this.wave, this.rng, this.spring);
    this.spawned = 0;
    this.clock = 0;
    this.state = 'spawning';
    this.banner = {
      title: this.spring ? 'SPRING TIDE' : `WAVE ${this.wave}`,
      sub: this.spring ? `wave ${this.wave} · every side at once` : 'hold the light',
    };
    this.bannerLife = 2.4;
  }

  get total() {
    return this.plan.length;
  }

  get spawnedAll() {
    return this.spawned >= this.plan.length;
  }

  update(dt, world) {
    if (this.bannerLife > 0) this.bannerLife -= dt;

    if (this.state === 'breather') {
      this.breather -= dt;
      if (this.breather <= 0) this.beginNext();
      return;
    }

    if (this.state === 'spawning') {
      this.clock += dt;
      while (this.spawned < this.plan.length && this.plan[this.spawned].at <= this.clock) {
        const entry = this.plan[this.spawned];
        world.spawnMoth(entry.type, entry.angle);
        this.spawned += 1;
      }
      if (this.spawnedAll) this.state = 'clearing';
      return;
    }

    if (this.state === 'clearing' && world.moths.length === 0) this.finishWave(world);
  }

  finishWave(world) {
    this.clearBonus = world.ledger.addWaveClear(this.wave);
    this.state = 'breather';
    this.breather = WAVES.breatherSeconds;
    world.onWaveCleared(this.wave, this.clearBonus);
  }
}
