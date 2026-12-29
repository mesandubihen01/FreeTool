import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UploadCloud, XCircle, ShieldAlert, ArrowUp, ArrowDown, Plus, Trash2 } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, type UploadTask } from 'firebase/storage';
import { usePlatform } from '../context/PlatformContext.tsx';
import { db, handleFirestoreError, OperationType, storage } from '../lib/firebase.ts';
import { moveScreenshotItem } from '../lib/media.ts';
import {
  generateSlug,
  listingSubmissionSchema,
  validateReleaseUploadFile,
} from '../lib/validation.ts';
import { SeoHead } from '../components/PlatformUI.tsx';
import type { ListingType, ScanState } from '../types/index.ts';
import type { z } from 'zod';

type SubmissionFormValues = z.infer<typeof listingSubmissionSchema>;

const PLATFORM_OPTIONS = ['Windows', 'macOS', 'Linux', 'Android', 'Web'];
const VALID_TYPES: ListingType[] = ['ai_tool', 'software', 'application', 'web_app', 'open_source'];

export function SubmitListingPage({ defaultType = 'ai_tool' }: { defaultType?: ListingType }) {
  const { user, publicProfile, categories, branding, refreshCatalog, notifyToast, t } =
    usePlatform();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paramType = searchParams.get('type') as ListingType | null;
  const resolvedDefaultType =
    paramType && VALID_TYPES.includes(paramType) ? paramType : defaultType;

  const [tagsInput, setTagsInput] = useState('');
  const [featuresInput, setFeaturesInput] = useState('');
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [screenshotInput, setScreenshotInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Release file upload & quarantine state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [computedHash, setComputedHash] = useState('');
  const [scanResultInfo, setScanResultInfo] = useState<{
    scanState: ScanState;
    details: string;
  } | null>(null);
  const uploadTaskRef = useRef<UploadTask | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SubmissionFormValues>({
    resolver: zodResolver(listingSubmissionSchema),
    defaultValues: {
      type: resolvedDefaultType,
      name: '',
      shortDesc: '',
      longDesc: '',
      categoryId: categories[0]?.id || 'ai-chatbots',
      tags: [],
      platforms: ['Web'],
      pricingModel: 'completely_free',
      license: 'MIT',
      officialUrl: '',
      githubUrl: '',
      docsUrl: '',
      demoUrl: '',
      downloadUrl: '',
      latestVersion: '1.0.0',
      checksumSha256: '',
      rightConfirmed: true as unknown as true,
    },
  });

  const watchedPlatforms = watch('platforms') || [];
  const watchedType = watch('type');

  const togglePlatform = (plat: string) => {
    const next = watchedPlatforms.includes(plat)
      ? watchedPlatforms.filter((p) => p !== plat)
      : [...watchedPlatforms, plat];
    setValue('platforms', next, { shouldValidate: true });
  };

  const handleFilePicked = async (file: File | null) => {
    setFileError('');
    setScanResultInfo(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validation = validateReleaseUploadFile(
      file.name,
      file.size,
      branding.maxUploadMb || 100
    );
    if (!validation.valid) {
      setFileError(validation.error || 'Invalid file.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    try {
      const buf = await file.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      setComputedHash(hex);
      setValue('checksumSha256', hex);
    } catch {
      // ignore hash failure
    }
  };

  const cancelUpload = () => {
    if (uploadTaskRef.current) {
      uploadTaskRef.current.cancel();
      uploadTaskRef.current = null;
      setUploadProgress(0);
      notifyToast('File upload cancelled.', 'info');
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <SeoHead title={t('submit.title')} noIndex />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Sign in required to publish
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          FREETOOL verifies contributor identities before publishing tools, software, or releases.
        </p>
        <Link
          to="/auth"
          className="inline-block px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
        >
          Sign In to Continue
        </Link>
      </div>
    );
  }

  const onSubmit = async (values: SubmissionFormValues) => {
    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 10);
      const features = featuresInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12);

      // 1. Server-side spam, URL, and cybersecurity screening
      const screenRes = await fetch('/api/security/screen-submission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name,
          shortDesc: values.shortDesc,
          longDesc: values.longDesc,
          urls: [
            values.officialUrl,
            values.githubUrl,
            values.docsUrl,
            values.demoUrl,
            values.downloadUrl,
          ],
        }),
      });
      const screening = (await screenRes.json()) as { flagged: boolean; reasons: string[] };

      const listingId = `${generateSlug(values.name)}-${Date.now().toString(36).slice(-4)}`;
      const slug = listingId;
      const listingStatus = screening.flagged ? 'flagged' : 'published';

      const listingDoc = {
        id: listingId,
        slug,
        type: values.type,
        name: values.name,
        shortDesc: values.shortDesc,
        shortDescSi: values.shortDescSi || '',
        longDesc: values.longDesc,
        longDescSi: values.longDescSi || '',
        categoryId: values.categoryId,
        subcategoryId: values.subcategoryId || '',
        tags,
        platforms: values.platforms,
        pricingModel: values.pricingModel,
        license: values.license || '',
        ownerId: user.uid,
        ownerUsername: publicProfile?.username || user.uid.slice(0, 8),
        ownerName: publicProfile?.displayName || user.displayName || 'Developer',
        logoUrl: values.logoUrl || '',
        coverUrl: values.coverUrl || '/src/assets/images/showcase_open_source_1798549526025.jpg',
        screenshots,
        previewVideoUrl: values.previewVideoUrl || '',
        previewGifUrl: values.previewGifUrl || '',
        features,
        officialUrl: values.officialUrl || '',
        githubUrl: values.githubUrl || '',
        docsUrl: values.docsUrl || '',
        demoUrl: values.demoUrl || '',
        downloadUrl: values.downloadUrl || '',
        latestVersion: values.latestVersion || '1.0.0',
        fileSizeLabel: values.fileSizeLabel || '',
        checksumSha256: values.checksumSha256 || computedHash || '',
        systemRequirements: values.systemRequirements || '',
        installInstructions: values.installInstructions || '',
        changelog: values.changelog || '',
        status: listingStatus,
        moderationNote: screening.flagged ? screening.reasons.join('; ').slice(0, 480) : '',
        isFeatured: false,
        isSponsored: false,
        viewCount: 0,
        downloadCount: 0,
        ratingAvg: 0,
        ratingCount: 0,
        favoriteCount: 0,
        likeCount: 0,
        rightConfirmed: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'listings', listingId), listingDoc);

      // 2. If a downloadable package file was attached, upload to Quarantine path & record metadata
      if (selectedFile) {
        const validation = validateReleaseUploadFile(
          selectedFile.name,
          selectedFile.size,
          branding.maxUploadMb || 100
        );
        if (validation.valid) {
          const storagePath = `quarantine/${user.uid}/${listingId}/${validation.safeName}`;
          const storageRef = ref(storage, storagePath);
          const task = uploadBytesResumable(storageRef, selectedFile);
          uploadTaskRef.current = task;

          await new Promise<void>((resolve, reject) => {
            task.on(
              'state_changed',
              (snap) => {
                setUploadProgress(
                  Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
                );
              },
              (err) => reject(err),
              () => resolve()
            );
          });

          const fileId = `file_${Date.now().toString(36)}`;
          const scanResp = await fetch('/api/security/scan-file', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileName: validation.safeName,
              sizeBytes: selectedFile.size,
              sha256: computedHash,
            }),
          });
          const scanJson = (await scanResp.json()) as {
            scanState: ScanState;
            provider: string;
            details: string;
          };
          setScanResultInfo({ scanState: scanJson.scanState, details: scanJson.details });

          await setDoc(doc(db, 'uploadedFiles', fileId), {
            id: fileId,
            ownerId: user.uid,
            listingId,
            releaseId: 'rel_initial',
            fileName: validation.safeName,
            mimeType: selectedFile.type || 'application/octet-stream',
            sizeBytes: selectedFile.size,
            storagePath,
            checksumSha256: computedHash,
            scanState: 'quarantined',
            scanDetails: scanJson.details.slice(0, 480),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          await setDoc(doc(db, 'listings', listingId, 'releases', 'rel_initial'), {
            id: 'rel_initial',
            ownerId: user.uid,
            version: values.latestVersion || '1.0.0',
            notes: values.changelog || 'Initial release package',
            platform: values.platforms[0] || 'Windows',
            downloadMethod: 'hosted',
            fileName: validation.safeName,
            fileSizeBytes: selectedFile.size,
            checksumSha256: computedHash,
            scanState: 'quarantined',
            scanProvider: scanJson.provider,
            createdAt: serverTimestamp(),
          });
        }
      }

      await refreshCatalog();

      if (screening.flagged) {
        notifyToast(
          'Submission saved in flagged state for moderator review due to policy screening.',
          'info'
        );
        navigate('/dashboard');
      } else {
        notifyToast('Listing published successfully.', 'success');
        navigate(`/tool/${slug}`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'listings');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SeoHead title={t('submit.title')} noIndex />

      <div className="space-y-1.5">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          {t('submit.title')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {t('submit.subtitle')}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sub-type" className="block text-xs font-semibold mb-1.5">
              Submission Type
            </label>
            <select
              id="sub-type"
              {...register('type')}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            >
              <option value="ai_tool">AI Tool</option>
              <option value="software">Desktop Software</option>
              <option value="application">Mobile / Desktop Application</option>
              <option value="web_app">Web Application</option>
              <option value="open_source">Open-Source Project</option>
            </select>
          </div>

          <div>
            <label htmlFor="sub-category" className="block text-xs font-semibold mb-1.5">
              Category
            </label>
            <select
              id="sub-category"
              {...register('categoryId')}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            >
              {categories
                .filter((c) => c.enabled)
                .map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nameEn}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sub-name" className="block text-xs font-semibold mb-1.5">
              Tool / Project Name *
            </label>
            <input
              id="sub-name"
              type="text"
              {...register('name')}
              placeholder="e.g. VectorForge Studio"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="sub-pricing" className="block text-xs font-semibold mb-1.5">
              Pricing Model *
            </label>
            <select
              id="sub-pricing"
              {...register('pricingModel')}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            >
              <option value="completely_free">Completely Free</option>
              <option value="open_source">Open Source</option>
              <option value="freeware">Freeware</option>
              <option value="freemium">Freemium</option>
              <option value="paid">Paid</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="sub-short" className="block text-xs font-semibold mb-1.5">
            Short Summary (English) *
          </label>
          <input
            id="sub-short"
            type="text"
            {...register('shortDesc')}
            placeholder="Concise 1-sentence summary of what this tool solves"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
          {errors.shortDesc && (
            <p className="mt-1 text-xs text-rose-600">{errors.shortDesc.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="sub-short-si" className="block text-xs font-semibold mb-1.5">
            Short Summary (Sinhala — optional)
          </label>
          <input
            id="sub-short-si"
            type="text"
            {...register('shortDescSi')}
            placeholder="සිංහල කෙටි විස්තරය (විකල්ප)"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>

        <div>
          <label htmlFor="sub-long" className="block text-xs font-semibold mb-1.5">
            Detailed Description *
          </label>
          <textarea
            id="sub-long"
            rows={5}
            {...register('longDesc')}
            placeholder="Describe architecture, workflows, security guarantees, and real capabilities..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
          {errors.longDesc && (
            <p className="mt-1 text-xs text-rose-600">{errors.longDesc.message}</p>
          )}
        </div>

        {/* Platforms & Tags */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="block text-xs font-semibold mb-2">Supported Platforms *</span>
            <div className="flex flex-wrap gap-2">
              {PLATFORM_OPTIONS.map((plat) => {
                const active = watchedPlatforms.includes(plat);
                return (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => togglePlatform(plat)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {plat}
                  </button>
                );
              })}
            </div>
            {errors.platforms && (
              <p className="mt-1 text-xs text-rose-600">{errors.platforms.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="sub-tags" className="block text-xs font-semibold mb-1.5">
              Tags (comma separated, max 10)
            </label>
            <input
              id="sub-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="rust, cli, offline-ai, productivity"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>
        </div>

        {/* URLs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sub-official" className="block text-xs font-semibold mb-1.5">
              Official Website URL
            </label>
            <input
              id="sub-official"
              type="url"
              {...register('officialUrl')}
              placeholder="https://example.com"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            {errors.officialUrl && (
              <p className="mt-1 text-xs text-rose-600">{errors.officialUrl.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="sub-github" className="block text-xs font-semibold mb-1.5">
              GitHub Repository URL
            </label>
            <input
              id="sub-github"
              type="url"
              {...register('githubUrl')}
              placeholder="https://github.com/org/repo"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label htmlFor="sub-demo" className="block text-xs font-semibold mb-1.5">
              {watchedType === 'web_app' ? 'Live Web App URL (Isolated External Origin)' : 'Live Demo URL'}
            </label>
            <input
              id="sub-demo"
              type="url"
              {...register('demoUrl')}
              placeholder="https://app.example.com"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label htmlFor="sub-download" className="block text-xs font-semibold mb-1.5">
              External / GitHub Release Download URL
            </label>
            <input
              id="sub-download"
              type="url"
              {...register('downloadUrl')}
              placeholder="https://github.com/org/repo/releases"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>
        </div>

        {/* Version, License, Checksum */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="sub-version" className="block text-xs font-semibold mb-1.5">
              Latest Version
            </label>
            <input
              id="sub-version"
              type="text"
              {...register('latestVersion')}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
            />
          </div>
          <div>
            <label htmlFor="sub-license" className="block text-xs font-semibold mb-1.5">
              License
            </label>
            <input
              id="sub-license"
              type="text"
              {...register('license')}
              placeholder="MIT / Apache-2.0 / Freeware"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label htmlFor="sub-sha" className="block text-xs font-semibold mb-1.5">
              SHA-256 Checksum
            </label>
            <input
              id="sub-sha"
              type="text"
              {...register('checksumSha256')}
              placeholder="64-character hex checksum"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
            />
            {errors.checksumSha256 && (
              <p className="mt-1 text-xs text-rose-600">{errors.checksumSha256.message}</p>
            )}
          </div>
        </div>

        {/* Features & Install Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sub-features" className="block text-xs font-semibold mb-1.5">
              Key Features (one per line)
            </label>
            <textarea
              id="sub-features"
              rows={3}
              value={featuresInput}
              onChange={(e) => setFeaturesInput(e.target.value)}
              placeholder="Offline inference&#10;Zero telemetry&#10;Cross-platform binary"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label htmlFor="sub-changelog" className="block text-xs font-semibold mb-1.5">
              Changelog / Release Notes
            </label>
            <textarea
              id="sub-changelog"
              rows={3}
              {...register('changelog')}
              placeholder="v1.0.0: Initial public release."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>
        </div>

        {/* Media Assets: Cover, Video/GIF Preview & Ordered Screenshots */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Product Media, Gallery &amp; Video Preview
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sub-cover" className="block text-xs font-semibold mb-1.5">
                Cover Thumbnail URL (PNG, WebP, AVIF, JPEG)
              </label>
              <input
                id="sub-cover"
                type="url"
                {...register('coverUrl')}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sub-filesize" className="block text-xs font-semibold mb-1.5">
                Package File Size (optional)
              </label>
              <input
                id="sub-filesize"
                type="text"
                {...register('fileSizeLabel')}
                placeholder="e.g. 32.4 MB"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sub-video" className="block text-xs font-semibold mb-1.5">
                Preview Video URL (.mp4 / .webm)
              </label>
              <input
                id="sub-video"
                type="url"
                {...register('previewVideoUrl')}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sub-gif" className="block text-xs font-semibold mb-1.5">
                Animated GIF / WebP Preview URL
              </label>
              <input
                id="sub-gif"
                type="url"
                {...register('previewGifUrl')}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="sub-shot" className="block text-xs font-semibold">
              Screenshot Gallery URLs ({screenshots.length}/12)
            </label>
            <div className="flex gap-2">
              <input
                id="sub-shot"
                type="url"
                value={screenshotInput}
                onChange={(e) => setScreenshotInput(e.target.value)}
                placeholder="https://example.com/screenshot.webp"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = screenshotInput.trim();
                  if (!trimmed || screenshots.length >= 12) return;
                  setScreenshots((prev) => [...prev, trimmed]);
                  setScreenshotInput('');
                }}
                className="px-3.5 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {screenshots.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {screenshots.map((url, idx) => (
                  <li
                    key={`${url}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                  >
                    <span className="truncate font-mono">{idx + 1}. {url}</span>
                    <div className="flex items-center gap-1 shrink-0">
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
                        className="p-1 text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Hosted File Upload -> Quarantine Pipeline */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-sky-600" />
                Optional Package Upload (Max {branding.maxUploadMb || 100} MB — Enters Security Quarantine)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Uploaded packages (.zip, .exe, .apk, .deb, .dmg, .pdf) are stored in an isolated quarantine bucket and cannot be downloaded until scanned or approved by a moderator.
              </p>
            </div>
          </div>

          <input
            type="file"
            aria-label="Upload release package"
            onChange={(e) => handleFilePicked(e.target.files?.[0] || null)}
            className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sky-600 file:text-white hover:file:bg-sky-700"
          />

          {fileError && <p className="text-xs text-rose-600">{fileError}</p>}

          {selectedFile && (
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p>
                Selected: <strong>{selectedFile.name}</strong> ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
              </p>
              {computedHash && (
                <p className="font-mono break-all text-[11px]">SHA-256: {computedHash}</p>
              )}
            </div>
          )}

          {uploadProgress > 0 && uploadProgress < 100 && (
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-sky-600" style={{ width: `${uploadProgress}%` }} />
              </div>
              <span className="text-xs font-mono tabular-nums">{uploadProgress}%</span>
              <button
                type="button"
                onClick={cancelUpload}
                className="text-xs text-rose-600 inline-flex items-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" /> Cancel
              </button>
            </div>
          )}

          {scanResultInfo && (
            <div className="p-2.5 rounded-lg border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{scanResultInfo.details}</span>
            </div>
          )}
        </div>

        {/* Web App Isolation Notice */}
        {watchedType === 'web_app' && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300">
            Security isolation notice: Third-party web applications are launched on their external origin URL rather than executing untrusted HTML/JavaScript inside the FREETOOL origin.
          </div>
        )}

        {/* Right-to-publish Confirmation */}
        <div className="space-y-1">
          <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              {...register('rightConfirmed')}
              className="mt-0.5 rounded border-slate-300 text-sky-600"
            />
            <span>{t('submit.rightConfirm')}</span>
          </label>
          {errors.rightConfirmed && (
            <p className="text-xs text-rose-600">{errors.rightConfirmed.message}</p>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/explore"
            className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {submitting ? 'Publishing...' : t('submit.publishBtn')}
          </button>
        </div>
      </form>
    </div>
  );
}
