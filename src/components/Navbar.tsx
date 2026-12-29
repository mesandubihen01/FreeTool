import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, Globe, LayoutDashboard, Menu, Moon, Sun, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { registerConsecutiveClick, type ClickTrackerState } from '../lib/adminClickGate.ts';
import { BrandMark } from './BrandMark.tsx';

export function Navbar() {
  const {
    user,
    branding,
    navigation,
    language,
    setLanguage,
    resolvedTheme,
    setTheme,
    t,
    setSecretModalOpen,
    isPreviewMode,
    discardPreview,
  } = usePlatform();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const clickTrackerRef = useRef<ClickTrackerState>({ timestamps: [] });

  const handleBrandClick = () => {
    const res = registerConsecutiveClick(clickTrackerRef.current, Date.now());
    clickTrackerRef.current = res.nextState;
    if (res.triggered) {
      setSecretModalOpen(true);
    }
  };

  const toggleQuickTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const headerLinks = navigation.headerItems.filter((item) => item.enabled).slice(0, 5);

  return (
    <>
      {isPreviewMode && (
        <div className="bg-orange-600 text-white text-xs py-2 px-4 flex flex-wrap items-center justify-center gap-4 border-b border-orange-700">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Eye className="w-3.5 h-3.5" />
            Previewing Unsaved Customization Draft (Not Yet Published)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-2.5 py-1 rounded bg-white text-orange-700 font-semibold hover:bg-orange-50"
            >
              Return to Admin Studio
            </button>
            <button
              type="button"
              onClick={discardPreview}
              className="px-2.5 py-1 rounded border border-white/50 hover:bg-orange-700 font-medium"
            >
              Discard Draft
            </button>
          </div>
        </div>
      )}

      {branding.announcementEnabled && branding.announcementTextEn && (
        <div className="bg-[#0B1221] text-slate-200 text-xs py-2 px-4 text-center border-b border-slate-800">
          <Link
            to={branding.announcementLink || '/explore'}
            className="hover:text-cyan-300 transition-colors inline-flex items-center gap-2 font-medium"
          >
            <span>
              {language === 'si' ? branding.announcementTextSi : branding.announcementTextEn}
            </span>
          </Link>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#060B17]/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Mark (5 consecutive clicks open Secret Admin Access without breaking single-click home link) */}
          <Link
            to="/"
            onClick={handleBrandClick}
            className="flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg py-1"
          >
            <BrandMark siteName={branding.siteName} logoUrl={branding.logoUrl} />
          </Link>

          {/* Zone 2: Concise Primary Navigation (Public only — zero Admin links) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {headerLinks.map((item) => {
              const active = location.pathname === item.path;
              const label = language === 'si' ? item.labelSi : item.labelEn;
              return item.external ? (
                <a
                  key={item.id}
                  href={item.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {label}
                </a>
              ) : (
                <Link
                  key={item.id}
                  to={item.path}
                  className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    active
                      ? 'text-blue-700 dark:text-cyan-400 border-blue-700 dark:border-cyan-400 font-semibold'
                      : 'border-transparent hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Compact Language/Theme Controls + Single Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'si' : 'en')}
              aria-label="Switch language"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
              <span>{language === 'en' ? 'EN' : 'සිං'}</span>
            </button>

            <button
              type="button"
              onClick={toggleQuickTheme}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="hidden sm:inline-flex p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <Link
              to={user ? '/dashboard' : '/auth'}
              className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-700 hover:bg-blue-600 text-white shadow-sm shadow-blue-700/20 transition-all whitespace-nowrap shrink-0"
            >
              {user ? t('nav.dashboard') : t('nav.signIn')}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer (Public only — zero Admin links) */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#060B17] px-4 py-4 space-y-4">
            <nav className="flex flex-col gap-1.5" aria-label="Mobile navigation">
              {headerLinks.map((item) => (
                <Link
                  key={item.id}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  {language === 'si' ? item.labelSi : item.labelEn}
                </Link>
              ))}
              <Link
                to="/apps"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                {t('nav.apps')}
              </Link>
              <Link
                to="/web-apps"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                {t('nav.webApps')}
              </Link>
              <Link
                to="/categories"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                {t('nav.categories')}
              </Link>
              <Link
                to="/submit"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-semibold text-blue-700 dark:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                {t('nav.submit')}
              </Link>
            </nav>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md ${
                    language === 'en'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('si')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md ${
                    language === 'si'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  සිංහල
                </button>
              </div>

              <button
                type="button"
                onClick={toggleQuickTheme}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium inline-flex items-center gap-1.5"
              >
                {resolvedTheme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{resolvedTheme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={install}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  {t('action.installApp')}
                </button>
              )}
              <Link
                to={user ? '/dashboard' : '/auth'}
                onClick={() => setMobileOpen(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-700 text-white text-sm font-semibold text-center inline-flex items-center justify-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4" />
                {user ? t('nav.dashboard') : t('nav.signIn')}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Secondary Quick-Directory Strip (Desktop) */}
      <div className="hidden md:block border-b border-slate-200/70 dark:border-slate-800/70 bg-slate-50/90 dark:bg-[#0B1221]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-6">
            <Link to="/categories" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t('nav.categories')}
            </Link>
            <Link to="/apps" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t('nav.apps')}
            </Link>
            <Link to="/web-apps" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t('nav.webApps')}
            </Link>
            <Link to="/trending" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t('nav.trending')}
            </Link>
            <Link to="/latest" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t('nav.latest')}
            </Link>
          </div>

          <Link
            to="/submit"
            className="text-orange-600 dark:text-orange-400 font-semibold hover:underline whitespace-nowrap"
          >
            {t('nav.submit')}
          </Link>
        </div>
      </div>
    </>
  );
}
