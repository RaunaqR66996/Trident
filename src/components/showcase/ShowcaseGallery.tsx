import { useEffect, useMemo, useState } from 'react';
import type {
  ShowcaseGalleryCategory,
  ShowcaseGalleryItem,
  ShowcaseTargetId,
} from '../../showcase/showcaseTypes';

interface ShowcaseGalleryProps {
  items: readonly ShowcaseGalleryItem[];
  onExploreIn3D: (targetId: ShowcaseTargetId) => void;
}

const CATEGORIES: readonly ShowcaseGalleryCategory[] = [
  'All',
  'Overview',
  'Structure',
  'Levels',
  'Automation',
  'Operations',
  'Immersive',
];

const ZOOM_MIN = 1;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.5;

/**
 * Interactive high-resolution WebGL screenshot gallery with category filtering,
 * fullscreen lightbox zoom, Prev/Next navigation, and 3D scene deep-linking.
 */
export function ShowcaseGallery({ items, onExploreIn3D }: ShowcaseGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<ShowcaseGalleryCategory>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  const counts = useMemo(() => {
    const map: Record<ShowcaseGalleryCategory, number> = {
      All: items.length,
      Overview: 0,
      Structure: 0,
      Levels: 0,
      Automation: 0,
      Operations: 0,
      Immersive: 0,
    };
    for (const item of items) {
      map[item.category] += 1;
    }
    return map;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return items;
    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory]);

  const activeLightboxItem =
    lightboxIndex !== null ? filteredItems[lightboxIndex] ?? null : null;

  const openLightbox = (idx: number) => {
    setZoomLevel(1);
    setLightboxIndex(idx);
  };

  const closeLightbox = () => {
    setLightboxIndex(null);
    setZoomLevel(1);
  };

  const stepLightbox = (delta: number) => {
    if (filteredItems.length === 0) return;
    setLightboxIndex((prev) => {
      if (prev === null) return 0;
      const next = (prev + delta + filteredItems.length) % filteredItems.length;
      return next;
    });
    setZoomLevel(1);
  };

  useEffect(() => {
    if (lightboxIndex === null) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        stepLightbox(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        stepLightbox(1);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        event.stopPropagation();
        setZoomLevel((z) => Math.min(ZOOM_MAX, Number((z + ZOOM_STEP).toFixed(2))));
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        event.stopPropagation();
        setZoomLevel((z) => Math.max(ZOOM_MIN, Number((z - ZOOM_STEP).toFixed(2))));
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  });

  return (
    <div className="tsw-gallery">
      <div className="tsw-filter-bar" role="tablist" aria-label="Gallery Category Filters">
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              className={`tsw-filter-pill ${active ? 'is-active' : ''}`}
              onClick={() => {
                setSelectedCategory(category);
                setLightboxIndex(null);
              }}
            >
              <span>{category}</span>
              <span className="tsw-filter-count">{counts[category]}</span>
            </button>
          );
        })}
      </div>

      <div className="tsw-gallery-grid">
        {filteredItems.map((item, idx) => (
          <article key={item.id} className="tsw-gallery-card">
            <div className="tsw-gallery-thumb-wrap">
              <img
                src={item.imageUrl}
                alt={`${item.title} — ${item.subtitle}`}
                className="tsw-gallery-thumb"
                loading="lazy"
                onClick={() => openLightbox(idx)}
              />
              <span className="tsw-gallery-badge">{item.stageTag}</span>
            </div>

            <div className="tsw-gallery-card-body">
              <div className="tsw-gallery-meta">
                <span className="tsw-gallery-cat">{item.category}</span>
                <span className="tsw-gallery-camera">{item.cameraNote}</span>
              </div>
              <h3 className="tsw-gallery-title">{item.title}</h3>
              <p className="tsw-gallery-subtitle">{item.subtitle}</p>
              <p className="tsw-gallery-caption">{item.caption}</p>

              <div className="tsw-gallery-actions">
                <button
                  type="button"
                  className="tsw-btn-secondary"
                  onClick={() => openLightbox(idx)}
                >
                  Expand & Zoom
                </button>
                <button
                  type="button"
                  className="tsw-btn-primary"
                  onClick={() => onExploreIn3D(item.targetId)}
                >
                  Explore in 3D
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {activeLightboxItem && lightboxIndex !== null && (
        <div
          className="tsw-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.title}
          onClick={closeLightbox}
        >
          <div className="tsw-lightbox-panel" onClick={(e) => e.stopPropagation()}>
            <header className="tsw-lightbox-header">
              <div>
                <div className="tsw-lightbox-eyebrow">
                  {activeLightboxItem.category.toUpperCase()} · {activeLightboxItem.stageTag} ·{' '}
                  {lightboxIndex + 1} / {filteredItems.length}
                </div>
                <h3 className="tsw-lightbox-title">{activeLightboxItem.title}</h3>
                <p className="tsw-lightbox-sub">{activeLightboxItem.cameraNote}</p>
              </div>

              <div className="tsw-lightbox-controls">
                <button
                  type="button"
                  className="tsw-btn-ghost"
                  onClick={() =>
                    setZoomLevel((z) => Math.max(ZOOM_MIN, Number((z - ZOOM_STEP).toFixed(2))))
                  }
                  disabled={zoomLevel <= ZOOM_MIN}
                  title="Zoom Out (-)"
                >
                  −
                </button>
                <span className="tsw-zoom-readout">{Math.round(zoomLevel * 100)}%</span>
                <button
                  type="button"
                  className="tsw-btn-ghost"
                  onClick={() =>
                    setZoomLevel((z) => Math.min(ZOOM_MAX, Number((z + ZOOM_STEP).toFixed(2))))
                  }
                  disabled={zoomLevel >= ZOOM_MAX}
                  title="Zoom In (+)"
                >
                  +
                </button>
                <button
                  type="button"
                  className="tsw-btn-ghost"
                  onClick={() => setZoomLevel(1)}
                  disabled={zoomLevel === 1}
                >
                  100%
                </button>
                <button
                  type="button"
                  className="tsw-btn-primary"
                  onClick={() => onExploreIn3D(activeLightboxItem.targetId)}
                >
                  Explore in 3D
                </button>
                <button
                  type="button"
                  className="tsw-btn-secondary"
                  onClick={closeLightbox}
                  aria-label="Close Lightbox"
                >
                  Close
                </button>
              </div>
            </header>

            <div className="tsw-lightbox-viewport">
              <img
                src={activeLightboxItem.imageUrl}
                alt={activeLightboxItem.title}
                className="tsw-lightbox-img"
                style={{ transform: `scale(${zoomLevel})` }}
              />
            </div>

            <footer className="tsw-lightbox-footer">
              <p className="tsw-lightbox-caption">{activeLightboxItem.caption}</p>
              <div className="tsw-lightbox-nav">
                <button
                  type="button"
                  className="tsw-btn-secondary"
                  onClick={() => stepLightbox(-1)}
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="tsw-btn-secondary"
                  onClick={() => stepLightbox(1)}
                >
                  Next →
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
