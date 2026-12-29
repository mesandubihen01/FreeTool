import { useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bookmark,
  Globe,
  Laptop,
  Monitor,
  Smartphone,
  Sparkles,
  Star,
  Terminal,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import { MediaFrame } from './MediaFrame.tsx';
import type { Listing } from '../types/index.ts';

interface ListingCardProps {
  listing: Listing;
}

function PlatformIcon({ platform }: { platform: string }) {
  const lower = platform.toLowerCase();
  if (lower.includes('win')) {
    return (
      <span title="Windows" aria-label="Windows" className="text-slate-500 dark:text-slate-400">
        <Monitor className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (lower.includes('mac')) {
    return (
      <span title="macOS" aria-label="macOS" className="text-slate-500 dark:text-slate-400">
        <Laptop className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (lower.includes('linux')) {
    return (
      <span title="Linux" aria-label="Linux" className="text-slate-500 dark:text-slate-400">
        <Terminal className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (lower.includes('android')) {
    return (
      <span title="Android" aria-label="Android" className="text-slate-500 dark:text-slate-400">
        <Smartphone className="w-3.5 h-3.5" />
      </span>
    );
  }
  return (
    <span title="Web" aria-label="Web" className="text-slate-500 dark:text-slate-400">
      <Globe className="w-3.5 h-3.5" />
    </span>
  );
}

export function ListingCard({ listing }: ListingCardProps) {
  const { language, t, categories, favorites, toggleFavorite } = usePlatform();
  const cardRef = useRef<HTMLElement | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });

  const category = categories.find((c) => c.id === listing.categoryId);
  const isSaved = favorites.some(
    (f) => f.listingId === listing.id && f.listType === 'favorite'
  );

  const description =
    language === 'si' && listing.shortDescSi ? listing.shortDescSi : listing.shortDesc;

  const monogram = listing.name.trim().slice(0, 2).toUpperCase();

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (
      typeof window !== 'undefined' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        window.matchMedia('(pointer: coarse)').matches)
    ) {
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 7.5;
    const rx = (0.5 - py) * 6.5;
    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div className="ft-card-perspective h-full">
      <article
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-4px)`
            : 'rotateX(0deg) rotateY(0deg) translateY(0px)',
        }}
        className="group relative h-full flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#0D1526] overflow-hidden transition-[transform,border-color,box-shadow] duration-200 ease-out hover:border-blue-500/80 dark:hover:border-cyan-400/60 hover:shadow-xl hover:shadow-blue-950/10 dark:hover:shadow-cyan-950/30 will-change-transform"
      >
        {/* Specular pointer sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${tilt.gx}% ${tilt.gy}%, rgba(56, 189, 248, 0.14), transparent 70%)`,
          }}
        />

        <div className="relative z-0">
          <Link to={`/tool/${listing.slug}`} className="block relative overflow-hidden">
            <MediaFrame
              src={listing.coverUrl}
              alt={listing.name}
              monogram={monogram}
              className="aspect-[16/9]"
              imgClassName="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/45 to-transparent opacity-60 group-hover:opacity-80 transition-opacity"
            />
          </Link>

          <div className="p-5 space-y-3">
            {/* Header row: Tool Logo + Name + Bookmark */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Link
                  to={`/tool/${listing.slug}`}
                  className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-slate-900 flex items-center justify-center shrink-0 overflow-hidden transition-transform duration-200 group-hover:scale-105 group-hover:border-blue-500/50 dark:group-hover:border-cyan-400/50"
                >
                  {listing.logoUrl ? (
                    <img
                      src={listing.logoUrl}
                      alt={`${listing.name} logo`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-xs font-extrabold text-blue-700 dark:text-cyan-400">
                      {monogram}
                    </span>
                  )}
                </Link>

                <div className="min-w-0">
                  <Link to={`/tool/${listing.slug}`} className="block">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-cyan-300 transition-colors truncate">
                      {listing.name}
                    </h3>
                  </Link>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    <span className="font-medium text-blue-700 dark:text-cyan-400">
                      {category ? (language === 'si' ? category.nameSi : category.nameEn) : listing.categoryId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t(`pricing.${listing.pricingModel}`)}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleFavorite(listing, 'favorite')}
                aria-label={
                  isSaved ? `Remove ${listing.name} from favorites` : `Save ${listing.name} to favorites`
                }
                className={`relative z-20 p-1.5 rounded-lg transition-colors shrink-0 ${
                  isSaved
                    ? 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {/* Footer row: Platforms + Real Rating (only when available) + Featured marker + View Details CTA */}
        <div className="relative z-10 px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1.5">
              {listing.platforms.slice(0, 4).map((plat) => (
                <PlatformIcon key={plat} platform={plat} />
              ))}
            </div>

            {listing.ratingCount > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  <Star className="w-3.5 h-3.5 text-amber-500" fill="currentColor" />
                  {listing.ratingAvg.toFixed(1)}
                </span>
              </>
            )}

            {listing.isFeatured && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-orange-600 dark:text-orange-400">
                  <Sparkles className="w-3 h-3" />
                  Featured
                </span>
              </>
            )}

            {listing.isSponsored && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  {listing.sponsorLabel || 'Sponsored'}
                </span>
              </>
            )}
          </div>

          <Link
            to={`/tool/${listing.slug}`}
            className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-cyan-400 group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0"
          >
            <span>{t('card.viewDetails')}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </article>
    </div>
  );
}
