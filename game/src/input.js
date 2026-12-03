// Pale Reach — keyboard and mouse state, read by main each frame and turned
// into the small action objects flight.js and surface.js consume.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();      // codes that went down since the last frame
    this.click = null;             // { x, y } in canvas coordinates, latest click
    this.canvas = canvas;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => { this.keys.clear(); });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.click = {
        x: (event.clientX - rect.left) * (canvas.width / rect.width),
        y: (event.clientY - rect.top) * (canvas.height / rect.height),
      };
      this.pressed.add('Mouse');
    });
  }

  down(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  /** True once per physical press; main calls this after handling the frame. */
  tapped(...codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  takeClick() {
    const click = this.click;
    this.click = null;
    return click;
  }

  endFrame() {
    this.pressed.clear();
  }

  /** The flight action object for the current keys. */
  flight() {
    return {
      turn: (this.down('KeyA', 'ArrowLeft') ? -1 : 0) + (this.down('KeyD', 'ArrowRight') ? 1 : 0),
      thrust: this.down('KeyW', 'ArrowUp'),
      brake: this.down('KeyS', 'ArrowDown'),
      scan: this.down('KeyE'),
      land: this.tapped('KeyL'),
    };
  }

  /** The rover action object for the current keys. */
  surface() {
    return {
      left: this.down('KeyA', 'ArrowLeft'),
      right: this.down('KeyD', 'ArrowRight'),
      collect: this.down('KeyE'),
      launch: this.tapped('KeyL'),
    };
  }
}
