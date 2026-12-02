// Sproutkeeper sounds: small procedural WebAudio blips, no audio files.
// The context is created on the first user gesture; in a headless
// screenshot run it simply stays silent and never throws.
export class Sounds {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, seconds, type = 'sine', gain = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      osc.connect(amp).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch {
      // Silence is fine; the game never depends on audio.
    }
  }

  noise(seconds, gain = 0.08) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * seconds);
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(gain, t0);
      src.connect(amp).connect(this.ctx.destination);
      src.start(t0);
    } catch {
      // Silence is fine.
    }
  }

  play(event) {
    this.unlock();
    switch (event) {
      case 'plant': this.tone(420, 0.12, 'triangle', 0.12); this.tone(640, 0.1, 'triangle', 0.08, 0.05); break;
      case 'water': this.noise(0.5, 0.1); this.tone(300, 0.2, 'sine', 0.05); break;
      case 'harvest': this.tone(660, 0.12, 'sine', 0.12); this.tone(880, 0.18, 'sine', 0.12, 0.08); break;
      case 'wilt': this.tone(220, 0.3, 'sawtooth', 0.06); break;
      case 'snail': this.tone(180, 0.15, 'square', 0.06); break;
      case 'shoo': this.tone(520, 0.08, 'triangle', 0.1); this.tone(780, 0.1, 'triangle', 0.1, 0.06); break;
      case 'season':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.1, i * 0.09));
        break;
      case 'over':
        [392, 330, 262].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.1, i * 0.16));
        break;
      case 'error': this.tone(140, 0.15, 'square', 0.06); break;
      default: break;
    }
  }
}
