// Deterministic RNG (mulberry32). Every wave, every shot and every wobble draws
// from one of these so a seeded run replays exactly — the screenshot harness
// depends on that, and so does a fair "same seed, same tide" restart.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * next()),
    pick: (list) => list[Math.floor(next() * list.length)],
    angle: () => next() * Math.PI * 2,
    sign: () => (next() < 0.5 ? -1 : 1),
  };
}

export function parseSeed(text, fallback = 1) {
  const value = Number.parseInt(String(text ?? ''), 10);
  return Number.isFinite(value) ? value >>> 0 : fallback;
}
