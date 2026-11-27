import { useCallback, useEffect, useState } from 'react';
import {
  SHOWCASE_GALLERY_BY_ID,
  SHOWCASE_OVERVIEW_DEMO_GIF,
  SHOWCASE_WALK_DEMO_GIF,
} from '../../showcase/showcaseAssets';
import { SHOWCASE_PRESENTATION_SLIDES } from '../../showcase/showcaseData';
import type { ShowcaseLiveSpecs, ShowcaseTargetId } from '../../showcase/showcaseTypes';

interface ShowcasePresentationModeProps {
  specs: ShowcaseLiveSpecs;
  onExitToWorkspace: () => void;
  onOpenShowcase: () => void;
  onExploreIn3D: (targetId: ShowcaseTargetId) => void;
}

const fmtInt = (val: number): string => Math.round(val).toLocaleString('en-US');

/**
 * Fullscreen enterprise presentation deck powered by live TRIDENT specifications,
 * authentic WebGL screenshots, animated walkthrough demos, and direct 3D launches.
 */
export function ShowcasePresentationMode({
  specs,
  onExitToWorkspace,
  onOpenShowcase,
  onExploreIn3D,
}: ShowcasePresentationModeProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  const totalSlides = SHOWCASE_PRESENTATION_SLIDES.length;
  const slide = SHOWCASE_PRESENTATION_SLIDES[slideIdx] ?? SHOWCASE_PRESENTATION_SLIDES[0];

  const goNext = useCallback(() => {
    setSlideIdx((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setSlideIdx((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsBrowserFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsBrowserFullscreen(false);
      }
    } catch {
      // Fullscreen may be unavailable in embedded or headless environments
    }
  };

  useEffect(() => {
    if (!autoPlay) return undefined;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % totalSlides);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [autoPlay, totalSlides]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === ' ') {
        event.preventDefault();
        setAutoPlay((p) => !p);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        onExitToWorkspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onExitToWorkspace]);

  const primaryImages = slide.imageIds
    .map((id) => SHOWCASE_GALLERY_BY_ID[id])
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const demoSrc =
    slide.demoKey === 'walk'
      ? SHOWCASE_WALK_DEMO_GIF
      : slide.demoKey === 'overview'
        ? SHOWCASE_OVERVIEW_DEMO_GIF
        : null;

  const progressPct = ((slideIdx + 1) / totalSlides) * 100;

  return (
    <section
      className="tsp-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Project TRIDENT Enterprise Presentation Mode"
    >
      <header className="tsp-topbar">
        <div className="tsp-brand">
          <div className="tsw-brand-mark" aria-hidden="true">
            T
          </div>
          <div>
            <div className="tsp-brand-eyebrow">BLUE SHIP SYNC LLC · EXECUTIVE BRIEFING</div>
            <div className="tsp-slide-counter">
              Slide {String(slide.slideNumber).padStart(2, '0')} / {totalSlides} · Modeled
              Conceptual Digital Twin
            </div>
          </div>
        </div>

        <div className="tsp-progress-track" aria-hidden="true">
          <div className="tsp-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="tsp-actions">
          <button
            type="button"
            className={`tsw-btn-ghost ${autoPlay ? 'is-active' : ''}`}
            onClick={() => setAutoPlay((p) => !p)}
          >
            {autoPlay ? 'Pause Auto-Play' : 'Auto-Play'}
          </button>
          <button type="button" className="tsw-btn-ghost" onClick={toggleBrowserFullscreen}>
            {isBrowserFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>
          <button type="button" className="tsw-btn-secondary" onClick={onOpenShowcase}>
            Showcase View
          </button>
          <button type="button" className="tsw-btn-primary" onClick={onExitToWorkspace}>
            Exit to 3D
          </button>
        </div>
      </header>

      <div className="tsp-stage">
        <div className={`tsp-slide-grid tsp-layout-${slide.layout}`}>
          <div className="tsp-copy-col">
            <div className="tsp-eyebrow">{slide.eyebrow}</div>
            <h1 className="tsp-title">{slide.title}</h1>
            <p className="tsp-subtitle">{slide.subtitle}</p>

            <ul className="tsp-bullets">
              {slide.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>

            <div className="tsp-live-strip">
              <div>
                <span>Campus Gross Area</span>
                <strong>{fmtInt(specs.facility.totalGrossAreaSqFt)} sq ft</strong>
              </div>
              <div>
                <span>Automation Fleet</span>
                <strong>
                  {fmtInt(specs.automation.totalRacks)} Racks · {fmtInt(specs.automation.totalRobots)}{' '}
                  AMRs
                </strong>
              </div>
              <div>
                <span>Reserve Usable Pos</span>
                <strong>{fmtInt(specs.operations.reserveUsablePositions)} pos</strong>
              </div>
              <div>
                <span>Vertical & Walk Graph</span>
                <strong>
                  {specs.operations.verticalLiftCount} Lifts · {fmtInt(specs.operations.walkNodesCount)}{' '}
                  Nodes
                </strong>
              </div>
            </div>

            <div className="tsp-cta-row">
              <button
                type="button"
                className="tsw-btn-primary tsw-btn-lg"
                onClick={() => onExploreIn3D(slide.targetId)}
              >
                {slide.targetLabel}
              </button>
            </div>
          </div>

          <div className="tsp-visual-col">
            {demoSrc && (
              <div className="tsp-visual-card tsp-demo-highlight">
                <img
                  src={demoSrc}
                  alt={`${slide.title} Animated Sequence`}
                  className="tsp-visual-img"
                />
                <span className="tsp-visual-caption">
                  Live Captured Sequence ({slide.demoKey === 'walk' ? 'TRIDENT Walk' : 'Facility Overview'})
                </span>
              </div>
            )}

            <div className={`tsp-image-stack tsp-stack-count-${primaryImages.length}`}>
              {primaryImages.map((imgItem) => (
                <figure key={imgItem.id} className="tsp-visual-card">
                  <img
                    src={imgItem.imageUrl}
                    alt={imgItem.title}
                    className="tsp-visual-img"
                  />
                  <figcaption className="tsp-visual-caption">
                    <strong>{imgItem.title}</strong> · {imgItem.cameraNote}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="tsp-footer">
        <button type="button" className="tsw-btn-secondary" onClick={goPrev}>
          ← Previous
        </button>

        <div className="tsp-dots" role="tablist" aria-label="Presentation Slides">
          {SHOWCASE_PRESENTATION_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={idx === slideIdx}
              aria-label={`Slide ${s.slideNumber}: ${s.title}`}
              title={`${s.slideNumber}. ${s.title}`}
              className={`tsp-dot ${idx === slideIdx ? 'is-active' : ''}`}
              onClick={() => setSlideIdx(idx)}
            />
          ))}
        </div>

        <div className="tsp-footer-right">
          <span className="tsp-key-hint">← / → Navigate · Space Auto-Play · Esc Exit</span>
          <button type="button" className="tsw-btn-primary" onClick={goNext}>
            Next →
          </button>
        </div>
      </footer>
    </section>
  );
}
