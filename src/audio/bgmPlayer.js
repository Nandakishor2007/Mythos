/**
 * MYTHOS INDIA — Custom Dual-Deck Seamless BGM Playlist Engine
 *
 * HOW TO ADD YOUR OWN AUDIO FILES:
 * 1. Place your MP3 / OGG / WAV / M4A files inside:
 *      /home/ghss-edamuri/Downloads/mythos-india/public/audio/
 * 2. Update the filenames in `BGM_TRACK_FILES` below.
 */

const BGM_TRACK_FILES = [
  'cVxaRTwfREjAQhblxcEq+8LnU6lEuAZc.m4a',
  'PUPDnRqlKDLW2aTdhmmM+Q7RiTKdJJEw.m4a',
  'rizJX70GtbCcsSoa0ChV+77M5GqNtP7M.m4a',
  'Y2OzLr3aQ6gUCONbhTzr+VGgmxzmGlqg.m4a',
];

export const BGM_PLAYLIST = BGM_TRACK_FILES.map(
  (filename) => `/audio/${encodeURIComponent(filename)}`
);

export const DEFAULT_PLAY_MODE = 'shuffle'; // supports 'shuffle' or 'sequential'
export const TARGET_VOLUME = 0.35;
export const CROSSFADE_DURATION = 3000; // 3 seconds automatic crossfade
const SKIP_CROSSFADE_DURATION = 1200; // 1.2 seconds manual next-track crossfade
const FADE_IN_DURATION = 1500;

const STORAGE_MUTED_KEY = 'mythos_india_bgm_muted_v1';
const STORAGE_MODE_KEY = 'mythos_india_bgm_mode_v1';

class DualDeckBGMPlayer {
  constructor() {
    this.deckA = null;
    this.deckB = null;
    this.activeKey = 'A';

    this.unlocked = false;
    this.isPlaying = false;
    this.isStarting = false;
    this.isCrossfading = false;
    this.allTracksMissing = false;
    this.destroyed = false;

    this.opSeq = 0; // monotonic token invalidating stale async play/fade callbacks
    this.currentIndex = -1;
    this.shuffleQueue = [];
    this.failedIndices = new Set();
    this.listeners = new Set();

    this.monitorTimer = null;
    this.fadeRaf = null;
    this.cleanupUnlock = null;

    // Bound deck event handlers so destroy() can cleanly detach them
    this.onEndedA = () => this.handleUnexpectedEnded('A');
    this.onEndedB = () => this.handleUnexpectedEnded('B');
    this.onErrorA = () => this.handleDeckError('A');
    this.onErrorB = () => this.handleDeckError('B');

    let savedMuted = false;
    let savedMode = DEFAULT_PLAY_MODE;
    try {
      const m = localStorage.getItem(STORAGE_MUTED_KEY);
      if (m !== null) savedMuted = m === 'true';
      const mode = localStorage.getItem(STORAGE_MODE_KEY);
      if (mode === 'shuffle' || mode === 'sequential') savedMode = mode;
    } catch {
      // ignore storage access issues
    }

    this.muted = savedMuted;
    this.playMode = savedMode;

    if (typeof window !== 'undefined') {
      this.initDecks();
      if (this.muted) {
        this.enforceHardMute();
      }
      this.attachAutoUnlock();
    }
  }

  initDecks() {
    if (this.destroyed || (this.deckA && this.deckB)) return;
    this.deckA = new Audio();
    this.deckB = new Audio();
    [this.deckA, this.deckB].forEach((deck) => {
      deck.preload = 'auto';
      deck.volume = 0;
      deck.muted = this.muted;
    });

    this.deckA.addEventListener('ended', this.onEndedA);
    this.deckB.addEventListener('ended', this.onEndedB);
    this.deckA.addEventListener('error', this.onErrorA);
    this.deckB.addEventListener('error', this.onErrorB);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    if (this.destroyed) return;
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  getState() {
    return {
      muted: this.muted,
      playMode: this.playMode,
      isPlaying: !this.muted && this.isPlaying,
      unlocked: this.unlocked,
      currentIndex: this.currentIndex,
      currentTrack: this.currentIndex >= 0 ? BGM_PLAYLIST[this.currentIndex] : null,
      allTracksMissing: this.allTracksMissing,
    };
  }

  persist() {
    try {
      localStorage.setItem(STORAGE_MUTED_KEY, String(this.muted));
      localStorage.setItem(STORAGE_MODE_KEY, this.playMode);
    } catch {
      // ignore
    }
  }

  getActiveDeck() {
    return this.activeKey === 'A' ? this.deckA : this.deckB;
  }

  getStandbyDeck() {
    return this.activeKey === 'A' ? this.deckB : this.deckA;
  }

  stopDeck(deck, clearSrc = false) {
    if (!deck) return;
    deck.muted = true;
    deck.volume = 0;
    try {
      deck.pause();
      if (!clearSrc && deck.readyState > 0) {
        deck.currentTime = 0;
      }
    } catch {
      // ignore
    }
    if (clearSrc) {
      deck.removeAttribute('src');
      try {
        deck.load();
      } catch {
        // ignore
      }
    }
  }

  enforceHardMute() {
    this.opSeq += 1;
    this.cancelFade();
    this.stopMonitor();
    this.isPlaying = false;
    this.isStarting = false;
    this.isCrossfading = false;

    if (this.deckA) {
      this.deckA.muted = true;
      this.deckA.volume = 0;
      try {
        this.deckA.pause();
      } catch {
        // ignore
      }
    }
    if (this.deckB) {
      this.deckB.muted = true;
      this.deckB.volume = 0;
      try {
        this.deckB.pause();
      } catch {
        // ignore
      }
    }
  }

  getValidIndices() {
    const list = [];
    for (let i = 0; i < BGM_PLAYLIST.length; i += 1) {
      if (!this.failedIndices.has(i)) list.push(i);
    }
    return list;
  }

  buildShuffleQueue(avoidFirstIndex = -1) {
    const pool = this.getValidIndices();
    if (pool.length === 0) return [];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    if (pool.length > 1 && pool[0] === avoidFirstIndex) {
      const swapIdx = 1 + Math.floor(Math.random() * (pool.length - 1));
      [pool[0], pool[swapIdx]] = [pool[swapIdx], pool[0]];
    }
    return pool;
  }

  pickNextIndex() {
    const valid = this.getValidIndices();
    if (valid.length === 0) return -1;
    if (valid.length === 1) return valid[0];

    if (this.playMode === 'sequential') {
      if (this.currentIndex < 0) return valid[0];
      for (let step = 1; step <= BGM_PLAYLIST.length; step += 1) {
        const candidate = (this.currentIndex + step) % BGM_PLAYLIST.length;
        if (!this.failedIndices.has(candidate)) return candidate;
      }
      return valid[0];
    }

    this.shuffleQueue = this.shuffleQueue.filter((i) => !this.failedIndices.has(i));
    if (this.shuffleQueue.length === 0) {
      this.shuffleQueue = this.buildShuffleQueue(this.currentIndex);
    }
    const next = this.shuffleQueue.shift();
    return next !== undefined ? next : valid[0];
  }

  attachAutoUnlock() {
    if (this.cleanupUnlock || this.destroyed) return;

    const unlockHandler = (e) => {
      if (this.destroyed || this.unlocked) return;

      // Ignore clicks/touches inside the SOUND menu so its button handler owns the transition
      if (e && e.target && typeof e.target.closest === 'function') {
        if (e.target.closest('.sound-menu-wrap')) {
          return;
        }
      }

      this.unlocked = true;
      this.detachAutoUnlock();
      if (!this.muted) {
        this.startPlayback();
      }
      this.notify();
    };

    window.addEventListener('click', unlockHandler, { capture: true, passive: true });
    window.addEventListener('keydown', unlockHandler, { capture: true, passive: true });
    window.addEventListener('wheel', unlockHandler, { capture: true, passive: true });
    window.addEventListener('touchstart', unlockHandler, { capture: true, passive: true });

    this.cleanupUnlock = () => {
      window.removeEventListener('click', unlockHandler, true);
      window.removeEventListener('keydown', unlockHandler, true);
      window.removeEventListener('wheel', unlockHandler, true);
      window.removeEventListener('touchstart', unlockHandler, true);
      this.cleanupUnlock = null;
    };
  }

  detachAutoUnlock() {
    if (this.cleanupUnlock) {
      this.cleanupUnlock();
    }
  }

  cancelFade() {
    if (this.fadeRaf) {
      cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
  }

  startMonitor() {
    if (this.monitorTimer) clearInterval(this.monitorTimer);
    this.monitorTimer = setInterval(() => {
      if (
        this.destroyed ||
        this.muted ||
        !this.isPlaying ||
        this.isStarting ||
        this.isCrossfading
      ) {
        return;
      }
      const valid = this.getValidIndices();
      if (valid.length <= 1) return;

      const active = this.getActiveDeck();
      if (!active || active.paused) return;
      const dur = active.duration;
      const cur = active.currentTime;
      if (Number.isFinite(dur) && dur > 0) {
        const remainingMs = (dur - cur) * 1000;
        if (remainingMs <= CROSSFADE_DURATION) {
          this.crossfadeToNext(CROSSFADE_DURATION);
        }
      }
    }, 150);
  }

  stopMonitor() {
    if (this.monitorTimer) {
      clearInterval(this.monitorTimer);
      this.monitorTimer = null;
    }
  }

  startPlayback() {
    if (this.destroyed || this.muted || this.allTracksMissing || BGM_PLAYLIST.length === 0) {
      return;
    }
    this.initDecks();

    const active = this.getActiveDeck();
    const standby = this.getStandbyDeck();

    // Strict single-track lock: never double-start if already starting or actively playing
    if (this.isStarting || (this.isPlaying && active && !active.paused)) {
      return;
    }

    const valid = this.getValidIndices();
    if (valid.length === 0) {
      this.handleAllTracksMissing();
      return;
    }

    this.cancelFade();
    this.isCrossfading = false;
    // Strictly pause and reset standby deck before starting active deck
    this.stopDeck(standby, false);

    if (this.currentIndex >= 0 && !this.failedIndices.has(this.currentIndex) && active.src) {
      const opId = ++this.opSeq;
      this.isStarting = true;
      active.loop = valid.length === 1;
      active.muted = false;
      active.volume = 0;

      active
        .play()
        .then(() => {
          if (this.destroyed || this.muted || opId !== this.opSeq) {
            this.stopDeck(active, false);
            return;
          }
          this.isStarting = false;
          this.isPlaying = true;
          this.stopDeck(this.getStandbyDeck(), false);
          this.startMonitor();
          this.fadeDeckTo(active, TARGET_VOLUME, FADE_IN_DURATION, opId);
          this.notify();
        })
        .catch(() => {
          if (opId === this.opSeq) {
            this.isStarting = false;
            this.isPlaying = false;
            this.notify();
          }
        });
      return;
    }

    const firstIndex = this.pickNextIndex();
    if (firstIndex < 0) {
      this.handleAllTracksMissing();
      return;
    }
    this.loadAndFadeIn(firstIndex);
  }

  loadAndFadeIn(trackIndex) {
    if (this.destroyed || this.muted) return;

    const deck = this.getActiveDeck();
    const standby = this.getStandbyDeck();
    const valid = this.getValidIndices();
    const opId = ++this.opSeq;

    this.cancelFade();
    this.isCrossfading = false;
    this.isStarting = true;
    this.stopDeck(standby, false);

    this.currentIndex = trackIndex;
    deck.src = BGM_PLAYLIST[trackIndex];
    deck.currentTime = 0;
    deck.muted = false;
    deck.volume = 0;
    deck.loop = valid.length === 1;

    deck
      .play()
      .then(() => {
        if (this.destroyed || this.muted || opId !== this.opSeq) {
          this.stopDeck(deck, false);
          return;
        }
        this.isStarting = false;
        this.isPlaying = true;
        this.stopDeck(this.getStandbyDeck(), false);
        this.startMonitor();
        this.fadeDeckTo(deck, TARGET_VOLUME, FADE_IN_DURATION, opId);
        this.notify();
      })
      .catch(() => {
        if (opId !== this.opSeq) return;
        this.isStarting = false;
        if (this.unlocked && !this.muted && !this.destroyed) {
          this.markFailedAndAdvance(trackIndex, true);
        }
      });
  }

  fadeDeckTo(deck, targetVol, durationMs, opId, onDone) {
    this.cancelFade();
    const startVol = deck.volume;
    const t0 = performance.now();

    const step = (now) => {
      if (this.destroyed || this.muted || opId !== this.opSeq) {
        this.fadeRaf = null;
        if (this.muted) {
          this.enforceHardMute();
        }
        return;
      }
      const t = Math.min(1, (now - t0) / Math.max(1, durationMs));
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
      deck.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * eased));
      if (t < 1) {
        this.fadeRaf = requestAnimationFrame(step);
      } else {
        this.fadeRaf = null;
        deck.volume = Math.max(0, Math.min(1, targetVol));
        if (onDone) onDone();
      }
    };

    this.fadeRaf = requestAnimationFrame(step);
  }

  crossfadeToNext(durationMs = CROSSFADE_DURATION) {
    if (this.destroyed || this.muted || this.allTracksMissing) return;
    const valid = this.getValidIndices();
    if (valid.length === 0) {
      this.handleAllTracksMissing();
      return;
    }

    const nextIndex = this.pickNextIndex();
    if (nextIndex < 0) {
      this.handleAllTracksMissing();
      return;
    }

    if (valid.length === 1 && this.currentIndex === nextIndex) {
      const active = this.getActiveDeck();
      active.loop = true;
      return;
    }

    const outgoing = this.getActiveDeck();
    const incoming = this.getStandbyDeck();
    const nextKey = this.activeKey === 'A' ? 'B' : 'A';
    const opId = ++this.opSeq;

    // Cancel any previous fade and reset standby deck cleanly before loading incoming track
    this.cancelFade();
    this.isStarting = false;
    this.isCrossfading = true;
    this.stopDeck(incoming, false);

    incoming.src = BGM_PLAYLIST[nextIndex];
    incoming.currentTime = 0;
    incoming.muted = false;
    incoming.volume = 0;
    incoming.loop = valid.length === 1;

    incoming
      .play()
      .then(() => {
        if (this.destroyed || this.muted || opId !== this.opSeq) {
          this.stopDeck(incoming, false);
          this.isCrossfading = false;
          return;
        }

        this.activeKey = nextKey;
        this.currentIndex = nextIndex;
        this.isPlaying = true;
        this.startMonitor();
        this.notify();

        const startOutVol = outgoing.volume;
        const t0 = performance.now();

        const step = (now) => {
          if (this.destroyed || this.muted || opId !== this.opSeq) {
            this.fadeRaf = null;
            this.isCrossfading = false;
            if (this.muted) {
              this.enforceHardMute();
            }
            return;
          }
          const t = Math.min(1, (now - t0) / Math.max(1, durationMs));
          const inGain = Math.sin(t * Math.PI * 0.5);
          const outGain = Math.cos(t * Math.PI * 0.5);

          incoming.volume = Math.max(0, Math.min(1, TARGET_VOLUME * inGain));
          outgoing.volume = Math.max(0, Math.min(1, startOutVol * outGain));

          if (t < 1) {
            this.fadeRaf = requestAnimationFrame(step);
          } else {
            this.fadeRaf = null;
            incoming.volume = TARGET_VOLUME;
            this.stopDeck(outgoing, false);
            this.isCrossfading = false;
          }
        };

        this.fadeRaf = requestAnimationFrame(step);
      })
      .catch(() => {
        if (opId !== this.opSeq) return;
        this.isCrossfading = false;
        this.markFailedAndAdvance(nextIndex, false);
      });
  }

  handleDeckError(deckKey) {
    if (this.destroyed) return;
    const deck = deckKey === 'A' ? this.deckA : this.deckB;
    if (!deck || !deck.src) return;
    const failedIdx = BGM_PLAYLIST.findIndex((path) => deck.src.endsWith(path));
    if (failedIdx >= 0) {
      this.markFailedAndAdvance(failedIdx, deckKey === this.activeKey);
    }
  }

  markFailedAndAdvance(failedIdx, wasActive) {
    if (this.destroyed || this.failedIndices.has(failedIdx)) return;
    this.failedIndices.add(failedIdx);
    this.isCrossfading = false;
    this.isStarting = false;

    const valid = this.getValidIndices();
    if (valid.length === 0) {
      this.handleAllTracksMissing();
      return;
    }

    if (wasActive && !this.muted && this.unlocked) {
      const next = this.pickNextIndex();
      if (next >= 0) {
        this.loadAndFadeIn(next);
      }
    } else if (valid.length === 1) {
      const active = this.getActiveDeck();
      if (active) active.loop = true;
    }
  }

  handleUnexpectedEnded(deckKey) {
    if (this.destroyed || deckKey !== this.activeKey || this.muted || this.isCrossfading) {
      return;
    }
    const valid = this.getValidIndices();
    if (valid.length <= 1) return;
    this.crossfadeToNext(SKIP_CROSSFADE_DURATION);
  }

  handleAllTracksMissing() {
    this.opSeq += 1;
    this.cancelFade();
    this.stopMonitor();
    this.isPlaying = false;
    this.isStarting = false;
    this.isCrossfading = false;
    this.allTracksMissing = true;
    this.stopDeck(this.deckA, false);
    this.stopDeck(this.deckB, false);
    this.notify();
  }

  // ---- Public UI Controls ----

  toggleMute() {
    if (this.destroyed) return;
    this.unlocked = true;
    this.detachAutoUnlock();

    if (this.muted) {
      this.muted = false;
      this.persist();
      if (!this.allTracksMissing) {
        this.startPlayback();
      }
      this.notify();
    } else {
      this.muted = true;
      this.persist();
      // Hard immediate mute: zero volume, mute flags, pause both decks, cancel all fades
      this.enforceHardMute();
      this.notify();
    }
  }

  nextTrack() {
    if (this.destroyed) return;
    this.unlocked = true;
    this.detachAutoUnlock();
    if (this.allTracksMissing) return;

    if (this.muted) {
      this.muted = false;
      this.persist();
    }

    const active = this.getActiveDeck();
    if (!this.isPlaying || this.currentIndex < 0 || !active || active.paused) {
      this.startPlayback();
      this.notify();
      return;
    }
    this.crossfadeToNext(SKIP_CROSSFADE_DURATION);
  }

  togglePlayMode() {
    if (this.destroyed) return;
    this.playMode = this.playMode === 'shuffle' ? 'sequential' : 'shuffle';
    if (this.playMode === 'shuffle') {
      this.shuffleQueue = this.buildShuffleQueue(this.currentIndex);
    }
    this.persist();
    this.notify();
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.opSeq += 1;
    this.detachAutoUnlock();
    this.cancelFade();
    this.stopMonitor();
    this.isPlaying = false;
    this.isStarting = false;
    this.isCrossfading = false;

    if (this.deckA) {
      this.deckA.removeEventListener('ended', this.onEndedA);
      this.deckA.removeEventListener('error', this.onErrorA);
      this.stopDeck(this.deckA, true);
      this.deckA = null;
    }
    if (this.deckB) {
      this.deckB.removeEventListener('ended', this.onEndedB);
      this.deckB.removeEventListener('error', this.onErrorB);
      this.stopDeck(this.deckB, true);
      this.deckB = null;
    }
    this.listeners.clear();
  }
}

function getSingletonBgmPlayer() {
  if (typeof window !== 'undefined') {
    if (window.__MYTHOS_BGM__ && !window.__MYTHOS_BGM__.destroyed) {
      return window.__MYTHOS_BGM__;
    }
    const instance = new DualDeckBGMPlayer();
    window.__MYTHOS_BGM__ = instance;
    return instance;
  }
  return new DualDeckBGMPlayer();
}

export const bgmPlayer = getSingletonBgmPlayer();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (typeof window !== 'undefined' && window.__MYTHOS_BGM__) {
      window.__MYTHOS_BGM__.destroy();
      delete window.__MYTHOS_BGM__;
    }
  });
}

export default bgmPlayer;
