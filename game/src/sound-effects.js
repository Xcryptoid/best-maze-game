// Synthesized sound only: every effect is a WebAudio oscillator, no audio
// files. A soft glasshouse pad hums under the run until muted.

export class SoundEffects {
  constructor() {
    this.context = null;
    this.muted = false;
    this.padNodes = null;
  }

  ensureContext() {
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.context = new AudioCtor();
    }
    if (this.context && this.context.state === "suspended") this.context.resume();
    return this.context;
  }

  toggleMuted() {
    this.muted = !this.muted;
    if (this.muted) this.stopAmbientPad();
    else this.startAmbientPad();
    return this.muted;
  }

  tone(frequency, seconds, type, volume, slideTo) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  playFootstep() { this.tone(210 + Math.random() * 40, 0.07, "triangle", 0.045); }
  playWallBump() { this.tone(120, 0.12, "square", 0.05, 80); }
  playPearlChime() { this.tone(1180, 0.22, "sine", 0.14, 1760); }
  playKeyJingle() { [880, 1174, 1568].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, "triangle", 0.13), i * 90)); }
  playGateCreak() { this.tone(160, 0.5, "sawtooth", 0.06, 320); }
  playLockedRattle() { this.tone(300, 0.1, "square", 0.07, 190); setTimeout(() => this.tone(280, 0.1, "square", 0.07, 170), 120); }
  playLevelFanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.34, "triangle", 0.15), i * 130)); }
  playWinArpeggio() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => setTimeout(() => this.tone(f, 0.5, "sine", 0.16), i * 150)); }

  startAmbientPad() {
    if (this.muted || this.padNodes) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const gain = ctx.createGain();
    gain.gain.value = 0.028;
    const oscillators = [261.6, 392.0, 523.25].map((frequency) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = frequency;
      osc.connect(gain);
      osc.start();
      return osc;
    });
    gain.connect(ctx.destination);
    this.padNodes = { gain, oscillators };
  }

  stopAmbientPad() {
    if (!this.padNodes) return;
    for (const osc of this.padNodes.oscillators) osc.stop();
    this.padNodes.gain.disconnect();
    this.padNodes = null;
  }
}
