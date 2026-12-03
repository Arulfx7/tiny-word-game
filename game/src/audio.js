// WORDFALL — audio.js
// One clear job: tiny WebAudio synth sounds, no audio files.
export class AudioFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }
  move() { this.tone(320, 0.05, 'square', 0.04); }
  land() { this.tone(180, 0.08, 'triangle', 0.10); }
  clear(n) {
    const base = 520 + Math.min(n, 5) * 60;
    [0, 1, 2].forEach((i) => this.tone(base + i * 160, 0.12, 'sine', 0.12, i * 0.07));
  }
  bomb() { this.tone(90, 0.3, 'sawtooth', 0.14); this.tone(60, 0.35, 'square', 0.10, 0.05); }
  level() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.14, 'sine', 0.12, i * 0.08)); }
  over() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.12, i * 0.16)); }
  start() { [262, 392, 523].forEach((f, i) => this.tone(f, 0.1, 'sine', 0.10, i * 0.06)); }
}
