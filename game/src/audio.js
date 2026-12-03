// Pale Reach — sound made from oscillators and filtered noise, no audio files.
// Everything is synthesised with WebAudio on first use; a browser only lets the
// context start after a gesture, so main calls sfx.unlock() on the first input.

class Sfx {
  constructor() {
    this.ctx = null;
    this.thrustGain = null;
    this.thrustOn = false;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.buildThrust();
  }

  /** A looping rumble of filtered noise whose gain follows the throttle. */
  buildThrust() {
    const ctx = this.ctx;
    const length = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) { const white = Math.random() * 2 - 1; last = (last + 0.04 * white) / 1.04; data[i] = last * 3.2; }
    const source = ctx.createBufferSource();
    source.buffer = buffer; source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320;
    this.thrustGain = ctx.createGain();
    this.thrustGain.gain.value = 0;
    source.connect(filter); filter.connect(this.thrustGain); this.thrustGain.connect(this.master);
    source.start();
  }

  thrust(on) {
    if (!this.ctx || !this.thrustGain || on === this.thrustOn) return;
    this.thrustOn = on;
    const t = this.ctx.currentTime;
    this.thrustGain.gain.cancelScheduledValues(t);
    this.thrustGain.gain.linearRampToValueAtTime(on ? 0.16 : 0, t + (on ? 0.08 : 0.18));
  }

  tone(freqFrom, freqTo, seconds, type = 'sine', gain = 0.14, when = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t + seconds);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + seconds + 0.05);
  }

  scanPing() { this.tone(880, 1320, 0.16, 'sine', 0.05); }
  discovery() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, 0.34, 'triangle', 0.11, i * 0.07)); }
  collect() { this.tone(660, 990, 0.14, 'square', 0.05); this.tone(990, 1320, 0.2, 'sine', 0.09, 0.06); }
  bank() { [392, 523, 659].forEach((f, i) => this.tone(f, f, 0.25, 'triangle', 0.1, i * 0.06)); }
  bump() { this.tone(120, 45, 0.28, 'sawtooth', 0.16); }
  land() { this.tone(220, 55, 0.4, 'sine', 0.18); }
  scoop() { this.tone(340, 680, 0.5, 'sine', 0.06); }
  alarm() { this.tone(1174, 1174, 0.12, 'square', 0.05); this.tone(1174, 1174, 0.12, 'square', 0.05, 0.18); }
  click() { this.tone(1200, 900, 0.05, 'sine', 0.04); }
}

export const sfx = new Sfx();
