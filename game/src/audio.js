// Procedural sound: oscillators and filtered noise only, no audio files and no
// network. The kit is created on the first user gesture (browsers require it)
// and every voice is one-shot, so overlapping kills never leave a stuck node.

const NOTE = { c: 261.63, d: 293.66, e: 329.63, g: 392.0, a: 440.0 };

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.24;
    this.master.connect(this.ctx.destination);
    this.noise = this.makeNoiseBuffer();
  }

  makeNoiseBuffer() {
    const length = Math.floor(this.ctx.sampleRate * 0.5);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  tone({ freq = 440, end = freq, dur = 0.12, type = 'sine', gain = 0.5, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, end), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  burst({ dur = 0.2, gain = 0.4, low = 300, high = 2400, delay = 0 }) {
    if (!this.ctx || this.muted || !this.noise) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(high, t0);
    filter.frequency.exponentialRampToValueAtTime(low, t0 + dur);
    filter.Q.value = 0.9;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  zap() {
    this.tone({ freq: 880, end: 320, dur: 0.09, type: 'triangle', gain: 0.18 });
  }

  kill() {
    this.tone({ freq: NOTE.e * 2, end: NOTE.a * 2, dur: 0.08, type: 'square', gain: 0.12 });
    this.burst({ dur: 0.08, gain: 0.12, low: 900, high: 2600 });
  }

  harm() {
    this.burst({ dur: 0.32, gain: 0.5, low: 90, high: 900 });
    this.tone({ freq: 140, end: 54, dur: 0.42, type: 'sawtooth', gain: 0.4 });
  }

  pulse() {
    this.tone({ freq: 180, end: 60, dur: 0.34, type: 'sine', gain: 0.42 });
    this.burst({ dur: 0.28, gain: 0.28, low: 200, high: 1800 });
  }

  pickup() {
    this.tone({ freq: NOTE.c * 2, end: NOTE.e * 2, dur: 0.1, type: 'sine', gain: 0.22 });
    this.tone({ freq: NOTE.e * 2, end: NOTE.g * 2, dur: 0.14, type: 'sine', gain: 0.16, delay: 0.07 });
  }

  overheat() {
    this.burst({ dur: 0.5, gain: 0.34, low: 80, high: 700 });
    this.tone({ freq: 220, end: 70, dur: 0.5, type: 'triangle', gain: 0.26 });
  }

  waveUp() {
    this.tone({ freq: NOTE.g, end: NOTE.g * 1.5, dur: 0.16, type: 'triangle', gain: 0.2 });
    this.tone({ freq: NOTE.c * 2, end: NOTE.e * 2, dur: 0.22, type: 'triangle', gain: 0.14, delay: 0.1 });
  }

  gameOver() {
    [NOTE.a, NOTE.e, NOTE.d, NOTE.c].forEach((f, i) => {
      this.tone({ freq: f, end: f * 0.98, dur: 0.5, type: 'sine', gain: 0.26, delay: i * 0.18 });
    });
  }

  start() {
    this.tone({ freq: NOTE.c * 2, end: NOTE.g * 2, dur: 0.18, type: 'triangle', gain: 0.2 });
  }
}
