import React, { useEffect, useRef, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { getMythById } from '../data/myths';
import MoodImage from './MoodImage';
import { CobwebPerimeterOverlay, ButtonCobweb } from './OrganicCobweb';
import { getSceneCobwebConfig } from '../utils/gothicAtmosphere';

const TOC_SECTIONS = [
  { id: 'ed-story', label: 'Story' },
  { id: 'ed-origins', label: 'Origins & Variations' },
  { id: 'ed-lore', label: 'Supernatural Lore' },
  { id: 'ed-history', label: 'History vs. Folklore' },
];

function isPortraitSrc(src) {
  return Boolean(src && (src.includes('neeli-portrait') || src.includes('kathanar-portrait')));
}

function getSecondaryEditorialImage(item) {
  if (item.state === 'Kerala' || item.category === 'kerala') {
    if (item.id === 'kalliyankattu-neeli') {
      return {
        src: '/assets/kerala-monsoon-forest.jpg',
        caption: 'Monsoon canopy and mist-covered Western Ghats trails of southern Kerala.',
      };
    }
    if (item.id === 'kadamattathu-kathanar') {
      return {
        src: '/assets/nalukettu-rain.jpg',
        caption: 'Traditional Kerala timber architecture sheltered beneath monsoon rain.',
      };
    }
    return {
      src: '/assets/nilavilakku-lamp.jpg',
      caption: 'Traditional brass nilavilakku lamp lit at twilight in Kerala sanctuaries.',
    };
  }
  return {
    src: '/assets/hero-temple-forest.jpg',
    caption: 'Ancient stone steps emerging through twilight mist.',
  };
}

export default function EditorialStoryView({
  chronicleId,
  mistMode,
  onToggleMistMode,
  isBookmarked,
  onToggleBookmark,
  onSelectChronicle,
  onClose,
}) {
  const item = getMythById(chronicleId);
  const scrollerRef = useRef(null);
  const [readProgress, setReadProgress] = useState(0);
  const [showStickyTitle, setShowStickyTitle] = useState(false);
  const [activeToc, setActiveToc] = useState('ed-story');

  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = 0;
    }
    setReadProgress(0);
    setShowStickyTitle(false);
    setActiveToc('ed-story');
  }, [chronicleId]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    setReadProgress(Math.min(100, Math.max(0, (el.scrollTop / max) * 100)));
    setShowStickyTitle(el.scrollTop > 260);

    let current = 'ed-story';
    for (let i = 0; i < TOC_SECTIONS.length; i += 1) {
      const node = document.getElementById(TOC_SECTIONS[i].id);
      if (node) {
        const rect = node.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.38) {
          current = TOC_SECTIONS[i].id;
        }
      }
    }
    setActiveToc(current);
  };

  const scrollToSection = (id) => {
    const container = scrollerRef.current;
    const node = document.getElementById(id);
    if (container && node) {
      const containerTop = container.getBoundingClientRect().top;
      const nodeTop = node.getBoundingClientRect().top;
      const offsetTop = container.scrollTop + (nodeTop - containerTop) - 82;
      container.scrollTo({ top: Math.max(0, offsetTop), behavior: 'smooth' });
    }
  };

  const related = (item.relatedLegendIds || []).slice(0, 3).map(getMythById);
  const openerSrc = item.portraitImage || item.heroImage;
  const openerIsPortrait = isPortraitSrc(openerSrc);
  const hasDistinctScene = item.heroImage && item.heroImage !== openerSrc;
  const secondaryScene = hasDistinctScene
    ? { src: item.heroImage, caption: `${item.subtitle} — ${item.region}` }
    : getSecondaryEditorialImage(item);
  const webCfg = getSceneCobwebConfig(item.id, 1);

  return (
    <div
      ref={scrollerRef}
      onScroll={handleScroll}
      data-lenis-prevent
      className="editorial-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} — Editorial Chronicle`}
    >
      <CobwebPerimeterOverlay
        seed={webCfg.seed + 503}
        layout={webCfg.perimeterLayout}
        mode="story"
        lightTheme={mistMode}
      />

      {/* 2px Top Reading Progress Line */}
      <div className="ed-progress-track">
        <div className="ed-progress-fill" style={{ width: `${readProgress}%` }} />
      </div>

      <article className={`editorial-page ${mistMode ? 'mist-theme' : ''}`}>
        {/* Quiet Sticky Reading Header */}
        <header className="ed-sticky-bar">
          <button
            type="button"
            onClick={onClose}
            className="minimal-link has-cobweb-trigger"
            style={{ color: 'inherit', letterSpacing: '0.12em' }}
          >
            <span>← Return</span>
            <ButtonCobweb seed={webCfg.seed + 71} variant="left" />
          </button>

          <div
            className="ed-sticky-title"
            style={{
              opacity: showStickyTitle ? 0.9 : 0,
              transform: showStickyTitle ? 'translateY(0)' : 'translateY(6px)',
            }}
          >
            {item.title}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.35rem' }}>
            <button
              type="button"
              onClick={onToggleMistMode}
              className="minimal-link"
              style={{ color: 'inherit' }}
            >
              {mistMode ? 'Night' : 'Mist'}
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(item.id)}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark story'}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                color: 'inherit',
              }}
            >
              <Bookmark
                size={16}
                color={isBookmarked ? '#b88655' : 'currentColor'}
                fill={isBookmarked ? '#b88655' : 'none'}
              />
            </button>
          </div>
        </header>

        {/* Split Cinematic Editorial Opener (Blended Seamlessly into #0C1213) */}
        <header className="ed-split-opener">
          <div className="ed-opener-text">
            <div className="region-kicker" style={{ marginBottom: '0.9rem' }}>
              {item.region}
            </div>

            <h1 className="ed-headline" style={{ marginTop: 0 }}>
              {item.title}
            </h1>

            <p className="ed-standfirst ed-muted" style={{ margin: '0' }}>
              {item.hook}
            </p>
          </div>

          <figure style={{ margin: 0 }}>
            <div className={`ed-opener-plate ${openerIsPortrait ? 'is-portrait' : 'is-landscape'}`}>
              <MoodImage src={openerSrc} alt={item.title} />
            </div>
            <figcaption className="ed-caption">{item.subtitle}</figcaption>
          </figure>
        </header>

        <div style={{ maxWidth: '1120px', margin: '0 auto', padding: '0 clamp(1.25rem, 4vw, 2.5rem)' }}>
          <hr className="ed-hairline" style={{ marginTop: '0.5rem', marginBottom: '3.5rem' }} />
        </div>

        {/* Centered Single-Column Editorial Flow + Sticky Margin TOC */}
        <div className="ed-layout-grid">
          <aside className="ed-toc-aside" aria-label="Story Sections">
            {TOC_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`ed-toc-link ${activeToc === sec.id ? 'active' : ''}`}
              >
                {sec.label}
              </button>
            ))}
          </aside>

          <div className="ed-article-column">
            {/* I. SEAMLESS LONG-FORM STORY */}
            <section id="ed-story">
              <div className="ed-prose">
                {(item.chapters || []).map((chap, chapIndex) => (
                  <div key={chap.chapterNum} style={{ marginBottom: '3.25rem' }}>
                    <div className="ed-chapter-numeral">{chap.chapterNum}</div>
                    <h2
                      className="ed-section-title"
                      style={{
                        textAlign: 'center',
                        fontSize: 'clamp(1.45rem, 2.5vw, 1.9rem)',
                        marginBottom: '2rem',
                      }}
                    >
                      {chap.title}
                    </h2>

                    {chap.narrative.map((paragraph, pIdx) => (
                      <p
                        key={pIdx}
                        className={chapIndex === 0 && pIdx === 0 ? 'ed-dropcap' : ''}
                      >
                        {paragraph}
                      </p>
                    ))}

                    {chap.quote && (
                      <blockquote className="ed-pullquote ed-muted">
                        {chap.quote}
                      </blockquote>
                    )}

                    {/* Secondary Atmospheric Landscape in Longer Stories */}
                    {chapIndex === 0 && item.chapters.length >= 2 && (
                      <figure className="ed-inline-figure is-landscape">
                        <div className="ed-inline-frame">
                          <MoodImage src={secondaryScene.src} alt={secondaryScene.caption} />
                        </div>
                        <figcaption className="ed-caption">{secondaryScene.caption}</figcaption>
                      </figure>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <hr className="ed-hairline" />

            {/* II. ORIGINS & REGIONAL VARIATIONS */}
            <section id="ed-origins">
              <div className="region-kicker" style={{ marginBottom: '0.6rem' }}>
                Origins &amp; Variations
              </div>
              <h2 className="ed-section-title">How the Telling Shifts</h2>

              <div className="ed-prose">
                {(item.originAndVariations || []).map((variant) => (
                  <div key={variant.title} style={{ marginBottom: '2.2rem' }}>
                    <h3
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 500,
                        fontSize: '1.45rem',
                        margin: '0 0 0.2rem',
                      }}
                    >
                      {variant.title}
                    </h3>
                    <div
                      className="ed-muted"
                      style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '0.78rem',
                        letterSpacing: '0.16em',
                        textTransform: 'uppercase',
                        marginBottom: '0.7rem',
                      }}
                    >
                      {variant.region}
                    </div>
                    <p>{variant.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <hr className="ed-hairline" />

            {/* III. SUPERNATURAL LORE AS QUIET BOOK MARGINALIA */}
            <section id="ed-lore">
              <div className="region-kicker" style={{ marginBottom: '0.6rem' }}>
                Supernatural Lore
              </div>
              <h2 className="ed-section-title">Notes from the Threshold</h2>

              <div className="ed-prose">
                {(item.supernaturalLore || []).map((note, idx) => (
                  <div key={note.trait} className="ed-marginalia">
                    <div
                      style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '0.76rem',
                        letterSpacing: '0.16em',
                        textTransform: 'uppercase',
                        color: 'var(--accent-sage)',
                        marginBottom: '0.35rem',
                      }}
                    >
                      Note {idx + 1} — {note.trait}
                    </div>
                    <p style={{ margin: 0 }}>{note.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <hr className="ed-hairline" />

            {/* IV. BORDERLESS TWO-COLUMN SPLIT FOR HISTORY VS FOLKLORE */}
            {item.historyVsFolklore && (
              <section id="ed-history">
                <div className="region-kicker" style={{ marginBottom: '0.6rem' }}>
                  History vs. Folklore
                </div>
                <h2 className="ed-section-title">Where Memory Meets Record</h2>

                <div className="ed-surface ed-split-grid">
                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '0.76rem',
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        color: 'var(--accent-lamp)',
                        marginBottom: '0.75rem',
                      }}
                    >
                      Oral Myth &amp; Ritual
                    </div>
                    <p className="ed-prose" style={{ fontSize: '1.06rem', margin: '0 0 1.25rem' }}>
                      {item.historyVsFolklore.folklore}
                    </p>
                    <p className="ed-prose ed-muted" style={{ fontSize: '1rem', margin: 0 }}>
                      {item.historyVsFolklore.ritualTradition}
                    </p>
                  </div>

                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '0.76rem',
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        color: 'var(--accent-sage)',
                        marginBottom: '0.75rem',
                      }}
                    >
                      Documented History
                    </div>
                    <p className="ed-prose" style={{ fontSize: '1.06rem', margin: 0 }}>
                      {item.historyVsFolklore.documentedHistory}
                    </p>
                  </div>
                </div>
              </section>
            )}

            <hr className="ed-hairline" />

            {/* V. DRAMATIC CLEAN "CONTINUE INTO THE MIST" FOOTER */}
            <footer>
              <div className="region-kicker" style={{ marginBottom: '0.5rem' }}>
                Continue into the Mist
              </div>
              <h2 className="ed-section-title" style={{ marginBottom: '0.5rem' }}>
                Related Legends
              </h2>

              <div className="ed-continue-grid">
                {related.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectChronicle(rel.id)}
                    className="ed-continue-link"
                  >
                    <div
                      style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '0.72rem',
                        letterSpacing: '0.2em',
                        textTransform: 'uppercase',
                        color: 'var(--accent-sage)',
                        marginBottom: '0.35rem',
                      }}
                    >
                      {rel.state}
                    </div>
                    <div
                      className="ed-continue-title"
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '1.5rem',
                        lineHeight: 1.18,
                        marginBottom: '0.45rem',
                        transition: 'color 0.3s ease',
                      }}
                    >
                      {rel.title}
                    </div>
                    <div
                      className="ed-muted"
                      style={{
                        fontFamily: 'var(--font-reading)',
                        fontStyle: 'italic',
                        fontSize: '0.98rem',
                        lineHeight: 1.5,
                      }}
                    >
                      {rel.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </footer>
          </div>
        </div>
      </article>
    </div>
  );
}
