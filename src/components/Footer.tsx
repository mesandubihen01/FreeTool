import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { BrandMark } from './BrandMark.tsx';

export function Footer() {
  const { branding, navigation, donations, language, t } = usePlatform();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

  const customLegalLinks = navigation.footerItems.filter((item) => item.enabled);
  const copyrightNote =
    language === 'si'
      ? navigation.footerNoteSi || t('footer.rights')
      : navigation.footerNoteEn || t('footer.rights');

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#060B17] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center">
              <BrandMark siteName={branding.siteName} logoUrl={branding.logoUrl} />
            </Link>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {language === 'si' ? branding.taglineSi : branding.taglineEn}
            </p>
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
                {t('action.installApp')}
              </button>
            )}
            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSModal(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <Download className="w-3.5 h-3.5" />
                Install on iOS
              </button>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
              {t('footer.platform')}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/explore" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">{t('nav.explore')}</Link></li>
              <li><Link to="/ai-tools" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">{t('nav.aiTools')}</Link></li>
              <li><Link to="/software" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">{t('nav.software')}</Link></li>
              <li><Link to="/apps" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">{t('nav.apps')}</Link></li>
              <li><Link to="/web-apps" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">{t('nav.webApps')}</Link></li>
              <li><Link to="/open-source" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">{t('nav.openSource')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
              {t('footer.community')}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/community" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">{t('nav.community')}</Link></li>
              <li><Link to="/developer" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">Developer Center</Link></li>
              <li><Link to="/submit" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">{t('nav.submit')}</Link></li>
              <li><Link to="/about" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">About FREETOOL</Link></li>
              <li><Link to="/contact" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">Contact</Link></li>
              <li>
                <Link to="/donate" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors">
                  {donations.enabled ? t('nav.donate') : 'Support Infrastructure'}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
              {t('footer.legal')}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              {customLegalLinks.map((item) => (
                <li key={item.id}>
                  <Link
                    to={item.path}
                    className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors"
                  >
                    {language === 'si' ? item.labelSi : item.labelEn}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>
            © {new Date().getFullYear()} {branding.siteName}. {copyrightNote}
          </p>
          <div className="flex items-center gap-4">
            {navigation.githubOrgUrl && (
              <a
                href={navigation.githubOrgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                GitHub
              </a>
            )}
            {navigation.contactEmail && (
              <a
                href={`mailto:${navigation.contactEmail}`}
                className="hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                {navigation.contactEmail}
              </a>
            )}
          </div>
        </div>
      </div>

      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Install FREETOOL on iPhone / iPad
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              1. Tap the <strong>Share</strong> button in the Safari toolbar.<br />
              2. Scroll down and select <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="mt-4 w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </footer>
  );
}
