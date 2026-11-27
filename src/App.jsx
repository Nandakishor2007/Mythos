import React, { useEffect, useMemo, useRef, useState } from 'react';
import MonsoonRainCanvas from './components/MonsoonRainCanvas';
import AtmosphericSmokeCanvas from './components/AtmosphericSmokeCanvas';
import FrontBatsCanvas from './components/FrontBatsCanvas';
import NilavilakkuCursorGlow from './components/NilavilakkuCursorGlow';
import { CobwebPerimeterOverlay } from './components/OrganicCobweb';
import TopBar from './components/TopBar';
import SpatialJourney from './components/SpatialJourney';
import EditorialStoryView from './components/EditorialStoryView';
import ArchiveOverlay from './components/ArchiveOverlay';
import { SPATIAL_SCENES } from './data/myths';
import { getSceneCobwebConfig } from './utils/gothicAtmosphere';
import './audio/bgmPlayer';
import rainAudio from './audio/rainAudio';

const BOOKMARKS_KEY = 'mythos_india_bookmarks_v2';
const MIST_MODE_KEY = 'mythos_india_mist_mode_v1';

export default function App() {
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [openStoryId, setOpenStoryId] = useState(null);
  const [archiveTab, setArchiveTab] = useState(null);

  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [mistMode, setMistMode] = useState(() => {
    try {
      return localStorage.getItem(MIST_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const scrollVelocityRef = useRef(0);
  const cursorPlaneRef = useRef({ x: 0, y: 0 });
  const isOverlayOpen = Boolean(openStoryId || archiveTab);
  const activeScene = SPATIAL_SCENES[activeSceneIndex] || SPATIAL_SCENES[0];
  const stageCobweb = useMemo(
    () => getSceneCobwebConfig(activeScene.id, activeSceneIndex),
    [activeScene.id, activeSceneIndex]
  );

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(MIST_MODE_KEY, String(mistMode));
    } catch {
      // ignore
    }
  }, [mistMode]);

  // Lock background scroll cleanly when Story Reader or Archive is open
  useEffect(() => {
    if (isOverlayOpen) {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    }
    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [isOverlayOpen]);

  const handleBeginJourney = () => {
    setActiveSceneIndex(1);
  };

  const handleOpenStory = (id) => {
    setOpenStoryId(id);
  };

  const handleCloseStory = () => {
    setOpenStoryId(null);
  };

  const toggleBookmark = (id) => {
    setBookmarks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <>
      <MonsoonRainCanvas
        storyOpen={Boolean(openStoryId)}
        archiveOpen={Boolean(archiveTab)}
        storyMistTheme={mistMode}
        scrollVelocityRef={scrollVelocityRef}
        cursorPlaneRef={cursorPlaneRef}
      />
      <AtmosphericSmokeCanvas
        sceneId={openStoryId || activeScene.id}
        sceneIndex={openStoryId ? Math.max(1, activeSceneIndex) : activeSceneIndex}
        isStoryOpen={Boolean(openStoryId)}
        isArchiveOpen={Boolean(archiveTab)}
        storyMistTheme={mistMode}
        scrollVelocityRef={scrollVelocityRef}
        cursorPlaneRef={cursorPlaneRef}
      />
      <FrontBatsCanvas
        active={activeSceneIndex === 0 && !isOverlayOpen}
        cursorPlaneRef={cursorPlaneRef}
      />
      <NilavilakkuCursorGlow
        isStoryOpen={Boolean(openStoryId)}
        storyMistTheme={mistMode}
      />
      {!isOverlayOpen && (
        <CobwebPerimeterOverlay
          seed={stageCobweb.seed}
          layout={stageCobweb.perimeterLayout}
          mode="stage"
        />
      )}
      <div className="viewport-vignette" aria-hidden="true" />
      <div className="film-grain" aria-hidden="true" />

      {!openStoryId && (
        <TopBar
          onReturnHome={() => setActiveSceneIndex(0)}
          onOpenArchive={() => setArchiveTab('all')}
          onOpenSaved={() => setArchiveTab('saved')}
        />
      )}

      <SpatialJourney
        activeIndex={activeSceneIndex}
        onChangeActiveIndex={setActiveSceneIndex}
        isOverlayOpen={isOverlayOpen}
        onBeginJourney={handleBeginJourney}
        onOpenStory={handleOpenStory}
        onLightningFlash={() => rainAudio.scheduleDistantThunder()}
        scrollVelocityRef={scrollVelocityRef}
        cursorPlaneRef={cursorPlaneRef}
      />

      {openStoryId && (
        <EditorialStoryView
          chronicleId={openStoryId}
          mistMode={mistMode}
          onToggleMistMode={() => setMistMode((v) => !v)}
          isBookmarked={bookmarks.includes(openStoryId)}
          onToggleBookmark={toggleBookmark}
          onSelectChronicle={handleOpenStory}
          onClose={handleCloseStory}
        />
      )}

      {archiveTab && (
        <ArchiveOverlay
          initialTab={archiveTab}
          bookmarks={bookmarks}
          onToggleBookmark={toggleBookmark}
          onOpenStory={handleOpenStory}
          onClose={() => setArchiveTab(null)}
        />
      )}
    </>
  );
}
