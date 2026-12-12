/**
 * Knightfall Chess - Procedural Web Audio Sound Engine
 */
(function (root) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    isMuted() {
      return this.muted;
    }

    ensureContext() {
      if (this.muted) return null;
      const AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playWoodTap(delay = 0, pitch = 210, gainLevel = 0.24, duration = 0.065) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.42, t + duration);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(gainLevel, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + duration + 0.01);
    }

    playTone(freq, delay = 0, duration = 0.16, gainLevel = 0.11, type = 'sine') {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(gainLevel, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + duration + 0.01);
    }

    playMove() {
      this.playWoodTap(0, 220, 0.22, 0.06);
    }

    playCapture() {
      this.playWoodTap(0, 165, 0.34, 0.085);
      this.playWoodTap(0.012, 340, 0.14, 0.045);
    }

    playCastle() {
      this.playWoodTap(0, 210, 0.22, 0.055);
      this.playWoodTap(0.085, 245, 0.2, 0.055);
    }

    playCheck() {
      this.playWoodTap(0, 200, 0.24, 0.07);
      this.playTone(660, 0.02, 0.18, 0.1, 'triangle');
      this.playTone(880, 0.05, 0.2, 0.08, 'sine');
    }

    playPromote() {
      this.playTone(523.25, 0, 0.14, 0.1, 'triangle');
      this.playTone(783.99, 0.07, 0.22, 0.11, 'triangle');
    }

    playGameOver(isDraw = false) {
      if (isDraw) {
        this.playTone(440, 0, 0.22, 0.09, 'sine');
        this.playTone(440, 0.14, 0.28, 0.08, 'sine');
      } else {
        this.playTone(392, 0, 0.18, 0.09, 'triangle');
        this.playTone(493.88, 0.09, 0.18, 0.09, 'triangle');
        this.playTone(587.33, 0.18, 0.36, 0.1, 'triangle');
      }
    }

    playInvalid() {
      this.playTone(130, 0, 0.08, 0.07, 'sine');
    }
  }

  root.Knightfall = root.Knightfall || {};
  root.Knightfall.SoundEngine = SoundEngine;
})(typeof globalThis !== 'undefined' ? globalThis : window);