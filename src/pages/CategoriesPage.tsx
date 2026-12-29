import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Layers } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import { SeoHead } from '../components/PlatformUI.tsx';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { StaggerGrid, StaggerItem, RevealSection } from '../components/MotionPrimitives.tsx';

export function CategoriesPage() {
  const { categories, listings, language, t } = usePlatform();
  const topCategories = categories.filter((c) => c.enabled && !c.parentId);
  const publishedCount = listings.filter((l) => l.status === 'published').length;

  return (
    <div className="space-y-10 pb-14">
      <SeoHead
        title={t('nav.categories')}
        description="Browse all AI tools, desktop software, mobile apps, and open-source categories on FREETOOL."
      />

      {/* Cinematic Architectural Category Banner */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-[#050C1C] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 ft-tech-grid opacity-70" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 w-96 h-96 rounded-full bg-blue-600/15 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-cyan-400">
              <Layers className="w-4 h-4 text-orange-400" />
              <span>Directory Taxonomy</span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {t('section.categories')}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {t('section.categoriesSub')}
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs font-mono text-slate-300 tabular-nums shrink-0">
            <span className="inline-flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <strong className="text-white">{topCategories.length}</strong> Categories
            </span>
            <span className="inline-flex items-center gap-2">
              <Compass className="w-4 h-4 text-orange-400" />
              <strong className="text-white">{publishedCount}</strong> Listings
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {topCategories.map((cat) => {
            const subs = categories.filter((s) => s.enabled && s.parentId === cat.id);
            const count = listings.filter(
              (l) => l.status === 'published' && (l.categoryId === cat.id || l.subcategoryId === cat.id)
            ).length;

            return (
              <StaggerItem key={cat.id}>
                <div className="group h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-1 hover:border-blue-500/80 dark:hover:border-cyan-400/70 hover:shadow-xl hover:shadow-blue-950/10">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/70 border border-blue-100 dark:border-cyan-900/50 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <CategoryIcon name={cat.iconName} className="w-5 h-5 text-blue-700 dark:text-cyan-400" />
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        {count} {count === 1 ? 'listing' : 'listings'}
                      </span>
                    </div>

                    <Link to={`/categories/${cat.slug}`} className="block">
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-cyan-300 transition-colors">
                        {language === 'si' ? cat.nameSi : cat.nameEn}
                      </h2>
                    </Link>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {language === 'si' ? cat.descriptionSi : cat.descriptionEn}
                    </p>

                    {subs.length > 0 && (
                      <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
                        {subs.map((sub) => (
                          <Link
                            key={sub.id}
                            to={`/categories/${sub.slug}`}
                            className="block text-xs text-blue-700 dark:text-cyan-400 hover:underline"
                          >
                            {language === 'si' ? sub.nameSi : sub.nameEn}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    to={`/categories/${cat.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-cyan-400 group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>Explore category</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>

        <RevealSection className="mt-10">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Missing a category or building a new tool?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Submit your software, open-source project, or AI utility directly to FREETOOL.
              </p>
            </div>
            <Link
              to="/submit"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold shrink-0"
            >
              <span>{t('nav.submit')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </RevealSection>
      </div>
    </div>
  );
}
