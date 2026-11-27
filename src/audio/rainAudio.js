import bgmPlayer from './bgmPlayer';

const STORAGE_RAIN_KEY = 'mythos_india_rain_enabled_v1';

// Kept strictly soft (~15%-20% of BGM 0.35 volume) so 4 custom .m4a tracks stay dominant
const RAIN_TARGET_GAIN = 0.064;
const THUNDER_BUFFER_GAIN = 0.095;
const FADE_SEC = 1.05;

class MonsoonRainAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.rainSource = null;
    this.lfo = null;
    this.noiseBuffer = null;
    this.thunderTimer = null;
    this.destroyed = false;
    this.unsubBgm = null;
    this.listeners = new Set();

    let savedRain = true;
    try {
      const val = localStorage.getItem(STORAGE_RAIN_KEY);
      if (val !== null) savedRain = val === 'true';
    } catch {
      // ignore
    }
    this.rainEnabled = savedRain;

    if (typeof window !== 'undefined') {
      this.unsubBgm = bgmPlayer.subscribe(() => {
        this.syncPlayback();
      });
      if (bgmPlayer.getState().unlocked && !bgmPlayer.getState().muted) {
        this.syncPlayback();
      }
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  getState() {
    const bgm = bgmPlayer.getState();
    return {
      rainEnabled: this.rainEnabled,
      isActive: Boolean(this.rainEnabled && !bgm.muted && bgm.unlocked),
    };
  }

  persist() {
    try {
      localStorage.setItem(STORAGE_RAIN_KEY, String(this.rainEnabled));
    } catch {
      // ignore
    }
  }

  ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 4s seamless stereo filtered pink/brown rainfall noise buffer
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = this.ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      let brown = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;

        brown = (brown + 0.028 * white) / 1.028;
        data[i] = pink * 0.62 + brown * 1.45;
      }
      // Smooth 40ms cross-seam taper for clickless looping
      const fadeSamples = Math.floor(sampleRate * 0.04);
      for (let i = 0; i < fadeSamples; i += 1) {
        const g = i / fadeSamples;
        const tailIdx = length - fadeSamples + i;
        data[i] = data[i] * g + data[tailIdx] * (1 - g);
      }
    }
    this.noiseBuffer = buffer;
    this.startRainLoopNodes();
    return true;
  }

  startRainLoopNodes() {
    if (!this.ctx || this.rainSource) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    // Warm misty rainfall shaping: remove harsh highs & muddy sub-rumble
    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 780;
    bandpass.Q.value = 0.52;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2150;

    // Subtle wind-gust LFO breathing softly on rainfall filter cutoff
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 140;
    lfo.connect(lfoDepth);
    lfoDepth.connect(bandpass.frequency);

    src.connect(bandpass);
    bandpass.connect(lowpass);
    lowpass.connect(this.masterGain);

    src.start();
    lfo.start();
    this.rainSource = src;
    this.lfo = lfo;
  }

  syncPlayback() {
    if (this.destroyed) return;
    const bgm = bgmPlayer.getState();
    const shouldPlay = Boolean(this.rainEnabled && !bgm.muted && bgm.unlocked);

    if (shouldPlay) {
      if (!this.ensureContext()) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(RAIN_TARGET_GAIN, now + FADE_SEC);
    } else {
      if (this.thunderTimer) {
        clearTimeout(this.thunderTimer);
        this.thunderTimer = null;
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        // Immediate hard cut when master Sound is muted; soft 1s fade when only Rain toggle is switched off
        this.masterGain.gain.linearRampToValueAtTime(0, now + (bgm.muted ? 0.04 : FADE_SEC));
      }
    }

    this.notify();
  }

  toggleRain() {
    if (this.destroyed) return;
    this.rainEnabled = !this.rainEnabled;
    this.persist();
    // Only unlock context if master audio isn't muted; never play audio while muted
    if (this.rainEnabled && !bgmPlayer.muted) {
      bgmPlayer.unlocked = true;
    }
    this.syncPlayback();
  }

  /**
   * Schedules a distant, ultra-low rolling thunder rumble 1.5–3s after lightning.
   */
  scheduleDistantThunder() {
    if (this.destroyed) return;
    const bgm = bgmPlayer.getState();
    if (!this.rainEnabled || bgm.muted || !bgm.unlocked) return;

    if (this.thunderTimer) clearTimeout(this.thunderTimer);
    const delayMs = 1500 + Math.random() * 1500;

    this.thunderTimer = setTimeout(() => {
      if (this.destroyed) return;
      const latest = bgmPlayer.getState();
      if (!this.rainEnabled || latest.muted || !latest.unlocked) return;
      this.playDistantThunder();
    }, delayMs);
  }

  playDistantThunder() {
    if (this.destroyed || !this.rainEnabled || bgmPlayer.muted || !bgmPlayer.unlocked) return;
    if (!this.ensureContext() || !this.ctx || !this.noiseBuffer) return;
    if (this.ctx.state === 'suspended') return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.45 + Math.random() * 0.12;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(98, now);
    lowpass.frequency.exponentialRampToValueAtTime(46, now + 3.4);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(THUNDER_BUFFER_GAIN, now + 0.55);
    env.gain.exponentialRampToValueAtTime(THUNDER_BUFFER_GAIN * 0.55, now + 1.45);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.7);

    src.connect(lowpass);
    lowpass.connect(env);
    env.connect(this.ctx.destination);

    src.start(now);
    src.stop(now + 3.85);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.unsubBgm) {
      this.unsubBgm();
      this.unsubBgm = null;
    }
    if (this.thunderTimer) {
      clearTimeout(this.thunderTimer);
      this.thunderTimer = null;
    }
    try {
      if (this.rainSource) {
        this.rainSource.stop();
        this.rainSource.disconnect();
      }
      if (this.lfo) {
        this.lfo.stop();
        this.lfo.disconnect();
      }
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close().catch(() => {});
      }
    } catch {
      // ignore
    }
    this.rainSource = null;
    this.lfo = null;
    this.masterGain = null;
    this.ctx = null;
    this.listeners.clear();
  }
}

function getSingletonRainAudio() {
  if (typeof window !== 'undefined') {
    if (window.__MYTHOS_RAIN_AUDIO__ && !window.__MYTHOS_RAIN_AUDIO__.destroyed) {
      return window.__MYTHOS_RAIN_AUDIO__;
    }
    const instance = new MonsoonRainAudioEngine();
    window.__MYTHOS_RAIN_AUDIO__ = instance;
    return instance;
  }
  return new MonsoonRainAudioEngine();
}

export const rainAudio = getSingletonRainAudio();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (typeof window !== 'undefined' && window.__MYTHOS_RAIN_AUDIO__) {
      window.__MYTHOS_RAIN_AUDIO__.destroy();
      delete window.__MYTHOS_RAIN_AUDIO__;
    }
  });
}

export default rainAudio;
