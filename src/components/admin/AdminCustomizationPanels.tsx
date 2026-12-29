import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, Eye, Globe, HeartHandshake, Layout, Megaphone, Palette, RotateCcw, Save, Sliders } from 'lucide-react';
import { DEFAULT_TRANSLATIONS } from '../../lib/i18n.ts';
import type { SitePreviewDraft } from '../../context/PlatformContext.tsx';
import type {
  Advertisement,
  BrandingConfig,
  DonationConfig,
  HomepageConfig,
  Listing,
  NavigationConfig,
  SeoConfig,
} from '../../types/index.ts';

interface PreviewToolbarProps {
  onPreview: () => void;
  onPublish: () => void;
  onDiscard: () => void;
  isPreviewActive: boolean;
}

function PreviewToolbar({ onPreview, onPublish, onDiscard, isPreviewActive }: PreviewToolbarProps) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            onPreview();
            navigate('/');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-blue-600 text-blue-700 dark:text-cyan-400 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Preview Before Publish</span>
        </button>
        {isPreviewActive && (
          <button
            type="button"
            onClick={onDiscard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Discard Preview</span>
          </button>
        )}
      </div>

      <button
        type="submit"
        onClick={(e) => {
          if (e.currentTarget.form) return;
          onPublish();
        }}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
      >
        <Save className="w-3.5 h-3.5" />
        <span>Publish Live</span>
      </button>
    </div>
  );
}

export function AdminCustomizationOverview({
  isPreviewMode,
  onNavigateTab,
  onDiscardPreview,
}: {
  isPreviewMode: boolean;
  onNavigateTab: (tab: 'branding' | 'homepage_builder' | 'seo' | 'donations' | 'general_settings') => void;
  onDiscardPreview: () => void;
}) {
  const navigate = useNavigate();
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
            Website Customization Studio
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Customize branding, layout sections, navigation, banners, SEO metadata, and preview your draft live before publishing to Firestore.
          </p>
        </div>

        {isPreviewMode && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 rounded-xl bg-orange-500 text-slate-950 text-xs font-bold"
            >
              Open Live Preview
            </button>
            <button
              type="button"
              onClick={onDiscardPreview}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              Discard Draft
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        {[
          { tab: 'branding' as const, title: 'Branding & Colors', desc: 'Logo, favicon, tagline, Deep Navy/Blue/Cyan/Orange palette.' },
          { tab: 'homepage_builder' as const, title: 'Homepage Builder', desc: 'Enable, reorder, and customize all 12 homepage blocks.' },
          { tab: 'seo' as const, title: 'SEO & OpenGraph', desc: 'Global title, meta descriptions, OG card image, robots rules.' },
          { tab: 'donations' as const, title: 'Donations & Support', desc: 'Optional infrastructure support bank info & bilingual copy.' },
          { tab: 'general_settings' as const, title: 'Navigation, Footer & Theme', desc: 'Header/footer links, announcement bar, default theme, maintenance mode.' },
        ].map((card) => (
          <button
            key={card.tab}
            type="button"
            onClick={() => onNavigateTab(card.tab)}
            className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:border-blue-500 dark:hover:border-cyan-400 transition-colors space-y-1.5"
          >
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">{card.title}</p>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{card.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminBrandingPanel({
  draft,
  setDraft,
  isPreviewActive,
  onPreview,
  onDiscard,
  onSave,
}: {
  draft: BrandingConfig;
  setDraft: (d: BrandingConfig) => void;
  isPreviewActive: boolean;
  onPreview: (d: BrandingConfig) => void;
  onDiscard: () => void;
  onSave: () => Promise<void>;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void onSave();
      }}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-5 text-xs"
    >
      <div className="flex items-center gap-2">
        <Palette className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Branding, Logo, Favicon & Palette
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-semibold mb-1">Website Name</label>
          <input
            type="text"
            value={draft.siteName}
            onChange={(e) => setDraft({ ...draft, siteName: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Custom Logo URL (blank for vector brand mark)</label>
          <input
            type="text"
            value={draft.logoUrl}
            onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
            placeholder="/assets/aistudio/image_dfcc9604.png"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Favicon URL</label>
          <input
            type="text"
            value={draft.faviconUrl}
            onChange={(e) => setDraft({ ...draft, faviconUrl: e.target.value })}
            placeholder="/icon.svg"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Tagline (English)</label>
          <input
            type="text"
            value={draft.taglineEn}
            onChange={(e) => setDraft({ ...draft, taglineEn: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-semibold mb-1">Tagline (Sinhala)</label>
          <input
            type="text"
            value={draft.taglineSi}
            onChange={(e) => setDraft({ ...draft, taglineSi: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block font-semibold mb-1">Primary Brand Color</label>
          <input
            type="color"
            value={draft.primaryColor}
            onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Deep Navy Surface Color</label>
          <input
            type="color"
            value={draft.secondaryColor}
            onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Orange Accent Color</label>
          <input
            type="color"
            value={draft.accentColor}
            onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700"
          />
        </div>
      </div>

      <PreviewToolbar
        isPreviewActive={isPreviewActive}
        onPreview={() => onPreview(draft)}
        onDiscard={onDiscard}
        onPublish={() => void onSave()}
      />
    </form>
  );
}

export function AdminHomepageBuilderPanel({
  draft,
  setDraft,
  isPreviewActive,
  onPreview,
  onDiscard,
  onSave,
}: {
  draft: HomepageConfig;
  setDraft: (d: HomepageConfig) => void;
  isPreviewActive: boolean;
  onPreview: (d: HomepageConfig) => void;
  onDiscard: () => void;
  onSave: () => Promise<void>;
}) {
  const sorted = [...draft.sections].sort((a, b) => a.order - b.order);

  const moveSection = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const copy = [...sorted];
    const tmp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = tmp;
    setDraft({
      ...draft,
      sections: copy.map((s, idx) => ({ ...s, order: idx + 1 })),
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void onSave();
      }}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-5 text-xs"
    >
      <div className="flex items-center gap-2">
        <Layout className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Homepage Section Builder ({sorted.length} Sections)
        </h2>
      </div>

      <div className="space-y-3">
        {sorted.map((sec, idx) => (
          <div
            key={sec.id}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <input
                  type="checkbox"
                  checked={sec.enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: draft.sections.map((s) =>
                        s.id === sec.id ? { ...s, enabled: e.target.checked } : s
                      ),
                    })
                  }
                />
                <span>
                  #{idx + 1} · {sec.type.replace('_', ' ').toUpperCase()}
                </span>
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={12}
                  aria-label="Max items"
                  value={sec.maxItems}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: draft.sections.map((s) =>
                        s.id === sec.id ? { ...s, maxItems: Number(e.target.value) || 6 } : s
                      ),
                    })
                  }
                  className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  aria-label="Move section up"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  aria-label="Move section down"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={sec.titleEn}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: draft.sections.map((s) =>
                      s.id === sec.id ? { ...s, titleEn: e.target.value } : s
                    ),
                  })
                }
                placeholder="Heading (EN)"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={sec.titleSi}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: draft.sections.map((s) =>
                      s.id === sec.id ? { ...s, titleSi: e.target.value } : s
                    ),
                  })
                }
                placeholder="Heading (SI)"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
        ))}
      </div>

      <PreviewToolbar
        isPreviewActive={isPreviewActive}
        onPreview={() => onPreview(draft)}
        onDiscard={onDiscard}
        onPublish={() => void onSave()}
      />
    </form>
  );
}

export function AdminAdsAndSponsoredPanel({
  mode,
  advertisements,
  listings,
  onSaveAd,
  onDeleteAd,
  onToggleListingFlag,
  onUpdateSponsorLabel,
}: {
  mode: 'advertisements' | 'sponsored';
  advertisements: Advertisement[];
  listings: Listing[];
  onSaveAd: (ad: Partial<Advertisement> & { id: string }) => Promise<void>;
  onDeleteAd: (ad: Advertisement) => void;
  onToggleListingFlag: (id: string, field: 'isFeatured' | 'isSponsored', value: boolean) => Promise<void>;
  onUpdateSponsorLabel: (id: string, label: string) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [placement, setPlacement] = useState<Advertisement['placement']>('directory_inline');

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !sponsorName.trim() || !targetUrl.trim()) return;
    await onSaveAd({
      id: `ad_${Date.now().toString(36)}`,
      title: title.trim(),
      sponsorName: sponsorName.trim(),
      targetUrl: targetUrl.trim(),
      placement,
      enabled: true,
    });
    setTitle('');
    setSponsorName('');
    setTargetUrl('');
  };

  if (mode === 'sponsored') {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4 text-xs">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Sponsored Placements Manager
        </h2>
        <p className="text-slate-500">
          Sponsored tools are always labelled transparently on listing cards and detail pages.
        </p>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {listings.map((item) => (
            <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{item.name}</p>
                <p className="text-slate-500">
                  {item.type} · Label: {item.sponsorLabel || 'Sponsored'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onToggleListingFlag(item.id, 'isSponsored', !item.isSponsored)}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    item.isSponsored
                      ? 'bg-orange-500 text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.isSponsored ? 'Sponsored Active' : 'Enable Sponsored'}
                </button>
                {item.isSponsored && (
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateSponsorLabel(
                        item.id,
                        item.sponsorLabel === 'Partner Pick' ? 'Sponsored' : 'Partner Pick'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    Cycle Label
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-xs">
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4"
      >
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-orange-500" />
          Advertisements & Banners
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Campaign headline"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
          <input
            type="text"
            required
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            placeholder="Sponsor organization name"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
          <input
            type="url"
            required
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://partner.example.com"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
          <select
            value={placement}
            onChange={(e) => setPlacement(e.target.value as Advertisement['placement'])}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          >
            <option value="directory_inline">Directory & Homepage Inline</option>
            <option value="hero_banner">Hero Banner</option>
            <option value="sidebar">Sidebar</option>
            <option value="footer">Footer</option>
          </select>
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-blue-700 text-white font-semibold">
          Create Campaign
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-3">
        <h3 className="font-display text-base font-bold">Configured Campaigns ({advertisements.length})</h3>
        {advertisements.length === 0 ? (
          <p className="text-slate-500">No advertisement placements configured.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {advertisements.map((ad) => (
              <div key={ad.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{ad.title}</p>
                  <p className="text-slate-500">
                    {ad.sponsorName} · {ad.placement} · {ad.enabled ? 'Active' : 'Paused'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void onSaveAd({ ...ad, enabled: !ad.enabled })}
                    className="text-blue-600 dark:text-cyan-400 font-semibold hover:underline"
                  >
                    {ad.enabled ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAd(ad)}
                    className="text-rose-600 font-semibold hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminDonationsAndSeoPanel({
  mode,
  donDraft,
  setDonDraft,
  seoDraft,
  setSeoDraft,
  previewDraft,
  onPreview,
  onDiscard,
  onSaveDonations,
  onSaveSeo,
}: {
  mode: 'donations' | 'seo';
  donDraft: DonationConfig;
  setDonDraft: (d: DonationConfig) => void;
  seoDraft: SeoConfig;
  setSeoDraft: (s: SeoConfig) => void;
  previewDraft: SitePreviewDraft | null;
  onPreview: <K extends keyof SitePreviewDraft>(key: K, val: SitePreviewDraft[K]) => void;
  onDiscard: () => void;
  onSaveDonations: () => Promise<void>;
  onSaveSeo: () => Promise<void>;
}) {
  if (mode === 'donations') {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void onSaveDonations();
        }}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4 text-xs"
      >
        <div className="flex items-center gap-2">
          <HeartHandshake className="w-5 h-5 text-orange-500" />
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Donations & Infrastructure Support
          </h2>
        </div>

        <label className="flex items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={donDraft.enabled}
            onChange={(e) => setDonDraft({ ...donDraft, enabled: e.target.checked })}
          />
          Enable Public Donation / Bank Details Section
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={donDraft.titleEn}
            onChange={(e) => setDonDraft({ ...donDraft, titleEn: e.target.value })}
            placeholder="Heading (EN)"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
          <input
            type="text"
            value={donDraft.titleSi}
            onChange={(e) => setDonDraft({ ...donDraft, titleSi: e.target.value })}
            placeholder="Heading (SI)"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
          <input
            type="text"
            value={donDraft.bankName}
            onChange={(e) => setDonDraft({ ...donDraft, bankName: e.target.value })}
            placeholder="Bank Name"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
          <input
            type="text"
            value={donDraft.accountHolder}
            onChange={(e) => setDonDraft({ ...donDraft, accountHolder: e.target.value })}
            placeholder="Account Holder Name"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
          <input
            type="text"
            value={donDraft.accountNumber}
            onChange={(e) => setDonDraft({ ...donDraft, accountNumber: e.target.value })}
            placeholder="Account Number"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
          />
          <input
            type="text"
            value={donDraft.branch}
            onChange={(e) => setDonDraft({ ...donDraft, branch: e.target.value })}
            placeholder="Branch"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>

        <textarea
          rows={3}
          value={donDraft.transferInstructions}
          onChange={(e) => setDonDraft({ ...donDraft, transferInstructions: e.target.value })}
          placeholder="Transfer instructions..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
        />

        <PreviewToolbar
          isPreviewActive={Boolean(previewDraft?.donations)}
          onPreview={() => onPreview('donations', donDraft)}
          onDiscard={onDiscard}
          onPublish={() => void onSaveDonations()}
        />
      </form>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void onSaveSeo();
      }}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4 text-xs"
    >
      <div className="flex items-center gap-2">
        <Globe className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          SEO, OpenGraph & Indexing Settings
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block font-semibold mb-1">Global Site Title</label>
          <input
            type="text"
            value={seoDraft.globalTitle}
            onChange={(e) => setSeoDraft({ ...seoDraft, globalTitle: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Meta Description</label>
          <textarea
            rows={2}
            value={seoDraft.metaDescription}
            onChange={(e) => setSeoDraft({ ...seoDraft, metaDescription: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">OG Share Image URL</label>
            <input
              type="text"
              value={seoDraft.ogImageUrl}
              onChange={(e) => setSeoDraft({ ...seoDraft, ogImageUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Canonical Base URL</label>
            <input
              type="url"
              value={seoDraft.canonicalBaseUrl}
              onChange={(e) => setSeoDraft({ ...seoDraft, canonicalBaseUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={seoDraft.robotsAllow}
              onChange={(e) => setSeoDraft({ ...seoDraft, robotsAllow: e.target.checked })}
            />
            Allow Search Engine Indexing (index, follow)
          </label>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={seoDraft.sitemapEnabled}
              onChange={(e) => setSeoDraft({ ...seoDraft, sitemapEnabled: e.target.checked })}
            />
            Serve Dynamic /sitemap.xml
          </label>
        </div>
      </div>

      <PreviewToolbar
        isPreviewActive={Boolean(previewDraft?.seo)}
        onPreview={() => onPreview('seo', seoDraft)}
        onDiscard={onDiscard}
        onPublish={() => void onSaveSeo()}
      />
    </form>
  );
}

export function AdminLanguagesAndGeneralPanel({
  mode,
  brandDraft,
  setBrandDraft,
  navDraft,
  setNavDraft,
  customTranslations,
  previewDraft,
  onPreview,
  onDiscard,
  onSaveTranslations,
  onSaveGeneral,
}: {
  mode: 'languages' | 'general_settings';
  brandDraft: BrandingConfig;
  setBrandDraft: (b: BrandingConfig) => void;
  navDraft: NavigationConfig;
  setNavDraft: (n: NavigationConfig) => void;
  customTranslations: { en: Record<string, string>; si: Record<string, string> };
  previewDraft: SitePreviewDraft | null;
  onPreview: <K extends keyof SitePreviewDraft>(key: K, val: SitePreviewDraft[K]) => void;
  onDiscard: () => void;
  onSaveTranslations: (en: Record<string, string>, si: Record<string, string>) => Promise<void>;
  onSaveGeneral: () => Promise<void>;
}) {
  const keys = Object.keys(DEFAULT_TRANSLATIONS.en);
  const [selectedKey, setSelectedKey] = useState(keys[0] || 'hero.title');
  const [enVal, setEnVal] = useState(
    customTranslations.en[selectedKey] || DEFAULT_TRANSLATIONS.en[selectedKey] || ''
  );
  const [siVal, setSiVal] = useState(
    customTranslations.si[selectedKey] || DEFAULT_TRANSLATIONS.si[selectedKey] || ''
  );

  if (mode === 'languages') {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-5 text-xs">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Language Settings & Bilingual Translation Overrides
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Default Public Language</label>
            <select
              value={brandDraft.defaultLanguage}
              onChange={(e) =>
                setBrandDraft({ ...brandDraft, defaultLanguage: e.target.value as 'en' | 'si' })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            >
              <option value="en">English (EN)</option>
              <option value="si">Sinhala (සිංහල)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Select Translation Key</label>
            <select
              value={selectedKey}
              onChange={(e) => {
                const k = e.target.value;
                setSelectedKey(k);
                setEnVal(customTranslations.en[k] || DEFAULT_TRANSLATIONS.en[k] || '');
                setSiVal(customTranslations.si[k] || DEFAULT_TRANSLATIONS.si[k] || '');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
            >
              {keys.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">English Copy</label>
            <textarea
              rows={3}
              value={enVal}
              onChange={(e) => setEnVal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Sinhala Copy (සිංහල)</label>
            <textarea
              rows={3}
              value={siVal}
              onChange={(e) => setSiVal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            void onSaveTranslations(
              { ...customTranslations.en, [selectedKey]: enVal },
              { ...customTranslations.si, [selectedKey]: siVal }
            )
          }
          className="px-5 py-2.5 rounded-xl bg-blue-700 text-white font-semibold hover:bg-blue-600"
        >
          Save Translation Override
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void onSaveGeneral();
      }}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-6 text-xs"
    >
      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
        General Settings, Navigation, Footer & Maintenance
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-semibold mb-1">Default Theme Preference</label>
          <select
            value={brandDraft.defaultTheme}
            onChange={(e) =>
              setBrandDraft({ ...brandDraft, defaultTheme: e.target.value as 'light' | 'dark' | 'system' })
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          >
            <option value="system">System Default</option>
            <option value="light">Light Mode</option>
            <option value="dark">Dark Mode</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold mb-1">Public Support Email</label>
          <input
            type="email"
            value={navDraft.contactEmail}
            onChange={(e) => setNavDraft({ ...navDraft, contactEmail: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>
      </div>

      {/* Announcement Bar */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 space-y-3">
        <label className="flex items-center gap-2 font-bold">
          <input
            type="checkbox"
            checked={brandDraft.announcementEnabled}
            onChange={(e) => setBrandDraft({ ...brandDraft, announcementEnabled: e.target.checked })}
          />
          Show Top Announcement Banner
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={brandDraft.announcementTextEn}
            onChange={(e) => setBrandDraft({ ...brandDraft, announcementTextEn: e.target.value })}
            placeholder="Announcement Text (EN)"
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <input
            type="text"
            value={brandDraft.announcementLink}
            onChange={(e) => setBrandDraft({ ...brandDraft, announcementLink: e.target.value })}
            placeholder="/explore"
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
      </div>

      {/* Header Navigation Items */}
      <div className="space-y-2.5">
        <h3 className="font-bold text-slate-900 dark:text-white">Header Navigation Items</h3>
        {navDraft.headerItems.map((item) => (
          <div key={item.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
            <input
              type="text"
              value={item.labelEn}
              onChange={(e) =>
                setNavDraft({
                  ...navDraft,
                  headerItems: navDraft.headerItems.map((n) =>
                    n.id === item.id ? { ...n, labelEn: e.target.value } : n
                  ),
                })
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
            <input
              type="text"
              value={item.labelSi}
              onChange={(e) =>
                setNavDraft({
                  ...navDraft,
                  headerItems: navDraft.headerItems.map((n) =>
                    n.id === item.id ? { ...n, labelSi: e.target.value } : n
                  ),
                })
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
            <input
              type="text"
              value={item.path}
              onChange={(e) =>
                setNavDraft({
                  ...navDraft,
                  headerItems: navDraft.headerItems.map((n) =>
                    n.id === item.id ? { ...n, path: e.target.value } : n
                  ),
                })
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
            />
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={item.enabled}
                onChange={(e) =>
                  setNavDraft({
                    ...navDraft,
                    headerItems: navDraft.headerItems.map((n) =>
                      n.id === item.id ? { ...n, enabled: e.target.checked } : n
                    ),
                  })
                }
              />
              Visible
            </label>
          </div>
        ))}
      </div>

      {/* Footer Note & Maintenance Mode */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-semibold mb-1">Footer Copyright Text (EN)</label>
          <input
            type="text"
            value={navDraft.footerNoteEn || ''}
            onChange={(e) => setNavDraft({ ...navDraft, footerNoteEn: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">GitHub Org URL</label>
          <input
            type="url"
            value={navDraft.githubOrgUrl}
            onChange={(e) => setNavDraft({ ...navDraft, githubOrgUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
        </div>
      </div>

      <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
        <label className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
          <input
            type="checkbox"
            checked={brandDraft.maintenanceMode}
            onChange={(e) => setBrandDraft({ ...brandDraft, maintenanceMode: e.target.checked })}
          />
          Enable Public Maintenance Mode (Administrators retain access)
        </label>
        <input
          type="text"
          value={brandDraft.maintenanceMessageEn}
          onChange={(e) => setBrandDraft({ ...brandDraft, maintenanceMessageEn: e.target.value })}
          className="w-full px-3 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-950"
        />
      </div>

      <PreviewToolbar
        isPreviewActive={Boolean(previewDraft?.branding || previewDraft?.navigation)}
        onPreview={() => {
          onPreview('branding', brandDraft);
          onPreview('navigation', navDraft);
        }}
        onDiscard={onDiscard}
        onPublish={() => void onSaveGeneral()}
      />
    </form>
  );
}
