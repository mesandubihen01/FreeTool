import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Layers, RotateCcw } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import { ListingCard } from '../components/ListingCard.tsx';
import { AdSlot, SeoHead } from '../components/PlatformUI.tsx';
import { SmartSearchBar } from '../components/SmartSearchBar.tsx';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { StaggerGrid, StaggerItem } from '../components/MotionPrimitives.tsx';
import { defaultSearchAdapter } from '../lib/search.ts';
import type { ListingType, PricingModel, SearchFilters } from '../types/index.ts';

interface DirectoryPageProps {
  presetType?: ListingType | 'all';
  presetSort?: SearchFilters['sortBy'];
  presetFeatured?: boolean;
  presetSponsored?: boolean;
  headingEn: string;
  headingSi: string;
  subheadingEn: string;
  subheadingSi: string;
}

const PLATFORMS = ['Windows', 'macOS', 'Linux', 'Android', 'Web'];
const PRICING_OPTIONS: PricingModel[] = [
  'completely_free',
  'open_source',
  'freeware',
  'freemium',
  'paid',
];

export function DirectoryPage({
  presetType = 'all',
  presetSort = 'trending',
  presetFeatured = false,
  presetSponsored = false,
  headingEn,
  headingSi,
  subheadingEn,
  subheadingSi,
}: DirectoryPageProps) {
  const { listings, categories, loadingCatalog, language, t } = usePlatform();
  const { slug: categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialCat =
    categories.find((c) => c.slug === categorySlug)?.id ||
    searchParams.get('category') ||
    'all';

  const [queryText, setQueryText] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<ListingType | 'all'>(presetType);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [selectedPricing, setSelectedPricing] = useState<PricingModel | 'all'>('all');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SearchFilters['sortBy']>(presetSort);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedType(presetType);
    setSortBy(presetSort);
    setPage(1);
  }, [presetType, presetSort]);

  useEffect(() => {
    if (categorySlug) {
      const found = categories.find((c) => c.slug === categorySlug);
      if (found) setSelectedCategory(found.id);
    } else if (searchParams.get('category')) {
      setSelectedCategory(searchParams.get('category') || 'all');
    } else {
      setSelectedCategory('all');
    }
    setQueryText(searchParams.get('q') || '');
    setPage(1);
  }, [categorySlug, searchParams, categories]);

  const results = defaultSearchAdapter.search(listings, {
    query: queryText,
    type: selectedType,
    categoryId: selectedCategory,
    pricingModel: selectedPricing,
    platform: selectedPlatform,
    sortBy,
    featuredOnly: presetFeatured,
    sponsoredOnly: presetSponsored,
    page,
    pageSize: 12,
  });

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);
  const relatedSubcategories = activeCategoryObj
    ? categories.filter((c) => c.enabled && c.parentId === activeCategoryObj.id)
    : [];
  const siblingCategories = categories
    .filter((c) => c.enabled && !c.parentId && c.id !== selectedCategory)
    .slice(0, 6);

  const title = activeCategoryObj
    ? language === 'si'
      ? activeCategoryObj.nameSi
      : activeCategoryObj.nameEn
    : language === 'si'
    ? headingSi
    : headingEn;

  const subtitle = activeCategoryObj
    ? (language === 'si' ? activeCategoryObj.descriptionSi : activeCategoryObj.descriptionEn) || ''
    : language === 'si'
    ? subheadingSi
    : subheadingEn;

  const resetFilters = () => {
    setQueryText('');
    setSelectedType(presetType);
    setSelectedCategory('all');
    setSelectedPricing('all');
    setSelectedPlatform('all');
    setSortBy(presetSort);
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="pb-14 space-y-8">
      <SeoHead title={title} description={subtitle} />

      {/* Rich Directory / Category Banner */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-[#050C1C] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 ft-tech-grid opacity-70" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-16 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              {activeCategoryObj && (
                <div className="w-12 h-12 rounded-2xl bg-blue-950/80 border border-cyan-400/30 flex items-center justify-center shrink-0">
                  <CategoryIcon name={activeCategoryObj.iconName} className="w-6 h-6 text-cyan-300" />
                </div>
              )}
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-400">
                  <Layers className="w-3.5 h-3.5 text-orange-400" />
                  <span>{activeCategoryObj ? 'Category Directory' : 'FREETOOL Catalog'}</span>
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  {title}
                </h1>
                <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
                  {subtitle}
                </p>
              </div>
            </div>

            <div className="text-xs font-mono text-slate-300 tabular-nums shrink-0">
              <strong className="text-white text-base">{results.total}</strong> matching tools
            </div>
          </div>

          {/* Subcategory or related directory pills */}
          {activeCategoryObj && (relatedSubcategories.length > 0 || siblingCategories.length > 0) && (
            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 mr-1">
                {relatedSubcategories.length > 0 ? 'Subcategories:' : 'Explore other categories:'}
              </span>
              {(relatedSubcategories.length > 0 ? relatedSubcategories : siblingCategories).map((item) => (
                <Link
                  key={item.id}
                  to={`/categories/${item.slug}`}
                  className="px-3 py-1 rounded-lg border border-slate-700 bg-slate-900/80 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  {language === 'si' ? item.nameSi : item.nameEn}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Filter & Intelligent Search Bar */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-5">
              <SmartSearchBar
                variant="compact"
                initialValue={queryText}
                onSearchSubmit={(q) => {
                  setQueryText(q);
                  setPage(1);
                }}
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="filter-type" className="sr-only">Type</label>
              <select
                id="filter-type"
                value={selectedType}
                onChange={(e) => {
                  setSelectedType(e.target.value as ListingType | 'all');
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="all">{t('filter.allTypes')}</option>
                <option value="ai_tool">{t('type.ai_tool')}</option>
                <option value="software">{t('type.software')}</option>
                <option value="application">{t('type.application')}</option>
                <option value="web_app">{t('type.web_app')}</option>
                <option value="open_source">{t('type.open_source')}</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="filter-category" className="sr-only">Category</label>
              <select
                id="filter-category"
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="all">{t('filter.allCategories')}</option>
                {categories
                  .filter((c) => c.enabled)
                  .map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {language === 'si' ? cat.nameSi : cat.nameEn}
                    </option>
                  ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="filter-sort" className="sr-only">Sort</label>
              <select
                id="filter-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SearchFilters['sortBy'])}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="trending">{t('filter.sortTrending')}</option>
                <option value="latest">{t('filter.sortLatest')}</option>
                <option value="most_downloaded">{t('filter.sortDownloads')}</option>
                <option value="highest_rated">{t('filter.sortRated')}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by pricing"
                value={selectedPricing}
                onChange={(e) => {
                  setSelectedPricing(e.target.value as PricingModel | 'all');
                  setPage(1);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-xs font-medium text-slate-800 dark:text-slate-200"
              >
                <option value="all">{t('filter.allPricing')}</option>
                {PRICING_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {t(`pricing.${p}`)}
                  </option>
                ))}
              </select>

              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#060B17]">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlatform('all');
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    selectedPlatform === 'all'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t('filter.allPlatforms')}
                </button>
                {PLATFORMS.map((plat) => (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => {
                      setSelectedPlatform(plat);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      selectedPlatform === plat
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {plat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{results.total} results</span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('filter.reset')}
              </button>
            </div>
          </div>
        </div>

        <AdSlot placement="directory_inline" />

        {/* Results Grid / Shimmer Skeleton / Empty */}
        {loadingCatalog ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] overflow-hidden"
              >
                <div className="h-44 ft-shimmer" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-2/3 rounded ft-shimmer" />
                  <div className="h-4 w-full rounded ft-shimmer" />
                  <div className="h-4 w-4/5 rounded ft-shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : results.items.length === 0 ? (
          selectedType === 'application' &&
          !queryText &&
          selectedCategory === 'all' &&
          selectedPricing === 'all' &&
          selectedPlatform === 'all' ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1526] p-12 sm:p-16 text-center space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                No applications yet. Be the first to publish an app on FREETOOL.
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Publish desktop or mobile applications with clear licensing, download links, and release checksums.
              </p>
              <div className="pt-1">
                <Link
                  to="/submit?type=application"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
                >
                  {t('apps.submitCta')}
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-12 text-center space-y-3">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {t('empty.title')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                {t('empty.subtitle')}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-medium hover:bg-blue-600"
              >
                {t('filter.reset')}
              </button>
            </div>
          )
        ) : (
          <>
            <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.items.map((item) => (
                <StaggerItem key={item.id}>
                  <ListingCard listing={item} />
                </StaggerItem>
              ))}
            </StaggerGrid>

            {results.totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 pt-4">
                <button
                  type="button"
                  disabled={results.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>
                <span className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                  Page {results.page} of {results.totalPages}
                </span>
                <button
                  type="button"
                  disabled={results.page >= results.totalPages}
                  onClick={() => setPage((p) => Math.min(results.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
