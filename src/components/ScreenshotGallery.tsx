import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight, Expand, ImageOff, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { stepGalleryIndex } from '../lib/media.ts';
import { MediaFrame } from './MediaFrame.tsx';

interface ScreenshotGalleryProps {
  title: string;
  screenshots: string[];
}

export function ScreenshotGallery({ title, screenshots }: ScreenshotGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [title, screenshots.length]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => stepGalleryIndex(prev, screenshots.length, -1));
  }, [screenshots.length]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => stepGalleryIndex(prev, screenshots.length, 1));
  }, [screenshots.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setZoomed(false);
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'ArrowRight') {
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, goPrev, goNext]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || screenshots.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  if (screenshots.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#060B17] p-10 text-center space-y-2.5">
        <div className="w-11 h-11 mx-auto rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400">
          <ImageOff className="w-5 h-5" />
        </div>
        <p className="font-display text-sm font-bold text-slate-800 dark:text-slate-200">
          No screenshots uploaded yet
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          The creator has not attached UI screenshots for {title} yet. Screenshots uploaded by the developer will appear here automatically.
        </p>
      </div>
    );
  }

  const activeSrc = screenshots[Math.min(activeIndex, screenshots.length - 1)];

  return (
    <div className="space-y-4">
      {/* Main Interactive Frame */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="group relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#050C1C]"
      >
        <MediaFrame
          src={activeSrc}
          alt={`${title} screenshot ${activeIndex + 1}`}
          className="aspect-[16/9]"
          imgClassName="object-cover"
          eager
        />

        {screenshots.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous screenshot"
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-xl bg-slate-950/75 text-white border border-white/15 hover:bg-blue-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next screenshot"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-xl bg-slate-950/75 text-white border border-white/15 hover:bg-blue-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-[11px] font-mono tabular-nums border border-white/10">
            {activeIndex + 1} / {screenshots.length}
          </span>
          <button
            type="button"
            onClick={() => {
              setLightboxOpen(true);
              setZoomed(false);
            }}
            aria-label="Open screenshot lightbox"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-950/85 hover:bg-blue-700 text-white text-xs font-semibold border border-white/15 transition-colors"
          >
            <Expand className="w-3.5 h-3.5" />
            <span>Expand</span>
          </button>
        </div>
      </div>

      {/* Thumbnail Strip */}
      {screenshots.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-1">
          {screenshots.map((url, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View screenshot ${idx + 1}`}
                className={`relative shrink-0 w-28 aspect-[16/10] rounded-xl overflow-hidden border-2 transition-all ${
                  active
                    ? 'border-blue-600 dark:border-cyan-400 ring-2 ring-cyan-400/20'
                    : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
                }`}
              >
                <MediaFrame src={url} alt={`${title} thumbnail ${idx + 1}`} className="w-full h-full" />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Interactive Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${title} screenshot lightbox`}
            className="fixed inset-0 z-50 bg-slate-950/95 flex flex-col justify-between p-4 sm:p-6"
          >
            <div className="flex items-center justify-between gap-4 text-white">
              <div className="text-xs font-mono text-slate-300 tabular-nums">
                {title} — {activeIndex + 1} / {screenshots.length}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  aria-label={zoomed ? 'Zoom out screenshot' : 'Zoom in screenshot'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-semibold hover:border-cyan-400"
                >
                  {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                  <span>{zoomed ? '100%' : 'Zoom 2x'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxOpen(false);
                    setZoomed(false);
                  }}
                  aria-label="Close lightbox"
                  className="p-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-rose-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="flex-1 flex items-center justify-center relative overflow-auto my-4"
            >
              {screenshots.length > 1 && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous screenshot"
                  className="fixed left-4 top-1/2 -translate-y-1/2 z-10 p-3 rounded-xl bg-slate-900/90 text-white border border-slate-700 hover:border-cyan-400"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <img
                src={activeSrc}
                alt={`${title} fullscreen screenshot ${activeIndex + 1}`}
                referrerPolicy="no-referrer"
                onClick={() => setZoomed((z) => !z)}
                className={`max-h-[78vh] w-auto rounded-xl object-contain transition-transform duration-200 cursor-zoom-in ${
                  zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
                }`}
              />

              {screenshots.length > 1 && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next screenshot"
                  className="fixed right-4 top-1/2 -translate-y-1/2 z-10 p-3 rounded-xl bg-slate-900/90 text-white border border-slate-700 hover:border-cyan-400"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {screenshots.length > 1 && (
              <div className="flex items-center justify-center gap-2 overflow-x-auto py-1">
                {screenshots.map((url, idx) => (
                  <button
                    key={`lb-${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`w-16 h-10 rounded-lg overflow-hidden border-2 transition-all ${
                      idx === activeIndex ? 'border-cyan-400' : 'border-slate-800 opacity-50 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
