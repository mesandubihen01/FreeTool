import type { Category, LanguageCode, Listing } from '../types/index.ts';

export interface SearchSuggestion {
  kind: 'tool' | 'category';
  id: string;
  label: string;
  subtitle: string;
  to: string;
  badge?: string;
}

export const RECENT_SEARCHES_KEY = 'freetool_recent_searches';
const MAX_RECENT_SEARCHES = 6;

export function buildSearchSuggestions(
  query: string,
  listings: Listing[],
  categories: Category[],
  language: LanguageCode,
  maxItems = 8
): SearchSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: SearchSuggestion[] = [];

  // Rank published tools matching name first, then tags/description
  const published = listings.filter((l) => l.status === 'published');
  const toolMatches = published
    .map((item) => {
      const nameLower = item.name.toLowerCase();
      const desc = (language === 'si' && item.shortDescSi ? item.shortDescSi : item.shortDesc).toLowerCase();
      const tagsMatch = item.tags.some((t) => t.toLowerCase().includes(q));
      let score = 0;
      if (nameLower.startsWith(q)) score += 100;
      else if (nameLower.includes(q)) score += 60;
      if (tagsMatch) score += 30;
      if (desc.includes(q)) score += 15;
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, maxItems - 3));

  for (const { item } of toolMatches) {
    results.push({
      kind: 'tool',
      id: item.id,
      label: item.name,
      subtitle: language === 'si' && item.shortDescSi ? item.shortDescSi : item.shortDesc,
      to: `/tool/${item.slug}`,
      badge: item.type.replace('_', ' ').toUpperCase(),
    });
  }

  // Add matching enabled categories
  const catMatches = categories
    .filter((c) => {
      if (!c.enabled) return false;
      const en = c.nameEn.toLowerCase();
      const si = c.nameSi.toLowerCase();
      const slug = c.slug.toLowerCase();
      return en.includes(q) || si.includes(q) || slug.includes(q);
    })
    .slice(0, 3);

  for (const cat of catMatches) {
    results.push({
      kind: 'category',
      id: cat.id,
      label: language === 'si' ? cat.nameSi : cat.nameEn,
      subtitle: 'Category Directory',
      to: `/categories/${cat.slug}`,
      badge: 'CATEGORY',
    });
  }

  return results.slice(0, maxItems);
}

export function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function recordRecentSearch(term: string, existing: string[] = []): string[] {
  const clean = term.trim().slice(0, 80);
  if (!clean) return existing;
  const deduped = [clean, ...existing.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(
    0,
    MAX_RECENT_SEARCHES
  );
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(deduped));
  } catch {
    // ignore storage quota errors
  }
  return deduped;
}

export function clearRecentSearches(): string[] {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // ignore
  }
  return [];
}
