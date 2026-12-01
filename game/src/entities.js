// Everything that moves across the sea: shadow-moths, the oil canisters that
// cool the lamp, sparks, and the floating score numbers. No drawing happens
// here — each entity only advances its own state.

import { MOTH_TYPES, OIL, TOWER } from './config.js';

export class Moth {
  constructor(type, x, y, rng, speedScale = 1) {
    const cfg = MOTH_TYPES[type];
    this.type = type;
    this.cfg = cfg;
    this.x = x;
    this.y = y;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.radius = cfg.radius;
    this.speed = cfg.speed * speedScale;
    this.angle = Math.atan2(TOWER.y - y, TOWER.x - x);
    this.phase = rng.range(0, Math.PI * 2);
    this.wobbleRate = cfg.wobbleRate * rng.range(0.85, 1.15);
    this.age = 0;
    this.hurt = 0;
    this.dead = false;
    this.burn = 0;
    this.pushX = 0;
    this.pushY = 0;
    this.spawnFade = 0.45;
    this.mode = type === 'lurker' ? 'drift' : 'direct';
    this.modeTimer = type === 'lurker' ? rng.range(1.1, 1.8) : 0;
    this.dashX = 0;
    this.dashY = 0;
    this.scale = rng.range(0.92, 1.08);
  }

  get alive() {
    return !this.dead;
  }

  takeDamage(amount) {
    if (this.dead) return false;
    this.hp -= amount;
    this.hurt = Math.min(1, this.hurt + 0.55);
    if (this.hp <= 0) {
      this.dead = true;
      return true;
    }
    return false;
  }

  update(dt, world) {
    this.age += dt;
    this.hurt = Math.max(0, this.hurt - dt * 5.5);
    this.spawnFade = Math.max(0, this.spawnFade - dt);
    this.burn = Math.max(0, this.burn - dt * 3);

    const dx = TOWER.x - this.x;
    const dy = TOWER.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const bearing = Math.atan2(dy, dx);

    let speed = this.speed;
    if (this.type === 'lurker') {
      speed = this.updateLurker(dt, bearing);
    }

    const wobble = Math.sin(this.age * this.wobbleRate + this.phase) * this.cfg.wobble;
    const vx = Math.cos(bearing) * speed - Math.sin(bearing) * wobble;
    const vy = Math.sin(bearing) * speed + Math.cos(bearing) * wobble;

    this.x += (vx + this.pushX) * dt;
    this.y += (vy + this.pushY) * dt;

    const pushDecay = Math.exp(-4.2 * dt);
    this.pushX *= pushDecay;
    this.pushY *= pushDecay;

    // Face the way it travels; lurkers keep their bearing while winding up.
    if (this.type === 'lurker' && this.mode === 'wind') {
      this.angle = Math.atan2(world.input.aim.y - this.y, world.input.aim.x - this.x);
    } else {
      const moveAngle = Math.atan2(vy, vx);
      if (speed > 4) this.angle = moveAngle;
    }
    return dist;
  }

  updateLurker(dt, bearing) {
    this.modeTimer -= dt;
    if (this.mode === 'drift') {
      if (this.modeTimer <= 0) {
        this.mode = 'wind';
        this.modeTimer = 0.45;
      }
      return this.speed;
    }
    if (this.mode === 'wind') {
      if (this.modeTimer <= 0) {
        this.mode = 'dash';
        this.modeTimer = 0.5;
        this.dashX = Math.cos(bearing);
        this.dashY = Math.sin(bearing);
      }
      return 6;
    }
    if (this.mode === 'dash') {
      if (this.modeTimer <= 0) {
        this.mode = 'drift';
        this.modeTimer = 1.6;
      }
      this.x += this.dashX * 300 * dt;
      this.y += this.dashY * 300 * dt;
      return 0;
    }
    return this.speed;
  }

  push(bearing, force) {
    this.pushX += Math.cos(bearing) * force;
    this.pushY += Math.sin(bearing) * force;
  }
}

export class Canister {
  constructor(x, y, rng) {
    this.x = x;
    this.y = y;
    this.phase = rng.range(0, Math.PI * 2);
    this.spin = rng.range(-0.6, 0.6);
    this.age = 0;
    this.dead = false;
    this.magnet = 0;
  }

  update(dt, aim, magnetRadius, collectRadius) {
    this.age += dt;
    this.phase += this.spin * dt;
    const dx = aim.x - this.x;
    const dy = aim.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist < magnetRadius) {
      this.magnet = Math.min(1, this.magnet + dt * 3);
      const pull = 120 + 240 * (1 - dist / magnetRadius);
      this.x += (dx / (dist || 1)) * pull * dt;
      this.y += (dy / (dist || 1)) * pull * dt;
    } else {
      this.magnet = Math.max(0, this.magnet - dt * 2);
      const towardX = TOWER.x - this.x;
      const towardY = TOWER.y - this.y;
      const towardLen = Math.hypot(towardX, towardY) || 1;
      this.x += (towardX / towardLen) * OIL.speed * dt;
      this.y += (towardY / towardLen) * OIL.speed * dt;
    }

    if (dist < collectRadius) {
      this.dead = true;
      return true;
    }
    return false;
  }
}

export class Particle {
  constructor(x, y, vx, vy, life, size, color, drag = 2.4, kind = 'spark') {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
    this.drag = drag;
    this.kind = kind;
  }

  update(dt) {
    this.life -= dt;
    const damp = Math.exp(-this.drag * dt);
    this.vx *= damp;
    this.vy *= damp;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    return this.life > 0;
  }
}

export class FloatText {
  constructor(x, y, text, color, size = 22, life = 0.9) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.life -= dt;
    this.y -= 46 * dt;
    return this.life > 0;
  }
}
