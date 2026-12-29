import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AppWindow,
  ArrowRight,
  Compass,
  HeartHandshake,
  Layers,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import { ListingCard } from '../components/ListingCard.tsx';
import { AdSlot, SeoHead } from '../components/PlatformUI.tsx';
import { SmartSearchBar } from '../components/SmartSearchBar.tsx';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { RevealSection, StaggerGrid, StaggerItem } from '../components/MotionPrimitives.tsx';
import { defaultSearchAdapter } from '../lib/search.ts';
import { formatLocalizedNumber } from '../lib/i18n.ts';
import type { Listing } from '../types/index.ts';

const HeroScene3D = lazy(() => import('../components/HeroScene3D.tsx'));

const HERO_EASE = [0.22, 1, 0.36, 1] as const;

export function HomePage() {
  const { language, t, homepage, categories, listings, donations } = usePlatform();

  const enabledSections = [...homepage.sections]
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  const enabledCategories = categories.filter((c) => c.enabled && !c.parentId);
  const publishedListings = listings.filter((l) => l.status === 'published');

  const getItemsByType = (type: Listing['type'], max = 6) =>
    defaultSearchAdapter.search(publishedListings, {
      type,
      sortBy: 'latest',
      pageSize: max,
    }).items;

  const aiToolItems = getItemsByType('ai_tool', 6);
  const softwareItems = getItemsByType('software', 6);
  const openSourceItems = publishedListings
    .filter((l) => l.type === 'open_source' || l.pricingModel === 'open_source')
    .slice(0, 6);
  const webAppItems = getItemsByType('web_app', 6);
  const appItems = getItemsByType('application', 6);
  const featuredItems = defaultSearchAdapter.search(publishedListings, {
    featuredOnly: true,
    pageSize: 6,
  }).items;
  const trendingItems = defaultSearchAdapter.search(publishedListings, {
    sortBy: 'trending',
    pageSize: 6,
  }).items;
  const latestItems = defaultSearchAdapter.search(publishedListings, {
    sortBy: 'latest',
    pageSize: 6,
  }).items;

  const renderListingGridSection = (
    key: string,
    title: string,
    subtitle: string,
    items: Listing[],
    viewAllPath: string,
    maxItems: number,
    options?: { isAppsSection?: boolean; showInlineAd?: boolean }
  ) => (
    <section
      key={key}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      {options?.showInlineAd && (
        <div className="mb-10">
          <AdSlot placement="directory_inline" />
        </div>
      )}

      <RevealSection>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              {subtitle}
            </p>
          </div>
          <Link
            to={viewAllPath}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t('action.viewAll')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </RevealSection>

      {items.length === 0 ? (
        options?.isAppsSection ? (
          <RevealSection>
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#0D1526] p-10 sm:p-12 text-center space-y-4 shadow-sm">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 flex items-center justify-center text-blue-700 dark:text-cyan-400">
                <AppWindow className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  No applications yet. Be the first to publish an app on FREETOOL.
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Submit a desktop or mobile application with verified release notes and checksums.
                </p>
              </div>
              <div>
                <Link
                  to="/submit?type=application"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{t('apps.submitCta')}</span>
                </Link>
              </div>
            </div>
          </RevealSection>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No listings available in this section yet.
          </div>
        )
      ) : (
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.slice(0, maxItems).map((item) => (
            <StaggerItem key={item.id}>
              <ListingCard listing={item} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}
    </section>
  );

  return (
    <div>
      <SeoHead />

      {enabledSections.map((section) => {
        const title = language === 'si' ? section.titleSi : section.titleEn;
        const subtitle = language === 'si' ? section.subtitleSi : section.subtitleEn;

        if (section.type === 'hero') {
          return (
            <section
              key={section.id}
              className="relative overflow-hidden border-b border-slate-800 bg-[#040A17] text-white"
            >
              {/* Architectural precision grid & deep studio atmospheric illumination */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 ft-tech-grid opacity-75"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-44 -left-32 w-[34rem] h-[34rem] rounded-full bg-blue-700/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-44 -right-24 w-[30rem] h-[30rem] rounded-full bg-cyan-500/15 blur-3xl"
              />

              <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
                  {/* Left Column: Cinematic Headline, Value Statement, Dual CTAs */}
                  <div className="lg:col-span-7 space-y-6">
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, ease: HERO_EASE }}
                      className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                      <span>All-in-One AI &amp; Software Discovery Platform</span>
                    </motion.div>

                    <motion.h1
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.55, delay: 0.08, ease: HERO_EASE }}
                      className="font-display font-extrabold tracking-tight text-white leading-[1.06]"
                      style={{
                        fontSize: 'clamp(2.2rem, 4.3vw, 3.85rem)',
                        textWrap: 'balance',
                      }}
                    >
                      {title || t('hero.title')}
                    </motion.h1>

                    <motion.p
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.16, ease: HERO_EASE }}
                      className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed"
                    >
                      {subtitle || t('hero.subtitle')}
                    </motion.p>

                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.24, ease: HERO_EASE }}
                      className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 pt-1"
                    >
                      <Link
                        to="/explore"
                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:brightness-110 text-white text-sm font-bold shadow-lg shadow-blue-700/30 transition-all whitespace-nowrap"
                      >
                        <span>{t('hero.ctaPrimary')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <Link
                        to="/submit"
                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-slate-700 bg-slate-900/90 hover:border-orange-400 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                      >
                        <span>{t('hero.ctaSecondary')}</span>
                      </Link>
                    </motion.div>
                  </div>

                  {/* Right Column: Interactive Three.js Architectural Sculpture + Official Brand Showcase */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.6, delay: 0.15, ease: HERO_EASE }}
                    className="lg:col-span-5"
                  >
                    <div className="relative rounded-3xl border border-cyan-500/20 bg-[#071022] shadow-2xl shadow-black/60 overflow-hidden">
                      {/* Interactive 3D WebGL Canvas (No backdrop-filter overlays above canvas) */}
                      <div className="h-[250px] sm:h-[290px] w-full relative">
                        <Suspense
                          fallback={
                            <div className="w-full h-full flex items-center justify-center text-xs text-cyan-300/70 font-mono">
                              FREETOOL 3D CORE
                            </div>
                          }
                        >
                          <HeroScene3D />
                        </Suspense>
                      </div>

                      {/* Branded Official Emblem Footer Dock */}
                      <div className="border-t border-slate-800/90 bg-[#040B1A] p-3.5 flex items-center justify-between gap-4">
                        <img
                          src="/assets/aistudio/image_dfcc9604.png"
                          alt="FREETOOL — All-in-One Platform"
                          referrerPolicy="no-referrer"
                          className="h-12 sm:h-14 w-auto object-contain rounded-lg"
                        />
                        <div className="text-right text-[11px] font-mono text-slate-400 shrink-0">
                          <p className="text-cyan-400 font-semibold">VERIFIED DIRECTORY</p>
                          <p>EN · සිංහල</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Smart Search Console + Authentic Platform Directory Strip */}
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.52, delay: 0.3, ease: HERO_EASE }}
                  className="mt-10 rounded-2xl border border-slate-800 bg-[#0A1326] p-4 sm:p-5 shadow-xl shadow-black/40"
                >
                  <SmartSearchBar variant="hero" />

                  <div className="mt-4 pt-3.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="flex flex-wrap items-center gap-4 text-slate-300 font-medium">
                      <Link to="/ai-tools" className="hover:text-cyan-300 transition-colors">
                        AI Tools
                      </Link>
                      <span aria-hidden="true" className="text-slate-700">·</span>
                      <Link to="/software" className="hover:text-cyan-300 transition-colors">
                        Desktop Software
                      </Link>
                      <span aria-hidden="true" className="text-slate-700">·</span>
                      <Link to="/apps" className="hover:text-cyan-300 transition-colors">
                        Applications
                      </Link>
                      <span aria-hidden="true" className="text-slate-700">·</span>
                      <Link to="/web-apps" className="hover:text-cyan-300 transition-colors">
                        Web Apps
                      </Link>
                      <span aria-hidden="true" className="text-slate-700">·</span>
                      <Link to="/open-source" className="hover:text-cyan-300 transition-colors">
                        Open Source
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-slate-400 tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 text-cyan-400" />
                        <strong className="text-white">
                          {formatLocalizedNumber(publishedListings.length, language)}
                        </strong>{' '}
                        Published Tools
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-orange-400" />
                        <strong className="text-white">
                          {formatLocalizedNumber(enabledCategories.length, language)}
                        </strong>{' '}
                        Categories
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        SHA-256 + Quarantine
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>
            </section>
          );
        }

        if (section.type === 'categories') {
          return (
            <section
              key={section.id}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
            >
              <RevealSection>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
                  <div className="space-y-1.5">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                      {title || t('section.categories')}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {subtitle || t('section.categoriesSub')}
                    </p>
                  </div>
                  <Link
                    to="/categories"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
                  >
                    <span>{t('action.viewAll')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </RevealSection>

              <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {enabledCategories.slice(0, section.maxItems || 8).map((cat) => {
                  const catCount = publishedListings.filter((l) => l.categoryId === cat.id).length;
                  return (
                    <StaggerItem key={cat.id}>
                      <Link
                        to={`/categories/${cat.slug}`}
                        className="group block h-full p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] hover:border-blue-500 dark:hover:border-cyan-400 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-blue-950/10 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-cyan-900/50 flex items-center justify-center group-hover:scale-105 transition-transform">
                            <CategoryIcon name={cat.iconName} />
                          </div>
                          {catCount > 0 && (
                            <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                              {catCount}
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-cyan-400 truncate">
                          {language === 'si' ? cat.nameSi : cat.nameEn}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {language === 'si' ? cat.descriptionSi : cat.descriptionEn}
                        </p>
                      </Link>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            </section>
          );
        }

        if (section.type === 'ai_tools') {
          return renderListingGridSection(
            section.id,
            title,
            subtitle,
            aiToolItems,
            '/ai-tools',
            section.maxItems || 6
          );
        }

        if (section.type === 'software') {
          return renderListingGridSection(
            section.id,
            title,
            subtitle,
            softwareItems,
            '/software',
            section.maxItems || 6
          );
        }

        if (section.type === 'open_source') {
          return renderListingGridSection(
            section.id,
            title,
            subtitle,
            openSourceItems,
            '/open-source',
            section.maxItems || 6
          );
        }

        if (section.type === 'web_apps') {
          return renderListingGridSection(
            section.id,
            title,
            subtitle,
            webAppItems,
            '/web-apps',
            section.maxItems || 6
          );
        }

        if (section.type === 'apps') {
          return renderListingGridSection(
            section.id,
            title,
            subtitle,
            appItems,
            '/apps',
            section.maxItems || 6,
            { isAppsSection: true }
          );
        }

        if (section.type === 'trending') {
          return renderListingGridSection(
            section.id,
            title,
            subtitle,
            trendingItems,
            '/trending',
            section.maxItems || 6,
            { showInlineAd: true }
          );
        }

        if (section.type === 'latest') {
          return renderListingGridSection(
            section.id,
            title,
            subtitle,
            latestItems,
            '/latest',
            section.maxItems || 6
          );
        }

        if (section.type === 'featured') {
          return renderListingGridSection(
            section.id,
            title,
            subtitle,
            featuredItems,
            '/featured',
            section.maxItems || 6
          );
        }

        if (section.type === 'community') {
          return (
            <section
              key={section.id}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
            >
              <RevealSection>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-cyan-400">
                      <Users className="w-4 h-4" />
                      <span>Developer Community</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                      {title}
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                      {subtitle}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        to="/community"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 transition-opacity"
                      >
                        <span>Explore Community</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <Link
                        to="/developer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900"
                      >
                        <span>Developer Center</span>
                      </Link>
                    </div>
                  </div>

                  <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060B17] space-y-1.5">
                      <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Verified Checksums
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Compare SHA-256 hashes and inspect quarantine scan status before downloading.
                      </p>
                    </div>
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060B17] space-y-1.5">
                      <MessageSquare className="w-5 h-5 text-orange-500" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Peer Feedback
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Real community ratings, changelogs, and technical Q&amp;A threads.
                      </p>
                    </div>
                  </div>
                </div>
              </RevealSection>
            </section>
          );
        }

        if (section.type === 'promo') {
          return (
            <section
              key={section.id}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
            >
              <RevealSection>
                <div className="relative overflow-hidden rounded-2xl ft-tech-grid bg-[#071124] border border-cyan-500/20 p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl shadow-black/20">
                  <div className="space-y-2.5 max-w-2xl">
                    <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                      For Creators &amp; Maintainers
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                      {title || (language === 'si' ? homepage.promoTitleSi : homepage.promoTitleEn)}
                    </h2>
                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                      {subtitle || (language === 'si' ? homepage.promoDescSi : homepage.promoDescEn)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <Link
                      to={homepage.promoButtonUrl || '/submit'}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 text-sm font-bold transition-colors whitespace-nowrap shadow-md shadow-orange-500/20"
                    >
                      <span>{t('nav.submit')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </RevealSection>
            </section>
          );
        }

        if (section.type === 'donations') {
          return (
            <section
              key={section.id}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
            >
              <RevealSection>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="flex items-start gap-4 max-w-2xl">
                    <div className="w-11 h-11 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/60 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                      <HeartHandshake className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        {donations.enabled
                          ? language === 'si'
                            ? donations.titleSi
                            : donations.titleEn
                          : title}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {donations.enabled
                          ? language === 'si'
                            ? donations.messageSi
                            : donations.messageEn
                          : subtitle}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/donate"
                    className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-orange-500 hover:text-orange-600 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    {t('nav.donate')}
                  </Link>
                </div>
              </RevealSection>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
