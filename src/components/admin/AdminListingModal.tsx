import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { moveScreenshotItem } from '../../lib/media.ts';
import { generateSlug } from '../../lib/validation.ts';
import type { Category, Listing, ListingStatus, ListingType, PricingModel } from '../../types/index.ts';

interface AdminListingModalProps {
  open: boolean;
  initialListing?: Listing | null;
  defaultType: ListingType;
  categories: Category[];
  onClose: () => void;
  onSave: (payload: Partial<Listing> & { id: string }) => Promise<void>;
}

const PLATFORMS = ['Windows', 'macOS', 'Linux', 'Android', 'Web'];

export function AdminListingModal({
  open,
  initialListing,
  defaultType,
  categories,
  onClose,
  onSave,
}: AdminListingModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<ListingType>(defaultType);
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'office-productivity');
  const [pricingModel, setPricingModel] = useState<PricingModel>('completely_free');
  const [status, setStatus] = useState<ListingStatus>('published');
  const [shortDesc, setShortDesc] = useState('');
  const [shortDescSi, setShortDescSi] = useState('');
  const [longDesc, setLongDesc] = useState('');
  const [license, setLicense] = useState('MIT');
  const [latestVersion, setLatestVersion] = useState('1.0.0');
  const [changelog, setChangelog] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [officialUrl, setOfficialUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [previewVideoUrl, setPreviewVideoUrl] = useState('');
  const [previewGifUrl, setPreviewGifUrl] = useState('');
  const [fileSizeLabel, setFileSizeLabel] = useState('');
  const [checksumSha256, setChecksumSha256] = useState('');
  const [platforms, setPlatforms] = useState<string[]>(['Web']);
  const [tagsText, setTagsText] = useState('');
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [newScreenshot, setNewScreenshot] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSponsored, setIsSponsored] = useState(false);
  const [sponsorLabel, setSponsorLabel] = useState('Sponsored');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialListing) {
      setName(initialListing.name);
      setType(initialListing.type);
      setCategoryId(initialListing.categoryId);
      setPricingModel(initialListing.pricingModel);
      setStatus(initialListing.status);
      setShortDesc(initialListing.shortDesc);
      setShortDescSi(initialListing.shortDescSi || '');
      setLongDesc(initialListing.longDesc);
      setLicense(initialListing.license || 'MIT');
      setLatestVersion(initialListing.latestVersion || '1.0.0');
      setChangelog(initialListing.changelog || '');
      setDownloadUrl(initialListing.downloadUrl || '');
      setOfficialUrl(initialListing.officialUrl || '');
      setGithubUrl(initialListing.githubUrl || '');
      setDemoUrl(initialListing.demoUrl || '');
      setLogoUrl(initialListing.logoUrl || '');
      setCoverUrl(initialListing.coverUrl || '');
      setPreviewVideoUrl(initialListing.previewVideoUrl || '');
      setPreviewGifUrl(initialListing.previewGifUrl || '');
      setFileSizeLabel(initialListing.fileSizeLabel || '');
      setChecksumSha256(initialListing.checksumSha256 || '');
      setPlatforms(initialListing.platforms.length > 0 ? initialListing.platforms : ['Web']);
      setTagsText((initialListing.tags || []).join(', '));
      setScreenshots(initialListing.screenshots || []);
      setIsFeatured(Boolean(initialListing.isFeatured));
      setIsSponsored(Boolean(initialListing.isSponsored));
      setSponsorLabel(initialListing.sponsorLabel || 'Sponsored');
    } else {
      setName('');
      setType(defaultType);
      setCategoryId(categories[0]?.id || 'office-productivity');
      setPricingModel('completely_free');
      setStatus('published');
      setShortDesc('');
      setShortDescSi('');
      setLongDesc('');
      setLicense('MIT');
      setLatestVersion('1.0.0');
      setChangelog('');
      setDownloadUrl('');
      setOfficialUrl('');
      setGithubUrl('');
      setDemoUrl('');
      setLogoUrl('');
      setCoverUrl('/src/assets/images/showcase_open_source_1798549526025.jpg');
      setPreviewVideoUrl('');
      setPreviewGifUrl('');
      setFileSizeLabel('');
      setChecksumSha256('');
      setPlatforms(defaultType === 'web_app' ? ['Web'] : ['Windows', 'Android']);
      setTagsText('');
      setScreenshots([]);
      setIsFeatured(false);
      setIsSponsored(false);
      setSponsorLabel('Sponsored');
    }
    setNewScreenshot('');
  }, [open, initialListing, defaultType, categories]);

  if (!open) return null;

  const togglePlatform = (plat: string) => {
    setPlatforms((prev) =>
      prev.includes(plat) ? prev.filter((p) => p !== plat) : [...prev, plat]
    );
  };

  const addScreenshot = () => {
    const trimmed = newScreenshot.trim();
    if (!trimmed) return;
    setScreenshots((prev) => [...prev, trimmed]);
    setNewScreenshot('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shortDesc.trim()) return;
    setSaving(true);
    try {
      const id =
        initialListing?.id ||
        `${generateSlug(name.trim()) || 'listing'}-${Date.now().toString(36).slice(-4)}`;
      await onSave({
        id,
        slug: initialListing?.slug || id,
        name: name.trim(),
        type,
        categoryId,
        pricingModel,
        status,
        shortDesc: shortDesc.trim(),
        shortDescSi: shortDescSi.trim(),
        longDesc: longDesc.trim() || shortDesc.trim(),
        license: license.trim(),
        latestVersion: latestVersion.trim(),
        changelog: changelog.trim(),
        downloadUrl: downloadUrl.trim(),
        officialUrl: officialUrl.trim(),
        githubUrl: githubUrl.trim(),
        demoUrl: demoUrl.trim(),
        logoUrl: logoUrl.trim(),
        coverUrl: coverUrl.trim(),
        previewVideoUrl: previewVideoUrl.trim(),
        previewGifUrl: previewGifUrl.trim(),
        fileSizeLabel: fileSizeLabel.trim(),
        checksumSha256: checksumSha256.trim(),
        platforms: platforms.length > 0 ? platforms : ['Web'],
        tags: tagsText
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean),
        screenshots,
        isFeatured,
        isSponsored,
        sponsorLabel: isSponsored ? sponsorLabel.trim() || 'Sponsored' : '',
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-listing-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526]">
          <h2 id="admin-listing-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {initialListing ? `Edit Listing: ${initialListing.name}` : 'Publish New Listing'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Application or Tool Name"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ListingType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              >
                <option value="application">Application</option>
                <option value="ai_tool">AI Tool</option>
                <option value="software">Software</option>
                <option value="web_app">Web App</option>
                <option value="open_source">Open Source</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Pricing Model</label>
              <select
                value={pricingModel}
                onChange={(e) => setPricingModel(e.target.value as PricingModel)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              >
                <option value="completely_free">Completely Free</option>
                <option value="open_source">Open Source</option>
                <option value="freeware">Freeware</option>
                <option value="freemium">Freemium</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Visibility Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ListingStatus)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              >
                <option value="published">Published</option>
                <option value="hidden">Hidden</option>
                <option value="draft">Draft</option>
                <option value="flagged">Flagged</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Short Description (EN) *</label>
              <input
                type="text"
                required
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Short Description (SI)</label>
              <input
                type="text"
                value={shortDescSi}
                onChange={(e) => setShortDescSi(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Detailed Overview</label>
            <textarea
              rows={3}
              value={longDesc}
              onChange={(e) => setLongDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
          </div>

          <div>
            <span className="block font-semibold mb-1.5 text-slate-700 dark:text-slate-300">Supported Platforms</span>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((plat) => (
                <button
                  key={plat}
                  type="button"
                  onClick={() => togglePlatform(plat)}
                  className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                    platforms.includes(plat)
                      ? 'border-blue-600 bg-blue-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {plat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Latest Version</label>
              <input
                type="text"
                value={latestVersion}
                onChange={(e) => setLatestVersion(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">License</label>
              <input
                type="text"
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Tags (comma separated)</label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Download URL</label>
              <input
                type="url"
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Official Website URL</label>
              <input
                type="url"
                value={officialUrl}
                onChange={(e) => setOfficialUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">GitHub URL</label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Demo / Web App URL</label>
              <input
                type="url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Logo Image URL</label>
              <input
                type="text"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://... or /assets/..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Cover Thumbnail URL</label>
              <input
                type="text"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Preview Video URL (.mp4/.webm)</label>
              <input
                type="url"
                value={previewVideoUrl}
                onChange={(e) => setPreviewVideoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Preview GIF / WebP URL</label>
              <input
                type="url"
                value={previewGifUrl}
                onChange={(e) => setPreviewGifUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Package File Size</label>
              <input
                type="text"
                value={fileSizeLabel}
                onChange={(e) => setFileSizeLabel(e.target.value)}
                placeholder="e.g. 24.5 MB"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          {/* Screenshots Manager */}
          <div className="space-y-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Ordered Screenshots ({screenshots.length})
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newScreenshot}
                onChange={(e) => setNewScreenshot(e.target.value)}
                placeholder="Add screenshot image URL..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
              <button
                type="button"
                onClick={addScreenshot}
                className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {screenshots.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {screenshots.map((url, idx) => (
                  <li key={`${url}-${idx}`} className="flex items-center justify-between gap-2 text-[11px] bg-white dark:bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="truncate font-mono">{idx + 1}. {url}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        aria-label="Move screenshot up"
                        onClick={() => setScreenshots((prev) => moveScreenshotItem(prev, idx, 'up'))}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === screenshots.length - 1}
                        aria-label="Move screenshot down"
                        onClick={() => setScreenshots((prev) => moveScreenshotItem(prev, idx, 'down'))}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove screenshot"
                        onClick={() => setScreenshots((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-600 hover:text-rose-700 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">SHA-256 Checksum</label>
              <input
                type="text"
                value={checksumSha256}
                onChange={(e) => setChecksumSha256(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Version Changelog</label>
              <input
                type="text"
                value={changelog}
                onChange={(e) => setChangelog(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured Listing
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={isSponsored}
                onChange={(e) => setIsSponsored(e.target.checked)}
              />
              Sponsored Placement
            </label>
            {isSponsored && (
              <input
                type="text"
                value={sponsorLabel}
                onChange={(e) => setSponsorLabel(e.target.value)}
                placeholder="Sponsor label"
                className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
              />
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : initialListing ? 'Save Changes' : 'Create & Publish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
