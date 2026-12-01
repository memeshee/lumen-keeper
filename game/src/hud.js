// The HUD: score, wave, lanterns, heat and pulse. Big, high contrast and always
// in the same place, so a glance is enough and a shrunken screenshot still reads.

import { COLORS, FONTS, HEAT, PULSE, VIEW } from './config.js';

function plate(ctx, x, y, w, h, accent = 'rgba(255,210,140,0.16)') {
  ctx.save();
  ctx.fillStyle = 'rgba(3,7,20,0.62)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function label(ctx, text, x, y, size = 15, color = COLORS.hudDim, spacing = 4) {
  ctx.save();
  ctx.font = `600 ${size}px ${FONTS.hud}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function lanternIcon(ctx, x, y, lit, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    glow.addColorStop(0, 'rgba(255,214,130,0.6)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  const frame = lit ? '#ffcf6a' : 'rgba(150,170,210,0.4)';
  const glass = lit ? 'rgba(255,196,96,0.3)' : 'rgba(28,42,72,0.55)';

  // Roof, glass, base: a lantern, not a padlock.
  ctx.fillStyle = frame;
  ctx.beginPath();
  ctx.moveTo(-11, -11);
  ctx.lineTo(11, -11);
  ctx.lineTo(6, -15);
  ctx.lineTo(-6, -15);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.roundRect(-9, -10, 18, 22, 4);
  ctx.fill();
  ctx.strokeStyle = frame;
  ctx.stroke();

  ctx.fillStyle = frame;
  ctx.fillRect(-10, 12, 20, 3);

  if (lit) {
    const flame = ctx.createRadialGradient(0, 2, 1, 0, 2, 9);
    flame.addColorStop(0, '#fffbe8');
    flame.addColorStop(0.5, '#ffe08a');
    flame.addColorStop(1, 'rgba(255,170,60,0.35)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(6, 1, 3.4, 6);
    ctx.quadraticCurveTo(0, 10, -3.4, 6);
    ctx.quadraticCurveTo(-6, 1, 0, -6);
    ctx.fill();
  } else {
    // A spent lantern is struck through: clearly lost, never a padlock.
    ctx.strokeStyle = 'rgba(255,110,120,0.65)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-9, 10);
    ctx.lineTo(9, -8);
    ctx.stroke();
  }
  ctx.restore();
}

export class Hud {
  draw(ctx, world) {
    this.drawScore(ctx, world);
    this.drawWave(ctx, world);
    this.drawBest(ctx, world);
    this.drawLanterns(ctx, world);
    this.drawHeat(ctx, world);
    this.drawPulse(ctx, world);
  }

  drawScore(ctx, world) {
    const cx = VIEW.width / 2;
    plate(ctx, cx - 178, 8, 356, 116);
    label(ctx, 'SCORE', cx, 28, 15, COLORS.hudDim, 7);

    ctx.save();
    ctx.font = `700 62px ${FONTS.hud}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.hud;
    ctx.shadowColor = 'rgba(255,190,90,0.55)';
    ctx.shadowBlur = 18;
    ctx.fillText(String(world.ledger.score).padStart(6, '0'), cx, 70);
    ctx.restore();

    const combo = world.ledger.combo;
    if (combo > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 21px ${FONTS.hud}`;
      ctx.fillStyle = COLORS.amber;
      ctx.fillText(`×${world.ledger.multiplier.toFixed(2)}`, cx - 44, 108);
      ctx.font = `600 14px ${FONTS.hud}`;
      ctx.fillStyle = COLORS.hudDim;
      ctx.fillText(`COMBO ${combo}`, cx + 30, 109);
      ctx.restore();
    } else {
      label(ctx, 'NO STREAK', cx, 108, 13, 'rgba(255,227,180,0.32)', 3);
    }
  }

  drawWave(ctx, world) {
    const x = VIEW.width - 8;
    plate(ctx, x - 232, 8, 232, 116);
    label(ctx, 'WAVE', x - 116, 30, 15, COLORS.hudDim, 7);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 48px ${FONTS.hud}`;
    ctx.fillStyle = COLORS.hud;
    ctx.fillText(String(world.wave).padStart(2, '0'), x - 116, 70);
    ctx.restore();

    const director = world.director;
    const left = Math.max(0, director.total - director.spawned) + world.moths.length;
    const spring = world.wave > 0 && world.wave % 5 === 0;
    label(
      ctx,
      spring ? 'SPRING TIDE' : `${left} LEFT`,
      x - 116,
      104,
      13,
      spring ? '#8fe3ff' : 'rgba(255,227,180,0.5)',
      3,
    );
  }

  drawBest(ctx, world) {
    plate(ctx, 8, 8, 190, 58);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 13px ${FONTS.hud}`;
    ctx.fillStyle = COLORS.hudDim;
    ctx.letterSpacing = '3px';
    ctx.fillText('BEST', 22, 26);
    ctx.letterSpacing = '0px';
    ctx.font = `700 22px ${FONTS.hud}`;
    ctx.fillStyle = 'rgba(255,243,217,0.85)';
    ctx.fillText(String(world.ledger.best).padStart(6, '0'), 22, 48);
    ctx.restore();
  }

  drawLanterns(ctx, world) {
    plate(ctx, 8, VIEW.height - 104, 252, 96);
    ctx.save();
    ctx.font = `600 14px ${FONTS.hud}`;
    ctx.fillStyle = COLORS.hudDim;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = '4px';
    ctx.fillText('LANTERNS', 24, VIEW.height - 84);
    ctx.restore();
    for (let i = 0; i < 3; i += 1) {
      lanternIcon(ctx, 44 + i * 64, VIEW.height - 44, i < world.lanterns, 1.15);
    }
  }

  drawHeat(ctx, world) {
    const w = 420;
    const x = VIEW.width / 2 - w / 2;
    const y = VIEW.height - 104;
    plate(ctx, x, y, w, 96);

    const ratio = world.beam.heatRatio;
    const hot = ratio > 0.72;
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `600 14px ${FONTS.hud}`;
    ctx.fillStyle = hot ? '#ff8f6a' : COLORS.hudDim;
    ctx.letterSpacing = '3px';
    ctx.fillText('HEAT', x + 22, y + 26);

    ctx.textAlign = 'right';
    ctx.fillStyle = hot ? '#ff8f6a' : 'rgba(255,243,217,0.75)';
    ctx.fillText(`${Math.round(ratio * 100)}%`, x + w - 22, y + 26);
    ctx.restore();

    const bx = x + 22;
    const by = y + 48;
    const bw = w - 44;
    const bh = 24;
    ctx.save();
    ctx.fillStyle = 'rgba(10,16,34,0.9)';
    ctx.strokeStyle = 'rgba(255,210,140,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    if (ratio > 0.001) {
      const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      grad.addColorStop(0, '#ffd489');
      grad.addColorStop(0.55, '#ffab3d');
      grad.addColorStop(1, '#ff5f4a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 2, Math.max(0, (bw - 4) * ratio), bh - 4, 4);
      ctx.fill();
    }

    // Tick marks at each quarter so the danger threshold is legible.
    ctx.strokeStyle = 'rgba(6,10,24,0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(bx + (bw * i) / 4, by + 2);
      ctx.lineTo(bx + (bw * i) / 4, by + bh - 2);
      ctx.stroke();
    }

    if (world.beam.stutter > 0) {
      const blink = 0.55 + 0.45 * Math.sin(world.time * 22);
      ctx.font = `700 15px ${FONTS.hud}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255,95,110,${blink})`;
      ctx.letterSpacing = '4px';
      ctx.fillText('LAMP OUT', VIEW.width / 2, by + bh + 16);
    }
    ctx.restore();
  }

  drawPulse(ctx, world) {
    const w = 232;
    const x = VIEW.width - 8 - w;
    const y = VIEW.height - 104;
    plate(ctx, x, y, w, 96);
    label(ctx, 'PULSE', x + 60, y + 26, 14, COLORS.hudDim, 4);

    const ready = world.pulseCooldown <= 0;
    const ratio = ready ? 1 : 1 - world.pulseCooldown / PULSE.cooldown;
    const cx = x + 44;
    const cy = y + 60;
    ctx.save();
    ctx.strokeStyle = 'rgba(180,210,255,0.18)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = ready ? '#cfe4ff' : 'rgba(150,190,255,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();

    if (ready) {
      ctx.fillStyle = 'rgba(207,228,255,0.9)';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 22px ${FONTS.hud}`;
    ctx.fillStyle = ready ? '#dcecff' : 'rgba(200,220,255,0.55)';
    ctx.fillText(ready ? 'READY' : `${world.pulseCooldown.toFixed(1)}s`, x + 78, y + 58);
    ctx.font = `600 12px ${FONTS.hud}`;
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('RMB / E', x + 78, y + 78);
    ctx.restore();
  }
}

export function drawHeatCaution(ctx, world) {
  if (world.beam.heatRatio < 0.9) return;
  const alpha = (world.beam.heatRatio - 0.9) * 2.2;
  ctx.save();
  ctx.strokeStyle = `rgba(255,110,90,${alpha * 0.5})`;
  ctx.lineWidth = 10;
  ctx.strokeRect(4, 4, VIEW.width - 8, VIEW.height - 8);
  ctx.restore();
}

export { HEAT };
