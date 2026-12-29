import type { Listing, SearchFilters } from '../types/index.ts';

export interface SearchResultPage {
  items: Listing[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SearchProviderAdapter {
  search(listings: Listing[], filters: SearchFilters): SearchResultPage;
}

export class FirestoreHybridSearchAdapter implements SearchProviderAdapter {
  search(listings: Listing[], filters: SearchFilters): SearchResultPage {
    const queryText = (filters.query || '').trim().toLowerCase();
    const page = Math.max(1, filters.page || 1);
    const pageSize = Math.max(1, Math.min(48, filters.pageSize || 12));

    let filtered = listings.filter((item) => item.status === 'published');

    if (filters.type && filters.type !== 'all') {
      filtered = filtered.filter((item) => item.type === filters.type);
    }

    if (filters.categoryId && filters.categoryId !== 'all') {
      filtered = filtered.filter(
        (item) =>
          item.categoryId === filters.categoryId ||
          item.subcategoryId === filters.categoryId
      );
    }

    if (filters.pricingModel && filters.pricingModel !== 'all') {
      filtered = filtered.filter((item) => item.pricingModel === filters.pricingModel);
    }

    if (filters.platform && filters.platform !== 'all') {
      const target = filters.platform.toLowerCase();
      filtered = filtered.filter((item) =>
        item.platforms.some((p) => p.toLowerCase() === target)
      );
    }

    if (filters.featuredOnly) {
      filtered = filtered.filter((item) => Boolean(item.isFeatured));
    }

    if (filters.sponsoredOnly) {
      filtered = filtered.filter((item) => Boolean(item.isSponsored));
    }

    if (queryText) {
      filtered = filtered.filter((item) => {
        const haystack = [
          item.name,
          item.shortDesc,
          item.shortDescSi || '',
          item.longDesc,
          item.ownerName || '',
          item.ownerUsername || '',
          item.license || '',
          item.pricingModel,
          ...item.tags,
          ...item.platforms,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(queryText);
      });
    }

    const sortBy = filters.sortBy || 'trending';
    filtered.sort((a, b) => {
      if (sortBy === 'latest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'most_downloaded') {
        return b.downloadCount - a.downloadCount;
      }
      if (sortBy === 'highest_rated') {
        if (b.ratingAvg !== a.ratingAvg) return b.ratingAvg - a.ratingAvg;
        return b.ratingCount - a.ratingCount;
      }
      // 'trending': weighted score of downloads, views, favorites, and rating
      const scoreA = a.downloadCount * 2 + a.viewCount * 0.25 + a.favoriteCount * 5 + a.ratingAvg * 20;
      const scoreB = b.downloadCount * 2 + b.viewCount * 0.25 + b.favoriteCount * 5 + b.ratingAvg * 20;
      return scoreB - scoreA;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      total,
      page: safePage,
      pageSize,
      totalPages,
    };
  }
}

export const defaultSearchAdapter = new FirestoreHybridSearchAdapter();
