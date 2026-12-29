import { useState } from 'react';
import { isValidMediaSource } from '../lib/media.ts';

interface MediaFrameProps {
  src?: string | null;
  alt: string;
  monogram?: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}

export function MediaFrame({
  src,
  alt,
  monogram,
  className = 'aspect-[16/9]',
  imgClassName = 'object-cover',
  eager = false,
}: MediaFrameProps) {
  const valid = isValidMediaSource(src);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  const label = (monogram || alt.trim().slice(0, 2) || 'FT').toUpperCase();

  return (
    <div
      className={`relative overflow-hidden bg-[#060D1D] ${className}`}
    >
      {valid && !errored ? (
        <>
          {!loaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 ft-shimmer bg-slate-900"
            />
          )}
          <img
            src={src!.trim()}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
            className={`w-full h-full ${imgClassName} transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : (
        <div className="w-full h-full ft-tech-grid bg-gradient-to-br from-[#081022] via-[#0E1E3F] to-[#060B17] flex flex-col items-center justify-center p-4 select-none">
          <div className="w-12 h-12 rounded-2xl border border-cyan-400/25 bg-blue-950/60 flex items-center justify-center shadow-inner shadow-cyan-500/10">
            <span className="font-display text-lg font-extrabold tracking-wide text-cyan-300">
              {label}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
