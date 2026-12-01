// All drawing for the sea, the lighthouse, the beam, the moths and the sparks.
// Moth art is pre-rendered once per type into small offscreen canvases so the
// frame loop only blits rotated sprites; everything else is gradients and paths.

import { BEAM, COLORS, MOTH_TYPES, PULSE, TOWER, VIEW } from './config.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  const n = Number.parseInt(value.length === 3 ? value.replace(/./g, (c) => c + c) : value, 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

function mothShape(g, type, fill, stroke) {
  const wings = type === 'lurker' ? 26 : type === 'husk' ? 17 : 20;
  const sweep = type === 'lurker' ? 0.35 : 0;
  g.fillStyle = fill;
  g.strokeStyle = stroke;
  g.lineWidth = 1.6;

  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(5, side * 2);
    g.quadraticCurveTo(-2 + sweep * 6, side * wings, -16, side * (wings - 2));
    g.quadraticCurveTo(-11, side * 7, -7, side * 1.5);
    g.closePath();
    g.fill();
    g.stroke();
  }

  if (type === 'husk') {
    g.beginPath();
    g.ellipse(1, 0, 10, 6.6, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(1, 0, 6.6, 0, TAU);
    g.moveTo(-4, -5.4);
    g.lineTo(-4, 5.4);
    g.moveTo(4, -5.4);
    g.lineTo(4, 5.4);
    g.stroke();
  } else {
    g.beginPath();
    g.ellipse(1, 0, 10.5, 4, 0, 0, TAU);
    g.fill();
  }

  g.beginPath();
  g.arc(11.5, 0, 3.4, 0, TAU);
  g.fill();
  g.fillStyle = '#0a1024';
  g.beginPath();
  g.arc(12.6, -1.2, 1.1, 0, TAU);
  g.arc(12.6, 1.2, 1.1, 0, TAU);
  g.fill();

  g.strokeStyle = stroke;
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(13, 1);
  g.quadraticCurveTo(21, 7, 25, 11);
  g.moveTo(13, -1);
  g.quadraticCurveTo(21, -7, 25, -11);
  g.stroke();

  if (type === 'splitter') {
    // A forked tail: this one comes apart when it dies.
    g.beginPath();
    g.moveTo(-9, 0);
    g.lineTo(-19, 7);
    g.moveTo(-9, 0);
    g.lineTo(-19, -7);
    g.stroke();
  }
}

function makeMothSprite(type, cfg) {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  g.translate(size / 2, size / 2);

  // Soft halo, baked once so the frame loop never pays for a shadow or a blur.
  const glow = g.createRadialGradient(0, 0, 2, 0, 0, 34);
  glow.addColorStop(0, cfg.glow);
  glow.addColorStop(0.55, cfg.glow.replace(/[\d.]+\)$/, '0.14)'));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(0, 0, 34, 0, TAU);
  g.fill();

  // A near-black silhouette a size up: the outline is part of the sprite.
  g.save();
  g.scale(1.22, 1.22);
  mothShape(g, type, 'rgba(3,6,16,0.95)', 'rgba(3,6,16,0.95)');
  g.restore();

  mothShape(g, type, cfg.wing, cfg.color);
  g.fillStyle = cfg.color;
  g.beginPath();
  g.ellipse(1, 0, 10.5, 4, 0, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(11.5, 0, 3.4, 0, TAU);
  g.fill();

  return canvas;
}

function makeSeaCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  const rng = makeRng(0x5ea51de);

  const base = g.createRadialGradient(TOWER.x, TOWER.y, 30, TOWER.x, TOWER.y, 820);
  base.addColorStop(0, '#102141');
  base.addColorStop(0.35, COLORS.seaMid);
  base.addColorStop(0.75, COLORS.seaDeep);
  base.addColorStop(1, '#02050f');
  g.fillStyle = base;
  g.fillRect(0, 0, VIEW.width, VIEW.height);

  // Slow currents: wide soft rings that read as a drowned caldera.
  for (let i = 0; i < 9; i += 1) {
    const radius = 120 + i * 78 + rng.range(-14, 14);
    g.strokeStyle = `rgba(74,118,198,${0.055 - i * 0.004})`;
    g.lineWidth = rng.range(1.2, 3.4);
    g.beginPath();
    g.arc(TOWER.x, TOWER.y, radius, 0, TAU);
    g.stroke();
  }

  // Foam specks and distant swell.
  for (let i = 0; i < 620; i += 1) {
    const x = rng.range(0, VIEW.width);
    const y = rng.range(0, VIEW.height);
    const distance = Math.hypot(x - TOWER.x, y - TOWER.y);
    const alpha = rng.range(0.02, 0.1) * Math.min(1, distance / 240);
    g.fillStyle = `rgba(150,196,255,${alpha})`;
    const r = rng.range(0.6, 1.9);
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }

  // Corner shadow so the HUD plates always sit on something dark.
  const vignette = g.createRadialGradient(TOWER.x, TOWER.y, 240, TOWER.x, TOWER.y, 780);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.7, 'rgba(0,0,0,0.28)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.72)');
  g.fillStyle = vignette;
  g.fillRect(0, 0, VIEW.width, VIEW.height);

  return canvas;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.sea = makeSeaCanvas();
    this.sprites = {};
    for (const [type, cfg] of Object.entries(MOTH_TYPES)) {
      this.sprites[type] = makeMothSprite(type, cfg);
    }
    this.time = 0;
  }

  draw(world, dt) {
    this.time += dt;
    const ctx = this.ctx;
    const shake = world.shake;
    const ox = (Math.random() - 0.5) * shake * 2;
    const oy = (Math.random() - 0.5) * shake * 2;

    ctx.save();
    ctx.translate(ox, oy);
    ctx.drawImage(this.sea, 0, 0);

    this.drawCurrents(ctx, world);
    this.drawCanisters(ctx, world);
    this.drawBeam(ctx, world);
    this.drawTower(ctx, world);
    this.drawMoths(ctx, world);
    this.drawFlashes(ctx, world);
    this.drawParticles(ctx, world);
    this.drawRings(ctx, world);
    this.drawTexts(ctx, world);
    ctx.restore();

    if (world.flash > 0.01) {
      const ctx2 = this.ctx;
      ctx2.save();
      const flash = ctx2.createRadialGradient(TOWER.x, TOWER.y, 60, TOWER.x, TOWER.y, 760);
      flash.addColorStop(0, `rgba(255,90,110,${0.05 * world.flash})`);
      flash.addColorStop(1, `rgba(255,40,70,${0.5 * world.flash})`);
      ctx2.fillStyle = flash;
      ctx2.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx2.restore();
    }
  }

  drawCurrents(ctx, world) {
    const ctxg = ctx;
    ctxg.save();
    ctxg.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i += 1) {
      const phase = (this.time * 0.05 + i * 0.25) % 1;
      const radius = 90 + phase * 620;
      ctxg.strokeStyle = `rgba(96,150,240,${0.05 * (1 - phase)})`;
      ctxg.lineWidth = 2;
      ctxg.beginPath();
      ctxg.arc(TOWER.x, TOWER.y, radius, 0, TAU);
      ctxg.stroke();
    }
    ctxg.restore();
  }

  drawBeam(ctx, world) {
    const beam = world.beam;
    const strength = beam.stutter > 0 ? beam.flicker * 0.5 : beam.burning ? 1 : 0.62;
    const range = BEAM.range;
    const x1 = TOWER.x + Math.cos(beam.angle) * range;
    const y1 = TOWER.y + Math.sin(beam.angle) * range;
    const showCone = world.state !== 'title';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Six nested cones fake a soft edge far more cheaply than a blur filter.
    const layers = [
      { width: 1.5, alpha: 0.035, color: '255,146,48' },
      { width: 1.24, alpha: 0.05, color: '255,158,58' },
      { width: 1.0, alpha: 0.075, color: '255,174,72' },
      { width: 0.72, alpha: 0.1, color: '255,192,96' },
      { width: 0.42, alpha: 0.14, color: '255,214,140' },
      { width: 0.19, alpha: 0.22, color: '255,244,208' },
    ];
    if (showCone) for (const layer of layers) {
      const spread = BEAM.halfAngle * layer.width;
      const grad = ctx.createLinearGradient(TOWER.x, TOWER.y, x1, y1);
      grad.addColorStop(0, `rgba(${layer.color},${Math.min(0.85, layer.alpha * 2.2 * strength)})`);
      grad.addColorStop(0.2, `rgba(${layer.color},${layer.alpha * strength})`);
      grad.addColorStop(0.68, `rgba(${layer.color},${layer.alpha * strength * 0.4})`);
      grad.addColorStop(1, `rgba(${layer.color},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(TOWER.x, TOWER.y);
      ctx.arc(TOWER.x, TOWER.y, range, beam.angle - spread, beam.angle + spread);
      ctx.closePath();
      ctx.fill();
    }

    // Two faint filaments give the cone some internal motion.
    if (showCone) for (const offset of [-0.42, 0.38]) {
      const a = beam.angle + BEAM.halfAngle * offset;
      const inner = ctx.createLinearGradient(TOWER.x, TOWER.y, TOWER.x + Math.cos(a) * range, TOWER.y + Math.sin(a) * range);
      inner.addColorStop(0, `rgba(255,244,214,${0.16 * strength})`);
      inner.addColorStop(0.7, `rgba(255,220,160,${0.05 * strength})`);
      inner.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.strokeStyle = inner;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(TOWER.x, TOWER.y);
      ctx.lineTo(TOWER.x + Math.cos(a) * range, TOWER.y + Math.sin(a) * range);
      ctx.stroke();
    }

    // The hot needle at the centre of the cone.
    if (showCone) {
    ctx.strokeStyle = `rgba(255,250,232,${0.34 * strength})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(TOWER.x + Math.cos(beam.angle) * 40, TOWER.y + Math.sin(beam.angle) * 40);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    }
    ctx.restore();

    // Lamp bloom, warm and stronger while burning.
    const bloom = ctx.createRadialGradient(TOWER.x, TOWER.y, 4, TOWER.x, TOWER.y, 130);
    bloom.addColorStop(0, `rgba(255,236,186,${0.55 * strength})`);
    bloom.addColorStop(0.4, `rgba(255,180,86,${0.18 * strength})`);
    bloom.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(TOWER.x, TOWER.y, 130, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawTower(ctx, world) {
    const { x, y } = TOWER;
    const pulse = 1 + Math.sin(this.time * 2.6) * 0.03;

    ctx.save();
    ctx.translate(x, y);

    // Wet stone footing.
    ctx.fillStyle = '#0a1128';
    ctx.beginPath();
    ctx.arc(0, 0, TOWER.baseRadius + 10, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = 'rgba(120,160,220,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, TOWER.baseRadius + 10, 0, TAU);
    ctx.stroke();

    ctx.fillStyle = '#243352';
    ctx.beginPath();
    ctx.arc(0, 0, TOWER.baseRadius, 0, TAU);
    ctx.fill();

    // Stone blocks around the tower base.
    for (let i = 0; i < 10; i += 1) {
      const a0 = (i / 10) * TAU;
      const a1 = ((i + 1) / 10) * TAU;
      ctx.beginPath();
      ctx.arc(0, 0, TOWER.baseRadius - 3, a0 + 0.02, a1 - 0.02);
      ctx.arc(0, 0, TOWER.baseRadius - 14, a1 - 0.02, a0 + 0.02, true);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#2c3d5e' : '#22304d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(150,190,240,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const lamp = ctx.createRadialGradient(0, 0, 2, 0, 0, 34 * pulse);
    lamp.addColorStop(0, '#fffdf2');
    lamp.addColorStop(0.35, '#ffe4a0');
    lamp.addColorStop(0.7, '#ffb545');
    lamp.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(0, 0, 34 * pulse, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#fff8e2';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  drawMoths(ctx, world) {
    for (const moth of world.moths) {
      const cfg = moth.cfg;
      const sprite = this.sprites[moth.type];
      const scale = (moth.radius / 9) * 1.05;
      const size = 96 * scale;

      ctx.save();
      ctx.translate(moth.x, moth.y);
      ctx.rotate(moth.angle);
      if (moth.spawnFade > 0) ctx.globalAlpha = 1 - moth.spawnFade / 0.45;
      ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
      if (moth.burn > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, moth.burn) * 0.5;
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
      }
      ctx.restore();

      // A husk wears its remaining armour as a cold ring.
      if (moth.type === 'husk' && moth.hp < moth.maxHp) {
        ctx.save();
        ctx.strokeStyle = 'rgba(190,228,255,0.8)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(moth.x, moth.y, moth.radius + 7, -Math.PI / 2, -Math.PI / 2 + TAU * (moth.hp / moth.maxHp));
        ctx.stroke();
        ctx.restore();
      }

      // A lurker about to dash is unmistakable: it flares and draws a line.
      if (moth.type === 'lurker' && moth.mode === 'wind') {
        const heat = 1 - moth.modeTimer / 0.45;
        const bearing = Math.atan2(TOWER.y - moth.y, TOWER.x - moth.x);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255,110,158,${0.3 + heat * 0.45})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 9]);
        ctx.beginPath();
        ctx.moveTo(moth.x + Math.cos(bearing) * 14, moth.y + Math.sin(bearing) * 14);
        ctx.lineTo(moth.x + Math.cos(bearing) * 66, moth.y + Math.sin(bearing) * 66);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(moth.x, moth.y, moth.radius + 5 + heat * 15, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawCanisters(ctx, world) {
    for (const can of world.canisters) {
      const bob = Math.sin(this.time * 3 + can.phase) * 2.5;
      ctx.save();
      ctx.translate(can.x, can.y + bob);

      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 36);
      glow.addColorStop(0, 'rgba(255,196,96,0.55)');
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, TAU);
      ctx.fill();

      ctx.rotate(Math.sin(this.time * 1.6 + can.phase) * 0.18);
      ctx.fillStyle = '#f0a83c';
      ctx.strokeStyle = '#ffe2a6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-9, -13, 18, 26, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3a2208';
      ctx.fillRect(-6, -17, 12, 5);
      ctx.fillStyle = '#fff0c4';
      ctx.beginPath();
      ctx.arc(0, 1, 4.2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  drawRings(ctx, world) {
    if (world.pulseRing > 0) {
      const t = 1 - world.pulseRing / PULSE.ringSeconds;
      const radius = 40 + t * PULSE.pushRadius;
      const fade = Math.max(0, 1 - t);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const band = ctx.createRadialGradient(
        TOWER.x,
        TOWER.y,
        Math.max(1, radius - 54),
        TOWER.x,
        TOWER.y,
        radius + 54,
      );
      band.addColorStop(0, 'rgba(90,150,255,0)');
      band.addColorStop(0.5, `rgba(196,230,255,${0.42 * fade})`);
      band.addColorStop(1, 'rgba(90,150,255,0)');
      ctx.fillStyle = band;
      ctx.beginPath();
      ctx.arc(TOWER.x, TOWER.y, radius + 54, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = `rgba(236,248,255,${1 * fade})`;
      ctx.lineWidth = 17 * fade + 3;
      ctx.beginPath();
      ctx.arc(TOWER.x, TOWER.y, radius, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255,240,200,${0.65 * fade})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(TOWER.x, TOWER.y, radius * 0.82, 0, TAU);
      ctx.stroke();

      const flash = ctx.createRadialGradient(TOWER.x, TOWER.y, 4, TOWER.x, TOWER.y, 150);
      flash.addColorStop(0, `rgba(240,250,255,${0.5 * fade})`);
      flash.addColorStop(1, 'rgba(160,200,255,0)');
      ctx.fillStyle = flash;
      ctx.beginPath();
      ctx.arc(TOWER.x, TOWER.y, 150, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    if (world.dangerRing > 0) {
      const t = 1 - world.dangerRing / 0.6;
      ctx.save();
      ctx.strokeStyle = `rgba(255,80,96,${0.8 * (1 - t)})`;
      ctx.lineWidth = 6 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(TOWER.x, TOWER.y, 56 + t * 190, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawFlashes(ctx, world) {
    if (world.flashes.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const flash of world.flashes) {
      const t = flash.life / flash.maxLife;
      const grad = ctx.createRadialGradient(flash.x, flash.y, 1, flash.x, flash.y, flash.radius * (1.4 - t * 0.4));
      grad.addColorStop(0, `rgba(255,252,236,${0.7 * t})`);
      grad.addColorStop(0.45, `rgba(${hexToRgb(flash.color)},${0.34 * t})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(flash.x, flash.y, flash.radius * (1.4 - t * 0.4), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  drawParticles(ctx, world) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of world.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const len = Math.min(9, Math.hypot(p.vx, p.vy) * 0.02);
      const angle = Math.atan2(p.vy, p.vx);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.fillRect(-len, -p.size / 2, len + p.size, p.size);
      ctx.restore();
    }
    ctx.restore();
  }

  drawTexts(ctx, world) {
    ctx.save();
    ctx.textAlign = 'center';
    for (const text of world.texts) {
      const alpha = Math.min(1, text.life / 0.35);
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${text.size}px "Consolas", monospace`;
      ctx.fillStyle = text.color;
      ctx.fillText(text.text, text.x, text.y);
    }
    ctx.restore();
  }
}
