// The beam: where it points, how hot the lamp is, and what the cone touches.
// Damage is applied continuously by the world; this module owns the geometry
// and the heat budget so the two cannot drift apart.

import { BEAM, HEAT, TOWER } from './config.js';

export function angleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class Beam {
  constructor() {
    this.angle = -Math.PI / 2;
    this.target = this.angle;
    this.heat = 0;
    this.burning = false;
    this.wantsBurn = false;
    this.stutter = 0;
    this.stutterLength = HEAT.stutterSeconds;
    this.overheatedThisFrame = false;
    this.flicker = 1;
  }

  reset() {
    this.angle = -Math.PI / 2;
    this.target = this.angle;
    this.heat = 0;
    this.burning = false;
    this.wantsBurn = false;
    this.stutter = 0;
    this.overheatedThisFrame = false;
    this.flicker = 1;
  }

  aimAt(x, y) {
    const dx = x - TOWER.x;
    const dy = y - TOWER.y;
    if (dx * dx + dy * dy > 16) this.target = Math.atan2(dy, dx);
  }

  steer(direction, dt) {
    this.target += direction * 2.9 * dt;
  }

  get ready() {
    return this.stutter <= 0;
  }

  get heatRatio() {
    return Math.max(0, Math.min(1, this.heat / HEAT.max));
  }

  update(dt, input) {
    this.overheatedThisFrame = false;
    if (input.steering) this.steer(input.arrowTurn, dt);

    const delta = angleDelta(this.angle, this.target);
    const step = BEAM.turnRate * dt;
    this.angle += Math.max(-step, Math.min(step, delta));

    if (this.stutter > 0) {
      this.stutter = Math.max(0, this.stutter - dt);
      this.heat = HEAT.max * (this.stutter / this.stutterLength) * 0.6;
      this.burning = false;
      this.flicker = 0.35 + Math.random() * 0.45;
      if (this.stutter <= 0) {
        this.heat = 0;
        this.flicker = 1;
      }
      return;
    }

    this.wantsBurn = input.burning;
    this.burning = this.wantsBurn;
    if (this.burning) {
      this.heat += HEAT.burnPerSecond * dt;
      if (this.heat >= HEAT.max) {
        this.heat = HEAT.max;
        this.stutter = HEAT.stutterSeconds;
        this.burning = false;
        this.overheatedThisFrame = true;
        this.flicker = 0.3;
      }
    } else {
      this.heat = Math.max(0, this.heat - HEAT.coolPerSecond * dt);
    }
  }

  cool(amount) {
    this.heat = Math.max(0, this.heat - amount);
  }

  hasFuelFor(seconds) {
    return this.heat + seconds * HEAT.burnPerSecond < HEAT.max;
  }

  /**
   * Where a point sits in the cone: `inside` for damage, `rim` 0..1 for the
   * risk bonus (0 at the lamp, 1 at the far edge).
   */
  examine(x, y) {
    const dx = x - TOWER.x;
    const dy = y - TOWER.y;
    const dist = Math.hypot(dx, dy);
    if (dist < TOWER.baseRadius || dist > BEAM.range) return { inside: false, rim: 0, dist };
    const bearing = Math.atan2(dy, dx);
    const off = Math.abs(angleDelta(this.angle, bearing));
    const rim = dist / BEAM.range;
    const width = BEAM.halfAngle * (1 - 0.15 * rim);
    return { inside: off <= width, rim, dist, off };
  }

  damageScale(rim) {
    return 1 - BEAM.edgeFalloff * rim;
  }
}
