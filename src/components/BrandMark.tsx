import { useId } from 'react';

interface BrandMarkProps {
  siteName?: string;
  logoUrl?: string;
  compact?: boolean;
}

export function BrandMark({ siteName = 'FREETOOL', logoUrl, compact = false }: BrandMarkProps) {
  const uid = useId().replace(/:/g, '');
  const blueId = `ftBlue_${uid}`;
  const orangeId = `ftOrange_${uid}`;

  if (logoUrl) {
    return (
      <span className="inline-flex items-center gap-2.5 select-none">
        <img
          src={logoUrl}
          alt={siteName}
          referrerPolicy="no-referrer"
          className="h-8 w-auto max-w-[170px] object-contain"
        />
      </span>
    );
  }

  const upper = (siteName || 'FREETOOL').trim();
  const isDefaultName = upper.toUpperCase() === 'FREETOOL';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 28 : 34}
        height={compact ? 28 : 34}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={blueId} x1="6" y1="6" x2="34" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id={orangeId} x1="4" y1="22" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
        </defs>
        <rect x="3" y="4" width="5" height="5" rx="1.2" fill="#2563EB" />
        <rect x="10" y="2" width="4.5" height="4.5" rx="1.1" fill="#06B6D4" />
        <rect x="11" y="8" width="4.5" height="4.5" rx="1.1" fill="#F97316" />
        <path
          d="M9 28L14 14C14.8 11.7 16.9 10.2 19.3 10.2H35L32 17.5H20.6L16.5 28H9Z"
          fill={`url(#${blueId})`}
        />
        <path
          d="M4.5 24.5C7 20 13 18.8 17.8 21.4L27.5 20.5L24.4 26.8H16.3L12.6 36.2H5.8L9.6 26.8C7.2 26.5 5.4 25.6 4.5 24.5Z"
          fill={`url(#${orangeId})`}
        />
      </svg>

      {isDefaultName ? (
        <span className="font-display text-xl font-extrabold tracking-tight leading-none">
          <span className="text-slate-900 dark:text-white">FREE</span>
          <span className="bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
            TOOL
          </span>
        </span>
      ) : (
        <span className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
          {upper}
        </span>
      )}
    </span>
  );
}
