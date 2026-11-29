// Ember Clash — every sound is synthesized with WebAudio: no audio files, no
// network, nothing to load. A tiny helper builds short blips and noise bursts;
// the match calls the named effects (punch, block, jump, fireball, ko, round).
// Audio starts only after the first user gesture, as browsers require, and every
// call is guarded so a headless screenshot run never throws.
export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch {
      return false;
    }
  }

  unlock() {
    if (this.ensure() && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, dur, type = 'sine', gain = 0.15, slideTo = null) {
    if (!this.enabled || !this.ensure()) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  noise(dur, gain = 0.2, lowpass = 1200) {
    if (!this.enabled || !this.ensure()) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter).connect(g).connect(this.ctx.destination);
      src.start(t);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  punch(heavy) {
    this.noise(heavy ? 0.16 : 0.09, heavy ? 0.35 : 0.2, heavy ? 900 : 1600);
    this.tone(heavy ? 90 : 140, heavy ? 0.16 : 0.08, 'square', 0.12, 55);
  }

  block() {
    this.tone(520, 0.06, 'square', 0.08, 340);
  }

  jump() {
    this.tone(280, 0.14, 'sine', 0.07, 620);
  }

  fireball() {
    this.noise(0.25, 0.16, 2400);
    this.tone(700, 0.25, 'sawtooth', 0.07, 180);
  }

  dash() {
    this.noise(0.18, 0.14, 3200);
  }

  slam() {
    this.noise(0.3, 0.32, 500);
    this.tone(60, 0.3, 'sine', 0.2, 35);
  }

  ko() {
    this.noise(0.5, 0.4, 700);
    this.tone(220, 0.5, 'sawtooth', 0.14, 40);
  }

  roundStart() {
    this.tone(440, 0.12, 'square', 0.1);
    setTimeout(() => this.tone(660, 0.18, 'square', 0.1), 120);
  }

  select() {
    this.tone(660, 0.07, 'square', 0.09, 880);
  }
}
