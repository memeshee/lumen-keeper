// The world owns the run: its state machine, every moth on the sea, the pulse,
// the oil, the score ledger and the screen shake. Rendering reads this object
// and never changes it.

import { BEAM, OIL, PLAYER, PULSE, TOWER, VIEW, WAVES } from './config.js';
import { Beam } from './beam.js';
import { Ledger } from './scoring.js';
import { Moth, Canister, Particle, FloatText } from './entities.js';
import { WaveDirector } from './waves.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

export class World {
  constructor({ seed = 1, input, sound, autoStart = false } = {}) {
    this.seed = seed;
    this.input = input;
    this.sound = sound;
    this.rng = makeRng(seed);
    this.ledger = new Ledger();
    this.ledger.loadBest();
    this.beam = new Beam();
    this.director = new WaveDirector(makeRng(seed ^ 0x51ed270b));
    this.moths = [];
    this.particles = [];
    this.texts = [];
    this.flashes = [];
    this.canisters = [];
    this.lanterns = PLAYER.lanterns;
    this.state = 'title';
    this.time = 0;
    this.runTime = 0;
    this.shake = 0;
    this.flash = 0;
    this.pulseCooldown = 0;
    this.pulseRing = 0;
    this.dangerRing = 0;
    this.oilTimer = OIL.spawnEvery * 0.55;
    this.sfxAt = -1;
    this.cleared = null;
    this.clearedLife = 0;
    this.stats = { kills: 0, hits: 0, bestCombo: 0 };
    if (autoStart) this.startRun();
  }

  startRun() {
    this.state = 'playing';
    this.ledger.reset();
    this.beam.reset();
    this.rng = makeRng(this.seed);
    this.director = new WaveDirector(makeRng(this.seed ^ 0x51ed270b));
    this.moths = [];
    this.particles = [];
    this.texts = [];
    this.flashes = [];
    this.canisters = [];
    this.lanterns = PLAYER.lanterns;
    this.runTime = 0;
    this.shake = 0;
    this.flash = 0;
    this.pulseCooldown = 0;
    this.pulseRing = 0;
    this.dangerRing = 0;
    this.oilTimer = OIL.spawnEvery * 0.55;
    this.cleared = null;
    this.clearedLife = 0;
    this.stats = { kills: 0, hits: 0, bestCombo: 0 };
    this.director.start();
    if (this.sound) this.sound.start();
  }

  endRun() {
    if (this.state === 'gameover') return;
    this.state = 'gameover';
    this.ledger.saveBest();
    this.shake = Math.max(this.shake, 18);
    this.flash = 0.85;
    this.burst(TOWER.x, TOWER.y, 46, '#ff9a6a', 420, 1.5);
    if (this.sound) this.sound.gameOver();
  }

  /** A point just past the visible sea edge, on the bearing given. */
  edgePoint(angle) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const halfW = VIEW.width / 2 + 40;
    const halfH = VIEW.height / 2 + 40;
    const tx = Math.abs(dx) < 1e-5 ? Infinity : halfW / Math.abs(dx);
    const ty = Math.abs(dy) < 1e-5 ? Infinity : halfH / Math.abs(dy);
    const t = Math.min(tx, ty);
    return { x: TOWER.x + dx * t, y: TOWER.y + dy * t };
  }

  spawnMoth(type, angle) {
    const point = this.edgePoint(angle);
    const speedScale = 1 + Math.min(WAVES.speedCap, (this.director.wave - 1) * WAVES.speedStep);
    const moth = new Moth(type, point.x, point.y, this.rng, speedScale);
    this.moths.push(moth);
    return moth;
  }

  /** Used by the screenshot setups: a moth at an exact spot. */
  placeMoth(type, x, y) {
    const moth = new Moth(type, x, y, this.rng, 1);
    moth.spawnFade = 0;
    this.moths.push(moth);
    return moth;
  }

  burst(x, y, count, color, speed = 220, life = 0.7) {
    if (this.particles.length > 260) return;
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng.angle();
      const velocity = this.rng.range(speed * 0.25, speed);
      this.particles.push(
        new Particle(
          x,
          y,
          Math.cos(angle) * velocity,
          Math.sin(angle) * velocity,
          life * this.rng.range(0.6, 1.2),
          this.rng.range(1.4, 3.6),
          color,
          2.6,
        ),
      );
    }
  }

  floatText(x, y, text, color, size) {
    this.texts.push(new FloatText(x, y, text, color, size));
  }

  playSfx(name) {
    if (!this.sound || this.time - this.sfxAt < 0.045) return;
    this.sfxAt = this.time;
    this.sound[name]();
  }

  onWaveCleared(wave, bonus) {
    this.cleared = { wave, bonus };
    this.clearedLife = 2.6;
    this.floatText(TOWER.x, TOWER.y - 130, `WAVE ${wave} CLEAR  +${bonus}`, '#9ff0c8', 26);
    if (this.sound) this.sound.waveUp();
    for (let i = 0; i < 6; i += 1) {
      const angle = this.rng.angle();
      this.burst(TOWER.x + Math.cos(angle) * 70, TOWER.y + Math.sin(angle) * 70, 5, '#ffd489', 140, 0.9);
    }
  }

  handleActions() {
    if (!this.input) return;
    for (const action of this.input.drainActions()) {
      if (action === 'pause') {
        if (this.state === 'playing') this.state = 'paused';
        else if (this.state === 'paused') this.state = 'playing';
      } else if (action === 'restart') {
        if (this.state !== 'title') this.startRun();
      } else if (action === 'confirm') {
        if (this.state === 'title' || this.state === 'gameover') this.startRun();
      } else if (action === 'pulse' && this.state === 'playing') {
        this.firePulse();
      }
    }
  }

  firePulse() {
    if (this.pulseCooldown > 0) return;
    this.pulseCooldown = PULSE.cooldown;
    this.pulseRing = PULSE.ringSeconds;
    this.shake = Math.max(this.shake, 5);
    if (this.sound) this.sound.pulse();

    for (const moth of this.moths) {
      if (moth.dead) continue;
      const dx = moth.x - TOWER.x;
      const dy = moth.y - TOWER.y;
      const dist = Math.hypot(dx, dy) || 1;
      const bearing = Math.atan2(dy, dx);
      if (dist <= PULSE.damageRadius) {
        if (moth.takeDamage(PULSE.damage)) {
          this.killMoth(moth, 0);
        }
      }
      if (dist <= PULSE.pushRadius) {
        const falloff = 1 - dist / PULSE.pushRadius;
        moth.push(bearing, PULSE.pushSpeed * (0.35 + falloff));
      }
    }
    this.moths = this.moths.filter((m) => !m.dead);
    for (let i = 0; i < 22; i += 1) {
      const angle = (i / 22) * TAU;
      this.particles.push(
        new Particle(
          TOWER.x + Math.cos(angle) * 30,
          TOWER.y + Math.sin(angle) * 30,
          Math.cos(angle) * 320,
          Math.sin(angle) * 320,
          0.5,
          2.4,
          '#cfe4ff',
          1.4,
        ),
      );
    }
  }

  killMoth(moth, rim) {
    moth.dead = true;
    const gained = this.ledger.addKill(moth.cfg.score, rim);
    this.stats.kills += 1;
    this.stats.bestCombo = Math.max(this.stats.bestCombo, this.ledger.combo);
    this.floatText(moth.x, moth.y - 8, `+${gained}`, rim > 0.6 ? '#ffe08a' : '#e9dcff', rim > 0.6 ? 24 : 19);
    if (this.flashes.length > 40) this.flashes.shift();
    this.flashes.push({ x: moth.x, y: moth.y, radius: moth.radius * 3.4, life: 0.2, maxLife: 0.2, color: moth.cfg.color });
    this.burst(moth.x, moth.y, moth.type === 'husk' ? 14 : 8, moth.cfg.color, 210, 0.55);
    this.shake = Math.max(this.shake, rim > 0.7 ? 2.6 : 1.4);
    this.playSfx('kill');

    if (moth.type === 'splitter') {
      for (const side of [-1, 1]) {
        const mite = new Moth(
          'mite',
          moth.x + Math.cos(moth.angle + side * 1.1) * 10,
          moth.y + Math.sin(moth.angle + side * 1.1) * 10,
          this.rng,
          1,
        );
        mite.spawnFade = 0;
        mite.push(moth.angle + side * 1.3, 90);
        this.moths.push(mite);
      }
    }
  }

  towerHit(moth) {
    moth.dead = true;
    this.lanterns -= 1;
    this.stats.hits += 1;
    this.ledger.breakCombo();
    this.shake = 14;
    this.flash = 0.7;
    this.dangerRing = 0.6;
    this.burst(TOWER.x, TOWER.y, 26, '#ff6f7a', 300, 0.8);
    if (this.sound) this.sound.harm();
    if (this.lanterns <= 0) this.endRun();
  }

  update(dt) {
    this.time += dt;
    this.shake *= Math.exp(-6.5 * dt);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    this.pulseRing = Math.max(0, this.pulseRing - dt);
    this.dangerRing = Math.max(0, this.dangerRing - dt);
    this.clearedLife = Math.max(0, this.clearedLife - dt);

    this.handleActions();

    if (this.state === 'paused' || this.state === 'title' || this.state === 'gameover') {
      this.updateEffects(dt);
      if (this.state === 'title') {
        this.beam.angle += dt * 0.22;
        this.beam.target = this.beam.angle;
      }
      if (this.state === 'gameover') this.beam.burning = false;
      return;
    }

    this.runTime += dt;
    if (this.input) {
      this.beam.aimAt(this.input.aim.x, this.input.aim.y);
      this.beam.update(dt, this.input);
    }
    if (this.beam.overheatedThisFrame && this.sound) this.sound.overheat();
    this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);

    this.director.update(dt, this);

    // Damage from the cone. Damage is per second, so a sweep still kills.
    for (const moth of this.moths) {
      moth.update(dt, this);
      if (moth.dead) continue;

      const look = this.beam.examine(moth.x, moth.y);
      if (look.inside) {
        moth.burn = 1;
        if (this.beam.burning) {
          const dps = this.beam.damageScale(look.rim);
          if (moth.takeDamage(BEAM.burnDps * dps * dt)) {
            this.killMoth(moth, look.rim);
            continue;
          }
        }
      }

      const dx = moth.x - TOWER.x;
      const dy = moth.y - TOWER.y;
      if (Math.hypot(dx, dy) < TOWER.hitRadius + moth.radius * 0.6) {
        this.towerHit(moth);
      }
    }
    this.moths = this.moths.filter((m) => !m.dead);

    for (const canister of this.canisters) {
      if (canister.update(dt, this.input ? this.input.aim : TOWER, OIL.magnetRadius, OIL.collectRadius)) {
        this.beam.cool(OIL.coolAmount);
        this.ledger.addFlat(OIL.score);
        this.floatText(canister.x, canister.y - 10, '+OIL', '#ffd489', 20);
        this.burst(canister.x, canister.y, 12, '#ffb545', 160, 0.6);
        if (this.sound) this.sound.pickup();
      }
    }
    this.canisters = this.canisters.filter((c) => !c.dead);

    this.oilTimer -= dt;
    if (this.oilTimer <= 0 && this.canisters.length < OIL.maxOnSea) {
      this.oilTimer = OIL.spawnEvery;
      const edge = this.edgePoint(this.rng.angle());
      this.canisters.push(new Canister(edge.x, edge.y, this.rng));
    }

    this.updateEffects(dt);
  }

  updateEffects(dt) {
    for (const flash of this.flashes) flash.life -= dt;
    this.flashes = this.flashes.filter((f) => f.life > 0);
    for (const particle of this.particles) particle.update(dt);
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const text of this.texts) text.update(dt);
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.state === 'gameover') {
      for (const moth of this.moths) moth.age += dt;
    }
  }

  get wave() {
    return this.director.wave;
  }

  get comboMultiplier() {
    return this.ledger.multiplier;
  }
}
