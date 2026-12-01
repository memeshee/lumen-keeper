// Boot: size the canvas, wire the input, own the frame loop and stack the
// layers (sea and actors, HUD, banners, full-screen state). A `?shot=` query
// freezes a prepared scene for the screenshot harness.

import { VIEW } from './config.js';
import { Input } from './input.js';
import { SoundKit } from './audio.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Hud, drawHeatCaution } from './hud.js';
import { Overlays } from './overlays.js';
import { applyShot } from './shots.js';
import { parseSeed } from './random.js';

const canvas = document.getElementById('game');
canvas.dataset.w = String(VIEW.width);
canvas.dataset.h = String(VIEW.height);

const sound = new SoundKit();
const input = new Input(canvas, () => sound.unlock());
const renderer = new Renderer(canvas);
const hud = new Hud();
const overlays = new Overlays();
const ctx = renderer.ctx;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = parseSeed(params.get('seed'), 1);
const world = new World({ seed, input, sound });

if (shotName) {
  if (applyShot(world, shotName)) {
    renderer.time = 0.85;
  }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(VIEW.width * dpr);
  canvas.height = Math.round(VIEW.height * dpr);
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
resize();

let last = performance.now();
let announced = false;

function paint(dt) {
  renderer.draw(world, dt);
  if (world.state !== 'title') {
    hud.draw(ctx, world);
    drawHeatCaution(ctx, world);
  }
  overlays.drawBanners(ctx, world);
  if (world.state === 'title') overlays.drawTitle(ctx, world, renderer.time);
  else if (world.state === 'paused') overlays.drawPause(ctx);
  else if (world.state === 'gameover') overlays.drawGameOver(ctx, world, renderer.time);
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;

  if (shotName) {
    paint(0);
    if (!announced) {
      announced = true;
      window.__SHOT_READY = true;
      window.__SHOT_NAME = shotName;
      document.title = `Lumen Keeper — ${shotName}`;
    }
  } else {
    world.update(dt);
    paint(dt);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
window.__LUMEN = { world, renderer, input, sound };
