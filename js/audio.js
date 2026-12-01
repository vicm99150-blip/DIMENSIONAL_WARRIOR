/* js/audio.js - Sintetizador retro 8-bit con Web Audio API (sin archivos externos) */
(function (DW) {
  "use strict";

  const AudioFX = {
    ctx: null,
    muted: false,

    /** Inicializa el contexto de audio tras la primera interacción del usuario. */
    ensureCtx() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          try {
            this.ctx = new AC();
          } catch (_) {
            return null;
          }
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    /** Emite un tono simple de onda cuadrada, triangular o sierra. */
    tone(freq, endFreq, duration, type = "square", gainVal = 0.08) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    },

    shoot() { this.tone(680, 220, 0.08, "square", 0.06); },
    jump() { this.tone(240, 560, 0.12, "square", 0.06); },
    hit() { this.tone(320, 140, 0.07, "triangle", 0.08); },
    hurt() { this.tone(170, 65, 0.18, "sawtooth", 0.1); },
    explode() { this.tone(140, 35, 0.26, "sawtooth", 0.11); },
    bomb() { this.tone(220, 480, 0.09, "triangle", 0.07); },
    powerup() {
      this.tone(440, 660, 0.09, "square", 0.07);
      setTimeout(() => this.tone(660, 990, 0.14, "square", 0.07), 80);
    },
    star() {
      [523, 659, 784, 1046].forEach((f, idx) => {
        setTimeout(() => this.tone(f, f * 1.03, 0.11, "square", 0.07), idx * 75);
      });
    },
    bigbang() {
      [261, 329, 392, 523, 659, 784, 1046].forEach((f, idx) => {
        setTimeout(() => this.tone(f, f * 1.1, 0.22, "triangle", 0.08), idx * 90);
      });
    }
  };

  DW.AudioFX = AudioFX;
})(window.DW = window.DW || {});
