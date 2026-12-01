// Score, combo and the risk maths. A kill pays base points multiplied by the
// streak and by how far out in the beam it happened: the rim pays double, so
// leaning the light into the dark is always worth more than hosing the doorstep.

import { SCORE } from './config.js';

export class Ledger {
  constructor() {
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.kills = 0;
    this.best = 0;
    this.pendingBest = false;
  }

  get multiplier() {
    return Math.min(SCORE.comboMax, 1 + this.combo * SCORE.comboStep);
  }

  /** `rim` is 0 at the lamp and 1 at the beam's far edge. */
  addKill(base, rim) {
    const rangeFactor = 1 + rim;
    const gained = Math.round(base * this.multiplier * rangeFactor);
    this.score += gained;
    this.combo += 1;
    this.kills += 1;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    return gained;
  }

  addWaveClear(wave) {
    const gained = SCORE.waveClear * wave;
    this.score += gained;
    return gained;
  }

  addFlat(points) {
    this.score += points;
    return points;
  }

  breakCombo() {
    this.combo = 0;
  }

  loadBest() {
    try {
      const stored = Number.parseInt(localStorage.getItem(SCORE.bestKey) ?? '0', 10);
      this.best = Number.isFinite(stored) ? stored : 0;
    } catch {
      this.best = 0;
    }
    return this.best;
  }

  saveBest() {
    if (this.score <= this.best) return false;
    this.best = this.score;
    try {
      localStorage.setItem(SCORE.bestKey, String(this.best));
    } catch {
      /* private mode: the best simply does not survive the tab */
    }
    return true;
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.kills = 0;
  }
}
