// Full-screen states and banners: the title, the pause card, the game-over
// card and the wave announcements. Kept apart from the HUD so the in-run
// screen stays uncluttered.

import { COLORS, FONTS, VIEW } from './config.js';

const TAU = Math.PI * 2;

function centerText(ctx, text, x, y, size, color, weight = 700, spacing = 0, family = FONTS.display) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function dim(ctx, alpha) {
  ctx.save();
  const grad = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 120, VIEW.width / 2, VIEW.height / 2, 780);
  grad.addColorStop(0, `rgba(3,6,16,${alpha * 0.7})`);
  grad.addColorStop(1, `rgba(2,4,12,${alpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
}

function rule(ctx, y, width, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(VIEW.width / 2 - width / 2, y);
  ctx.lineTo(VIEW.width / 2 - width / 2 + width * 0.3, y);
  ctx.moveTo(VIEW.width / 2 + width / 2 - width * 0.3, y);
  ctx.lineTo(VIEW.width / 2 + width / 2, y);
  ctx.stroke();
  ctx.restore();
}

export class Overlays {
  drawTitle(ctx, world, time) {
    dim(ctx, 0.55);
    const cx = VIEW.width / 2;
    centerText(ctx, 'THE LAST LIGHT ON A DROWNED COAST', cx, 104, 18, 'rgba(255,224,168,0.92)', 600, 8, FONTS.hud);
    rule(ctx, 134, 620, 'rgba(255,200,120,0.35)');

    ctx.save();
    const grad = ctx.createLinearGradient(0, 150, 0, 240);
    grad.addColorStop(0, '#fff8e6');
    grad.addColorStop(0.55, '#ffd489');
    grad.addColorStop(1, '#ff9f3c');
    ctx.font = `700 104px ${FONTS.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = '12px';
    ctx.shadowColor = 'rgba(255,170,60,0.55)';
    ctx.shadowBlur = 42;
    ctx.fillStyle = grad;
    ctx.fillText('LUMEN KEEPER', cx, 200);
    ctx.restore();

    centerText(
      ctx,
      'Hold the light to burn the shadow-moths — release before the lamp overheats.',
      cx,
      300,
      23,
      'rgba(255,240,214,0.92)',
      600,
      0,
      FONTS.body,
    );

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 17px ${FONTS.hud}`;
    ctx.fillStyle = 'rgba(204,222,250,0.88)';
    ctx.fillText('MOUSE  aim      HOLD LMB / SPACE  burn      RMB / E  pulse', cx, 352);
    ctx.fillText('P  pause      R  restart      ARROWS  steer when the mouse rests', cx, 384);
    ctx.restore();

    const pulse = 0.55 + 0.45 * Math.sin(time * 3.4);
    ctx.save();
    ctx.globalAlpha = pulse;
    centerText(ctx, 'PRESS ENTER', cx, 500, 30, '#ffd489', 700, 8, FONTS.hud);
    ctx.restore();

    centerText(ctx, `BEST  ${world.ledger.best}`, cx, 566, 20, 'rgba(255,227,180,0.55)', 600, 3, FONTS.hud);
    centerText(ctx, 'one rule · a hundred tides', cx, 612, 15, 'rgba(160,190,235,0.45)', 500, 2, FONTS.body);
  }

  drawPause(ctx) {
    dim(ctx, 0.5);
    centerText(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 - 20, 72, '#fff3d9', 700, 10);
    centerText(ctx, 'P  OR  ESC  TO RESUME', VIEW.width / 2, VIEW.height / 2 + 60, 19, 'rgba(255,214,150,0.8)', 600, 4, FONTS.hud);
  }

  drawGameOver(ctx, world, time) {
    dim(ctx, 0.6);
    const cx = VIEW.width / 2;
    const panelW = 860;
    const panelH = 512;
    const px = cx - panelW / 2;
    const py = 104;

    ctx.save();
    ctx.fillStyle = 'rgba(6,9,22,0.92)';
    ctx.strokeStyle = 'rgba(255,126,100,0.7)';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = 'rgba(255,90,70,0.4)';
    ctx.shadowBlur = 52;
    ctx.beginPath();
    ctx.roundRect(px, py, panelW, panelH, 20);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // A dying filament across the top of the card.
    ctx.save();
    const filament = ctx.createLinearGradient(px + 40, 0, px + panelW - 40, 0);
    filament.addColorStop(0, 'rgba(255,120,90,0)');
    filament.addColorStop(0.5, 'rgba(255,196,128,0.95)');
    filament.addColorStop(1, 'rgba(255,120,90,0)');
    ctx.fillStyle = filament;
    ctx.fillRect(px + 40, py + 1, panelW - 80, 3);
    ctx.restore();

    centerText(ctx, 'THE LIGHT GOES OUT', cx, py + 68, 54, '#ff9a7a', 700, 4, FONTS.display);
    centerText(ctx, 'F I N A L   S C O R E', cx, py + 140, 19, 'rgba(255,214,150,0.78)', 600, 6, FONTS.hud);

    ctx.save();
    ctx.font = `700 132px ${FONTS.hud}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.hud;
    ctx.shadowColor = 'rgba(255,190,90,0.6)';
    ctx.shadowBlur = 34;
    ctx.fillText(String(world.ledger.score).padStart(6, '0'), cx, py + 232);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(255,190,130,0.26)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px + 84, py + 312);
    ctx.lineTo(px + panelW - 84, py + 312);
    ctx.stroke();
    ctx.restore();

    centerText(ctx, `WAVE REACHED   ${String(world.wave).padStart(2, '0')}`, cx, py + 352, 30, 'rgba(255,243,217,0.94)', 700, 2, FONTS.hud);
    const isBest = world.ledger.score >= world.ledger.best && world.ledger.score > 0;
    centerText(
      ctx,
      isBest ? 'NEW BEST' : `BEST   ${String(world.ledger.best).padStart(6, '0')}`,
      cx,
      py + 398,
      26,
      isBest ? '#9ff0c8' : 'rgba(255,227,180,0.7)',
      700,
      2,
      FONTS.hud,
    );

    const pulse = 0.55 + 0.45 * Math.sin(time * 3.6);
    ctx.save();
    ctx.globalAlpha = pulse;
    centerText(ctx, 'PRESS  R  TO RESTART', cx, py + 464, 34, '#ffd489', 700, 5, FONTS.hud);
    ctx.restore();
  }

  drawBanners(ctx, world) {
    const banner = world.director.banner;
    if (banner && world.director.bannerLife > 0) {
      const life = world.director.bannerLife;
      const alpha = Math.min(1, life / 0.5, (2.4 - life) / 0.35);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      const spring = banner.title === 'SPRING TIDE';
      const color = spring ? '#9fe6ff' : '#ffd489';
      centerText(ctx, banner.title, VIEW.width / 2, 208, 62, color, 700, 12, FONTS.display);
      rule(ctx, 246, 520, spring ? 'rgba(140,220,255,0.4)' : 'rgba(255,200,120,0.4)');
      centerText(ctx, banner.sub, VIEW.width / 2, 272, 17, spring ? 'rgba(180,235,255,0.8)' : 'rgba(255,214,150,0.7)', 600, 4, FONTS.hud);
      ctx.restore();
    }

    if (world.cleared && world.clearedLife > 0) {
      const alpha = Math.min(1, world.clearedLife / 0.5);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      centerText(
        ctx,
        `WAVE ${world.cleared.wave} CLEARED   +${world.cleared.bonus}`,
        VIEW.width / 2,
        300,
        26,
        '#9ff0c8',
        700,
        4,
        FONTS.hud,
      );
      ctx.restore();
    }
  }
}

export { TAU };
