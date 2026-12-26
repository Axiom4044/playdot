/**
 * 音效引擎：全部使用 Web Audio API 实时合成，不加载任何音频文件。
 * 默认开启；用户可在导航栏随时开关，偏好写入 localStorage。
 */
import { storage } from './storage.js';

const MASTER_GAIN = 0.26;

class SoundEngine {
  constructor() {
    this.enabled = storage.getSoundEnabled();
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.recipes = this.#buildRecipes();
  }

  unlock() {
    if (!this.enabled) return;
    this.#ensure();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    storage.setSoundEnabled(this.enabled);
    if (this.enabled) {
      this.#ensure();
    } else if (this.ctx) {
      // 关闭时挂起音频上下文，避免后台占用
      this.ctx.suspend?.().catch(() => {});
    }
  }

  play(name) {
    if (!this.enabled) return;
    const ctx = this.#ensure();
    if (!ctx) return;
    const recipe = this.recipes[name];
    if (!recipe) return;
    try {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      recipe(ctx, ctx.currentTime + 0.004);
    } catch {
      // 音频播放失败不应影响游戏
    }
  }

  #ensure() {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtor();
        this.master = this.ctx.createGain();
        this.master.gain.value = MASTER_GAIN;
        this.master.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  #tone({ freq, to, dur = 0.1, type = 'sine', gain = 0.3, delay = 0, attack = 0.006 }) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (to && to !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    }
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + Math.min(attack, dur * 0.4));
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  #noise({ dur = 0.12, gain = 0.25, delay = 0, filter = 1600, type = 'lowpass', q = 0.8 }) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 0.6);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
    }
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const biquad = ctx.createBiquadFilter();
    biquad.type = type;
    biquad.frequency.value = filter;
    biquad.Q.value = q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(biquad);
    biquad.connect(amp);
    amp.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  #seq(notes, { type = 'triangle', gain = 0.24, step = 0.08, dur = 0.14, baseDelay = 0 } = {}) {
    notes.forEach((freq, index) => {
      this.#tone({ freq, dur, type, gain, delay: baseDelay + index * step });
    });
  }

  #buildRecipes() {
    return {
      click: () => this.#tone({ freq: 560, to: 720, dur: 0.055, type: 'triangle', gain: 0.18 }),
      start: () => this.#seq([392, 523.25, 659.25], { step: 0.07, dur: 0.13, gain: 0.22 }),
      pause: () => this.#tone({ freq: 340, to: 230, dur: 0.12, type: 'sine', gain: 0.26 }),
      resume: () => this.#tone({ freq: 440, to: 620, dur: 0.1, type: 'sine', gain: 0.24 }),
      move: () => this.#tone({ freq: 280, to: 340, dur: 0.045, type: 'triangle', gain: 0.15 }),
      rotate: () => this.#tone({ freq: 460, to: 640, dur: 0.06, type: 'triangle', gain: 0.18 }),
      drop: () => {
        this.#tone({ freq: 170, to: 78, dur: 0.1, type: 'sine', gain: 0.36 });
        this.#noise({ dur: 0.06, gain: 0.12, filter: 500 });
      },
      lock: () => this.#tone({ freq: 190, to: 120, dur: 0.075, type: 'triangle', gain: 0.26 }),
      merge: () => {
        this.#tone({ freq: 420, to: 660, dur: 0.1, type: 'sine', gain: 0.28 });
        this.#tone({ freq: 840, to: 990, dur: 0.08, type: 'triangle', gain: 0.1, delay: 0.03 });
      },
      flip: () => this.#tone({ freq: 360, to: 480, dur: 0.06, type: 'triangle', gain: 0.2 }),
      match: () => this.#seq([523.25, 659.25, 783.99], { step: 0.07, dur: 0.16, gain: 0.24 }),
      mismatch: () => this.#tone({ freq: 310, to: 205, dur: 0.14, type: 'sawtooth', gain: 0.11 }),
      flag: () => this.#tone({ freq: 740, to: 920, dur: 0.05, type: 'square', gain: 0.09 }),
      explode: () => {
        this.#noise({ dur: 0.38, gain: 0.42, filter: 850 });
        this.#tone({ freq: 130, to: 38, dur: 0.42, type: 'sine', gain: 0.44 });
      },
      eat: () => {
        this.#tone({ freq: 660, to: 880, dur: 0.08, type: 'triangle', gain: 0.26 });
        this.#tone({ freq: 990, dur: 0.07, type: 'sine', gain: 0.14, delay: 0.07 });
      },
      gold: () => this.#seq([783.99, 987.77, 1174.66], { step: 0.055, dur: 0.12, gain: 0.22 }),
      hit: () => {
        this.#tone({ freq: 190, to: 92, dur: 0.085, type: 'triangle', gain: 0.42 });
        this.#noise({ dur: 0.045, gain: 0.16, filter: 900 });
      },
      bomb: () => {
        this.#tone({ freq: 150, to: 52, dur: 0.28, type: 'sawtooth', gain: 0.26 });
        this.#noise({ dur: 0.22, gain: 0.28, filter: 600 });
      },
      brick: () => this.#tone({ freq: 560, to: 380, dur: 0.06, type: 'triangle', gain: 0.24 }),
      bounce: () => this.#tone({ freq: 300, to: 250, dur: 0.045, type: 'triangle', gain: 0.22 }),
      launch: () => this.#tone({ freq: 340, to: 600, dur: 0.09, type: 'sine', gain: 0.24 }),
      hurt: () => this.#tone({ freq: 340, to: 150, dur: 0.24, type: 'sine', gain: 0.32 }),
      line: () => this.#seq([523.25, 659.25, 783.99, 1046.5], { step: 0.045, dur: 0.14, gain: 0.2 }),
      tetris: () => {
        this.#seq([523.25, 659.25, 783.99, 1046.5, 1318.5], { step: 0.055, dur: 0.2, gain: 0.22 });
        this.#tone({ freq: 523.25, dur: 0.36, type: 'sine', gain: 0.12, delay: 0.24 });
        this.#tone({ freq: 659.25, dur: 0.36, type: 'sine', gain: 0.12, delay: 0.24 });
      },
      levelup: () => this.#seq([440, 554.37, 659.25, 880], { step: 0.065, dur: 0.16, gain: 0.22 }),
      place: () => {
        this.#tone({ freq: 230, to: 165, dur: 0.065, type: 'triangle', gain: 0.32 });
        this.#noise({ dur: 0.035, gain: 0.1, filter: 1100 });
      },
      win: () => {
        this.#seq([523.25, 659.25, 783.99, 1046.5], { step: 0.1, dur: 0.24, gain: 0.24, baseDelay: 0.02 });
        this.#tone({ freq: 1318.5, dur: 0.4, type: 'triangle', gain: 0.16, delay: 0.36 });
        this.#tone({ freq: 659.25, dur: 0.42, type: 'sine', gain: 0.12, delay: 0.36 });
      },
      lose: () => this.#seq([392, 329.63, 261.63, 196], { step: 0.13, dur: 0.24, gain: 0.22, baseDelay: 0.02 }),
      tick: () => this.#tone({ freq: 880, dur: 0.025, type: 'square', gain: 0.05 }),
    };
  }
}

export const sound = new SoundEngine();
