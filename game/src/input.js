// Mouse and keyboard are read here and nowhere else. Aim is kept in logical
// game coordinates, button edges are queued once per press so a held key never
// repeats an action, and arrow keys take over the beam when the mouse sits idle.

export class Input {
  constructor(canvas, onFirstGesture) {
    this.canvas = canvas;
    this.aim = { x: 640, y: 40 };
    this.pointerSeen = false;
    this.lastPointerAt = -Infinity;
    this.burningPointer = false;
    this.burningKey = false;
    this.arrowTurn = 0;
    this.actions = [];
    this.onFirstGesture = onFirstGesture;
    this.bind();
  }

  bind() {
    const canvas = this.canvas;
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    canvas.addEventListener('pointermove', (event) => {
      const point = this.toLogical(event);
      this.aim = point;
      this.pointerSeen = true;
      this.lastPointerAt = performance.now();
    });

    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.gesture();
      this.aim = this.toLogical(event);
      this.pointerSeen = true;
      this.lastPointerAt = performance.now();
      if (event.button === 0) this.burningPointer = true;
      if (event.button === 2) this.actions.push('pulse');
      if (event.pointerType === 'touch') this.burningPointer = true;
    });

    window.addEventListener('pointerup', (event) => {
      if (event.button === 0) this.burningPointer = false;
    });

    canvas.addEventListener('pointerleave', () => {
      this.burningPointer = false;
    });

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.gesture();
      const code = event.code;
      if (code === 'Space') {
        event.preventDefault();
        this.burningKey = true;
      } else if (code === 'KeyE') {
        this.actions.push('pulse');
      } else if (code === 'KeyP' || code === 'Escape') {
        this.actions.push('pause');
      } else if (code === 'KeyR') {
        this.actions.push('restart');
      } else if (code === 'Enter') {
        this.actions.push('confirm');
      } else if (code === 'ArrowLeft') {
        event.preventDefault();
        this.arrowTurn = -1;
      } else if (code === 'ArrowRight') {
        event.preventDefault();
        this.arrowTurn = 1;
      }
    });

    window.addEventListener('keyup', (event) => {
      if (event.code === 'Space') this.burningKey = false;
      if (event.code === 'ArrowLeft' && this.arrowTurn < 0) this.arrowTurn = 0;
      if (event.code === 'ArrowRight' && this.arrowTurn > 0) this.arrowTurn = 0;
    });

    window.addEventListener('blur', () => {
      this.burningPointer = false;
      this.burningKey = false;
      this.arrowTurn = 0;
    });
  }

  gesture() {
    if (this.onFirstGesture) {
      this.onFirstGesture();
      this.onFirstGesture = null;
    }
  }

  toLogical(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = rect.width > 0 ? ((event.clientX - rect.left) / rect.width) * this.canvas.dataset.w : 0;
    const y = rect.height > 0 ? ((event.clientY - rect.top) / rect.height) * this.canvas.dataset.h : 0;
    return { x, y };
  }

  get burning() {
    return this.burningPointer || this.burningKey;
  }

  /** Arrow keys steer only after the mouse has been still for a moment. */
  get steering() {
    return this.arrowTurn !== 0 && performance.now() - this.lastPointerAt > 2200;
  }

  drainActions() {
    const taken = this.actions;
    this.actions = [];
    return taken;
  }
}
