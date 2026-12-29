import { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertCircle, Info, WifiOff } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import { useOnlineStatus } from '../hooks/usePWAInstall.ts';

export function ToastContainer() {
  const { toasts, dismissToast } = usePlatform();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start gap-3 p-3.5 rounded-xl border bg-white dark:bg-slate-900 shadow-lg text-sm ${
            toast.tone === 'error'
              ? 'border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              : toast.tone === 'success'
              ? 'border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
          }`}
        >
          {toast.tone === 'success' && <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />}
          {toast.tone === 'error' && <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />}
          {toast.tone === 'info' && <Info className="w-4 h-4 mt-0.5 shrink-0" />}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — Showing cached public catalog</span>
    </div>
  );
}

export function PwaUpdateBanner() {
  const [applyUpdate, setApplyUpdate] = useState<(() => Promise<void>) | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      const fn = (event as CustomEvent<{ applyUpdate?: () => Promise<void> }>).detail?.applyUpdate;
      if (fn) {
        setApplyUpdate(() => fn);
      }
    };
    window.addEventListener('freetool:pwa-update', handler);
    return () => window.removeEventListener('freetool:pwa-update', handler);
  }, []);

  if (!applyUpdate) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-3 rounded-xl border border-sky-300 dark:border-sky-800 bg-white dark:bg-slate-900 px-4 py-3 text-xs shadow-xl">
      <span className="font-medium text-slate-800 dark:text-slate-100">
        A newer version of FREETOOL is ready.
      </span>
      <button
        type="button"
        onClick={() => void applyUpdate()}
        className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold hover:bg-sky-700"
      >
        Refresh
      </button>
      <button
        type="button"
        onClick={() => setApplyUpdate(null)}
        aria-label="Dismiss update"
        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function SeoHead({
  title,
  description,
  noIndex = false,
}: {
  title?: string;
  description?: string;
  noIndex?: boolean;
}) {
  const { seo, branding } = usePlatform();

  useEffect(() => {
    const fullTitle = title ? `${title} — ${branding.siteName}` : seo.globalTitle;
    document.title = fullTitle;

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', description || seo.metaDescription);
    }

    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute(
      'content',
      noIndex || !seo.robotsAllow ? 'noindex, nofollow' : 'index, follow'
    );
  }, [title, description, noIndex, seo, branding.siteName]);

  return null;
}

export function AdSlot({
  placement,
}: {
  placement: 'hero_banner' | 'directory_inline' | 'sidebar' | 'footer';
}) {
  const { advertisements } = usePlatform();
  const ad = advertisements.find((item) => item.enabled && item.placement === placement);
  if (!ad) return null;

  return (
    <aside
      aria-label="Sponsored placement"
      className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
    >
      <div className="space-y-1">
        <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
          Sponsored · {ad.sponsorName}
        </span>
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          {ad.title}
        </p>
      </div>
      <a
        href={ad.targetUrl}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
      >
        Learn More
      </a>
    </aside>
  );
}
