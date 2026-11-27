import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { ALL_MYTHS } from '../data/myths';
import { CobwebPerimeterOverlay, HeadlineCobweb, ButtonCobweb } from './OrganicCobweb';
import { getSceneCobwebConfig } from '../utils/gothicAtmosphere';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'Kerala', label: 'Kerala' },
  { id: 'Mythical Beings', label: 'Mythical Beings' },
  { id: 'Haunted Mysteries', label: 'Haunted' },
  { id: 'Ancient & Regional', label: 'Regional & Ancient' },
  { id: 'saved', label: 'Saved' },
];

export default function ArchiveOverlay({
  initialTab = 'all',
  bookmarks,
  onToggleBookmark,
  onOpenStory,
  onClose,
}) {
  const [filter, setFilter] = useState(initialTab === 'saved' ? 'saved' : 'all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setFilter(initialTab === 'saved' ? 'saved' : 'all');
  }, [initialTab]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_MYTHS.filter((item) => {
      if (filter === 'saved' && !bookmarks.includes(item.id)) return false;
      if (filter !== 'all' && filter !== 'saved' && item.filterCategory !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.state.toLowerCase().includes(q) ||
        item.hook.toLowerCase().includes(q)
      );
    });
  }, [filter, query, bookmarks]);

  const archiveWeb = useMemo(() => getSceneCobwebConfig(`archive-${filter}`, 99), [filter]);

  return (
    <div
      data-lenis-prevent
      className="archive-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Archive"
    >
      <CobwebPerimeterOverlay
        seed={archiveWeb.seed}
        layout={archiveWeb.perimeterLayout}
        mode="archive"
      />
      <div style={{ width: 'min(820px, 100%)', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '3rem',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="minimal-link has-cobweb-trigger"
            style={{ color: 'var(--text-mist)' }}
          >
            <span>← Return</span>
            <ButtonCobweb seed={archiveWeb.seed + 31} variant="left" />
          </button>
        </div>

        <div className="region-kicker" style={{ marginBottom: '0.6rem' }}>
          The Archive • {ALL_MYTHS.length} Legends
        </div>
        <h2
          className="has-gothic-accent"
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 400,
            fontSize: 'clamp(2.2rem, 5vw, 3.6rem)',
            margin: '0 0 2rem',
            lineHeight: 1.08,
            display: 'inline-block',
          }}
        >
          {filter === 'saved' ? 'Saved Chronicles' : 'Legends & Folklore'}
          <HeadlineCobweb seed={archiveWeb.seed + 17} corner="tr" />
        </h2>

        {/* Minimal Underline Search & Text Filters */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.25rem',
            marginBottom: '2.5rem',
            paddingBottom: '1.25rem',
            borderBottom: '1px solid rgba(226, 234, 231, 0.1)',
          }}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a name or region…"
            aria-label="Search legends"
            style={{
              flex: '1 1 220px',
              background: 'none',
              border: 'none',
              outline: 'none',
              color: 'var(--text-mist)',
              fontFamily: 'var(--font-reading)',
              fontSize: '1.15rem',
              fontStyle: 'italic',
            }}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.15rem' }}>
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`quiet-switch-btn ${filter === f.id ? 'active' : ''}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Flat Equal-Level Hairline Directory */}
        {list.length === 0 ? (
          <p
            style={{
              fontFamily: 'var(--font-reading)',
              fontStyle: 'italic',
              fontSize: '1.2rem',
              color: 'var(--text-ash)',
              padding: '2.5rem 0',
            }}
          >
            {filter === 'saved'
              ? 'Nothing saved yet. Bookmark any story as you read.'
              : 'No legends match that phrase.'}
          </p>
        ) : (
          <div>
            {list.map((item) => {
              const saved = bookmarks.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="archive-list-item"
                  onClick={() => {
                    onClose();
                    onOpenStory(item.id);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onClose();
                      onOpenStory(item.id);
                    }
                  }}
                >
                  <div>
                    <div
                      className="archive-item-title"
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: 'clamp(1.35rem, 2.4vw, 1.85rem)',
                        lineHeight: 1.2,
                        transition: 'color 0.3s ease',
                      }}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-reading)',
                        fontStyle: 'italic',
                        fontSize: '1rem',
                        color: 'var(--text-ash)',
                        marginTop: '0.2rem',
                      }}
                    >
                      {item.subtitle}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexShrink: 0 }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '0.74rem',
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        color: 'var(--accent-sage)',
                      }}
                    >
                      {item.state}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBookmark(item.id);
                      }}
                      aria-label={`Bookmark ${item.title}`}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        color: 'var(--text-ash)',
                      }}
                    >
                      <Bookmark
                        size={15}
                        color={saved ? '#b88655' : 'currentColor'}
                        fill={saved ? '#b88655' : 'none'}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
