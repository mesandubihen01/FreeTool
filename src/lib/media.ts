import { isSafeHttpUrl } from './validation.ts';

export type MediaKind = 'image' | 'video' | 'unknown';

const IMAGE_EXTENSIONS = ['.avif', '.webp', '.png', '.jpg', '.jpeg', '.gif', '.svg'];
const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.m4v'];

/**
 * Accepts safe https/http URLs as well as trusted local bundled asset paths (/assets/... or /src/assets/...).
 */
export function isValidMediaSource(src?: string | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  return isSafeHttpUrl(trimmed) && /^https?:\/\//i.test(trimmed);
}

/**
 * Infers media category (image vs. video) from path extension cleanly.
 */
export function detectMediaKind(src?: string | null): MediaKind {
  if (!src) return 'unknown';
  const clean = src.split('?')[0].split('#')[0].toLowerCase().trim();
  if (VIDEO_EXTENSIONS.some((ext) => clean.endsWith(ext))) return 'video';
  if (IMAGE_EXTENSIONS.some((ext) => clean.endsWith(ext))) return 'image';
  // Allow HTTPS dynamic CDN image endpoints without extensions
  if (/^https?:\/\//i.test(src.trim())) return 'image';
  return 'unknown';
}

/**
 * Moves a screenshot URL inside an ordered array up or down cleanly without mutation.
 */
export function moveScreenshotItem(
  items: string[],
  index: number,
  direction: 'up' | 'down'
): string[] {
  if (index < 0 || index >= items.length) return items;
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  const [removed] = next.splice(index, 1);
  next.splice(target, 0, removed);
  return next;
}

/**
 * Clamps and wraps gallery index navigation cleanly.
 */
export function stepGalleryIndex(
  currentIndex: number,
  totalItems: number,
  delta: number
): number {
  if (totalItems <= 0) return 0;
  return (((currentIndex + delta) % totalItems) + totalItems) % totalItems;
}

/**
 * Deduplicates screenshots while preserving order and filtering unsafe links.
 */
export function collectUniqueScreenshots(
  screenshots?: string[],
  fallbackCover?: string
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const url of screenshots || []) {
    const trimmed = url?.trim();
    if (!trimmed || !isValidMediaSource(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  if (result.length === 0 && fallbackCover && isValidMediaSource(fallbackCover)) {
    result.push(fallbackCover.trim());
  }
  return result;
}
