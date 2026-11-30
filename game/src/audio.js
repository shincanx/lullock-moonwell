// Moonwell sound: everything is synthesized in the browser, no audio files.
// A soft two-note pad hums underneath the session and quiets as the night
// dims; a single low chime marks each ring settling in. Nothing is loud,
// nothing starts before the player first touches the game.

export class SoftAudio {
  constructor() {
    this.ctx = null;
    this.padGain = null;
    this.breathGain = null;
    this.started = false;
    this.dim = 0;
  }

  /** Create the context on the player's first gesture (browsers require it). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;

    // The pad: two slow sines a fifth apart, through a low-pass filter so
    // the sound stays round and sleepy, never bright.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.4;

    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0;
    this.padGain.connect(filter);
    filter.connect(ctx.destination);

    const notes = [110.0, 164.81, 220.0];
    for (const freq of notes) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = freq === 220.0 ? 0.25 : 0.5;
      osc.connect(g);
      g.connect(this.padGain);
      osc.start();
    }

    // A second gain that swells gently with each breath of the closing cue.
    this.breathGain = ctx.createGain();
    this.breathGain.gain.value = 0;
    const breathOsc = ctx.createOscillator();
    breathOsc.type = 'sine';
    breathOsc.frequency.value = 55.0;
    breathOsc.connect(this.breathGain);
    this.breathGain.connect(filter);
    breathOsc.start();

    this.started = true;
    this.applyDim();
  }

  /** The pad's loudness follows the dimming: bright room, soft hum; dark room, near silence. */
  applyDim() {
    if (!this.ctx || !this.padGain) return;
    const target = 0.085 * (1 - this.dim * 0.88);
    this.padGain.gain.setTargetAtTime(target, this.ctx.currentTime, 1.2);
  }

  setDim(dim) {
    this.dim = dim;
    this.applyDim();
  }

  /** One low chime when a ring settles: a soft sine that fades in two seconds. */
  chime() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 523.25;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12 * (1 - this.dim * 0.7), t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 2.4);
  }

  /** The breath swell: 0 at the bottom of a breath, 1 at the top of an inhale. */
  setBreathSwell(amount) {
    if (!this.ctx || !this.breathGain) return;
    const target = 0.05 * amount * (1 - this.dim * 0.5);
    this.breathGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }
}
