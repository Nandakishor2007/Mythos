import React, { useEffect, useState } from 'react';
import bgmPlayer from '../audio/bgmPlayer';
import rainAudio from '../audio/rainAudio';

export default function TopBar({ onReturnHome, onOpenArchive, onOpenSaved }) {
  const [audioState, setAudioState] = useState(bgmPlayer.getState());
  const [rainState, setRainState] = useState(rainAudio.getState());

  useEffect(() => {
    const unsubBgm = bgmPlayer.subscribe(setAudioState);
    const unsubRain = rainAudio.subscribe(setRainState);
    return () => {
      unsubBgm();
      unsubRain();
    };
  }, []);

  const isSoundActive = !audioState.muted && audioState.isPlaying;

  return (
    <header className="top-bar">
      <button
        type="button"
        onClick={onReturnHome}
        className="top-bar-wordmark"
      >
        MYTHOS INDIA
      </button>

      <nav className="top-bar-nav" aria-label="Primary Navigation">
        <button
          type="button"
          onClick={onOpenArchive}
          className="minimal-link"
        >
          Archive
        </button>

        <button
          type="button"
          onClick={onOpenSaved}
          className="minimal-link"
        >
          Saved
        </button>

        <div
          className="sound-menu-wrap"
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              bgmPlayer.toggleMute();
            }}
            className="minimal-link sound-trigger"
            aria-label={audioState.muted ? 'Unmute background music' : 'Mute background music'}
          >
            <span
              className={`audio-bars ${isSoundActive ? 'is-active' : ''}`}
              aria-hidden="true"
            >
              <span />
              <span />
              <span />
            </span>
            <span>{audioState.muted ? 'Muted' : 'Sound'}</span>
          </button>

          <div className="sound-dropdown" role="menu" aria-label="Background Music Controls">
            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                bgmPlayer.toggleMute();
              }}
              className="sound-drop-item"
            >
              <span>{audioState.muted ? 'Play' : 'Mute'}</span>
              <span className="sound-drop-value">
                {audioState.muted ? 'Off' : 'On'}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                bgmPlayer.nextTrack();
              }}
              className="sound-drop-item"
            >
              <span>Next Track</span>
              <span className="sound-drop-value">→</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                bgmPlayer.togglePlayMode();
              }}
              className="sound-drop-item"
            >
              <span>Mode</span>
              <span className="sound-drop-value">
                {audioState.playMode === 'shuffle' ? 'Shuffle' : 'Order'}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                rainAudio.toggleRain();
              }}
              className="sound-drop-item"
            >
              <span>Rain</span>
              <span className="sound-drop-value">
                {rainState.rainEnabled ? 'On' : 'Off'}
              </span>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}
