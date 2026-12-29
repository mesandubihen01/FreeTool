import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Film,
  Flag,
  Github,
  Globe,
  Heart,
  History,
  Laptop,
  Monitor,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Star,
  Terminal,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { usePlatform } from '../context/PlatformContext.tsx';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { formatLocalizedDate, formatLocalizedNumber } from '../lib/i18n.ts';
import { collectUniqueScreenshots, isValidMediaSource } from '../lib/media.ts';
import { getScanStatusLabel, isReleaseDownloadable } from '../lib/security.ts';
import { commentSchema, isSafeHttpUrl, reportSchema, reviewSchema } from '../lib/validation.ts';
import { ListingCard } from '../components/ListingCard.tsx';
import { MediaFrame } from '../components/MediaFrame.tsx';
import { ScreenshotGallery } from '../components/ScreenshotGallery.tsx';
import { SeoHead } from '../components/PlatformUI.tsx';
import { RevealSection } from '../components/MotionPrimitives.tsx';
import type { Comment, Release, Review } from '../types/index.ts';

const SECTION_NAV = [
  { id: 'sec-overview', label: 'Overview' },
  { id: 'sec-features', label: 'Features' },
  { id: 'sec-screenshots', label: 'Screenshots' },
  { id: 'sec-preview', label: 'Preview' },
  { id: 'sec-requirements', label: 'Requirements' },
  { id: 'sec-platforms', label: 'Platforms' },
  { id: 'sec-pricing', label: 'Pricing' },
  { id: 'sec-license', label: 'License' },
  { id: 'sec-developer', label: 'Developer' },
  { id: 'sec-download', label: 'Download' },
  { id: 'sec-versions', label: 'Versions' },
  { id: 'sec-changelog', label: 'Changelog' },
  { id: 'sec-reviews', label: 'Reviews' },
  { id: 'sec-related', label: 'Related' },
];

function PlatformDetailCard({ platform }: { platform: string }) {
  const lower = platform.toLowerCase();
  const Icon = lower.includes('win')
    ? Monitor
    : lower.includes('mac')
    ? Laptop
    : lower.includes('linux')
    ? Terminal
    : lower.includes('android')
    ? Smartphone
    : Globe;
  return (
    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060B17] flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-cyan-900/40 flex items-center justify-center text-blue-700 dark:text-cyan-400 shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{platform}</p>
        <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Supported</p>
      </div>
    </div>
  );
}

export function ListingDetailPage() {
  const { slug } = useParams();
  const {
    listings,
    categories,
    user,
    publicProfile,
    favorites,
    toggleFavorite,
    recordDownload,
    language,
    t,
    notifyToast,
    isModerator,
  } = usePlatform();

  const listing = listings.find((l) => l.slug === slug || l.id === slug);

  const [releases, setReleases] = useState<Release[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [copiedHash, setCopiedHash] = useState(false);
  const [downloadInitiated, setDownloadInitiated] = useState(false);
  const [isFollowingDev, setIsFollowingDev] = useState(false);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Comment state
  const [commentBody, setCommentBody] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Report modal state
  const [reportTarget, setReportTarget] = useState<{
    type: 'listing' | 'comment' | 'review';
    id: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState('Broken or deceptive link');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    setDownloadInitiated(false);
    if (!listing) return;
    let active = true;
    const loadDetails = async () => {
      try {
        const [relSnap, revSnap, comSnap] = await Promise.all([
          getDocs(query(collection(db, `listings/${listing.id}/releases`), orderBy('createdAt', 'desc'), limit(20))),
          getDocs(query(collection(db, `listings/${listing.id}/reviews`), orderBy('createdAt', 'desc'), limit(30))),
          getDocs(query(collection(db, `listings/${listing.id}/comments`), orderBy('createdAt', 'desc'), limit(50))),
        ]);
        if (!active) return;
        setReleases(relSnap.docs.map((d) => ({ ...(d.data() as Release), id: d.id })));
        setReviews(revSnap.docs.map((d) => ({ ...(d.data() as Review), userId: d.id })));
        setComments(comSnap.docs.map((d) => ({ ...(d.data() as Comment), id: d.id })));
      } catch {
        // Fallback when listing is bundled starter item not yet seeded to Firestore
      }
    };
    loadDetails();
    return () => {
      active = false;
    };
  }, [listing?.id]);

  if (!listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Listing not found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          This listing may have been removed or is no longer publicly available.
        </p>
        <Link
          to="/explore"
          className="inline-block px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-medium"
        >
          Back to Explore
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === listing.categoryId);
  const monogram = listing.name.trim().slice(0, 2).toUpperCase();
  const isFavorited = favorites.some(
    (f) => f.listingId === listing.id && f.listType === 'favorite'
  );
  const isWishlisted = favorites.some(
    (f) => f.listingId === listing.id && f.listType === 'wishlist'
  );
  const isOpenSource =
    listing.type === 'open_source' || listing.pricingModel === 'open_source';

  const screenshotsList = collectUniqueScreenshots(listing.screenshots, listing.coverUrl);

  const relatedTools = listings
    .filter(
      (item) =>
        item.status === 'published' &&
        item.id !== listing.id &&
        (item.categoryId === listing.categoryId || item.type === listing.type)
    )
    .slice(0, 3);

  const handleCopySha = async (hash: string) => {
    await navigator.clipboard.writeText(hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const triggerDownload = (version?: string, platform?: string) => {
    setDownloadInitiated(true);
    void recordDownload(listing, version, platform);
    setTimeout(() => setDownloadInitiated(false), 3500);
  };

  const handleFollowDeveloper = async () => {
    if (!user) {
      notifyToast('Please sign in to follow developers.', 'info');
      return;
    }
    const followId = `${user.uid}_developer_${listing.ownerId}`;
    try {
      if (isFollowingDev) {
        await deleteDoc(doc(db, 'follows', followId));
        setIsFollowingDev(false);
        notifyToast('Unfollowed developer.', 'info');
      } else {
        await setDoc(doc(db, 'follows', followId), {
          followerId: user.uid,
          targetType: 'developer',
          targetId: listing.ownerId,
          createdAt: serverTimestamp(),
        });
        setIsFollowingDev(true);
        notifyToast(`Following ${listing.ownerName || listing.ownerUsername}.`, 'success');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `follows/${followId}`);
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      notifyToast('Sign in to post a review.', 'info');
      return;
    }
    const parsed = reviewSchema.safeParse({
      rating: reviewRating,
      title: reviewTitle,
      body: reviewBody,
    });
    if (!parsed.success) {
      notifyToast(parsed.error.issues[0]?.message || 'Invalid review.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const newRev = {
        userId: user.uid,
        displayName: publicProfile?.displayName || user.displayName || 'Community Member',
        rating: parsed.data.rating,
        title: parsed.data.title || '',
        body: parsed.data.body,
        status: 'published' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'listings', listing.id, 'reviews', user.uid), newRev);
      const updated = [
        {
          ...newRev,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        ...reviews.filter((r) => r.userId !== user.uid),
      ];
      setReviews(updated);
      const avg =
        updated.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, updated.length);
      await updateDoc(doc(db, 'listings', listing.id), {
        ratingAvg: Number(avg.toFixed(2)),
        ratingCount: updated.length,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      setReviewTitle('');
      setReviewBody('');
      notifyToast('Review published.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `listings/${listing.id}/reviews/${user.uid}`);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSubmitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      notifyToast('Sign in to join the discussion.', 'info');
      return;
    }
    const parsed = commentSchema.safeParse({ body: commentBody });
    if (!parsed.success) {
      notifyToast(parsed.error.issues[0]?.message || 'Invalid comment.', 'error');
      return;
    }
    setSubmittingComment(true);
    const commentId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      const payload = {
        id: commentId,
        userId: user.uid,
        displayName: publicProfile?.displayName || user.displayName || 'Community Member',
        body: parsed.data.body,
        status: 'published' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'listings', listing.id, 'comments', commentId), payload);
      setComments((prev) => [
        {
          ...payload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setCommentBody('');
      notifyToast('Comment posted.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `listings/${listing.id}/comments/${commentId}`);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, 'listings', listing.id, 'comments', commentId));
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      notifyToast('Comment deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `listings/${listing.id}/comments/${commentId}`);
    }
  };

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !reportTarget) {
      notifyToast('Please sign in to submit a moderation report.', 'info');
      return;
    }
    const parsed = reportSchema.safeParse({
      reason: reportReason,
      details: reportDetails,
    });
    if (!parsed.success) {
      notifyToast(parsed.error.issues[0]?.message || 'Invalid report.', 'error');
      return;
    }
    const reportId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'reports', reportId), {
        id: reportId,
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        listingId: listing.id,
        reporterId: user.uid,
        reason: parsed.data.reason,
        details: parsed.data.details || '',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReportTarget(null);
      setReportDetails('');
      notifyToast('Report submitted to the moderation queue.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
    }
  };

  const primaryActionUrl =
    listing.type === 'web_app'
      ? listing.demoUrl || listing.officialUrl
      : listing.downloadUrl || listing.githubUrl || listing.officialUrl;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="pb-16 space-y-8">
      <SeoHead title={listing.name} description={listing.shortDesc} />

      {/* Product Hero Stage */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-[#050C1C] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 ft-tech-grid opacity-70" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <Link to="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link to="/explore" className="hover:text-white transition-colors">{t('nav.explore')}</Link>
            {category && (
              <>
                <span>/</span>
                <Link to={`/categories/${category.slug}`} className="hover:text-cyan-300 transition-colors">
                  {language === 'si' ? category.nameSi : category.nameEn}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-white font-medium">{listing.name}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
            <div className="flex flex-col sm:flex-row items-start gap-5 max-w-3xl">
              {/* Large Product Logo Frame */}
              <div className="w-20 h-20 rounded-2xl border border-cyan-500/30 bg-[#0B162D] shadow-xl flex items-center justify-center shrink-0 overflow-hidden">
                {listing.logoUrl && isValidMediaSource(listing.logoUrl) ? (
                  <img
                    src={listing.logoUrl}
                    alt={`${listing.name} logo`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-display text-2xl font-extrabold text-cyan-300">
                    {monogram}
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span className="font-semibold text-cyan-400">
                    {t(`type.${listing.type}`)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{t(`pricing.${listing.pricingModel}`)}</span>
                  {isOpenSource && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                        <Code2 className="w-3.5 h-3.5" />
                        Open Source
                      </span>
                    </>
                  )}
                  {listing.latestVersion && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-200">v{listing.latestVersion}</span>
                    </>
                  )}
                  {listing.isSponsored && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-orange-400">
                        {listing.sponsorLabel || 'Sponsored'}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                  {listing.name}
                </h1>

                <p className="text-base text-slate-300 leading-relaxed">
                  {language === 'si' && listing.shortDescSi ? listing.shortDescSi : listing.shortDesc}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-400 tabular-nums">
                  <span>
                    Developed by{' '}
                    <Link
                      to={`/u/${listing.ownerUsername || listing.ownerId}`}
                      className="font-semibold text-white hover:text-cyan-300 hover:underline"
                    >
                      {listing.ownerName || listing.ownerUsername || 'Developer'}
                    </Link>
                  </span>
                  {listing.ratingCount > 0 ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                        <Star className="w-3.5 h-3.5 text-amber-400" fill="currentColor" />
                        {listing.ratingAvg.toFixed(1)} ({listing.ratingCount} reviews)
                      </span>
                    </>
                  ) : (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>No reviews yet</span>
                    </>
                  )}
                  {listing.downloadCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{formatLocalizedNumber(listing.downloadCount, language)} downloads</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>Updated {formatLocalizedDate(listing.updatedAt, language)}</span>
                </div>
              </div>
            </div>

            {/* Hero Primary & Secondary Actions */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 lg:w-64">
              {primaryActionUrl && isSafeHttpUrl(primaryActionUrl) && (
                <a
                  href={primaryActionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => triggerDownload()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:brightness-110 text-white text-sm font-bold shadow-lg shadow-blue-700/25 transition-all whitespace-nowrap"
                >
                  {listing.type === 'web_app' ? (
                    <>
                      <ExternalLink className="w-4 h-4" />
                      <span>{t('action.launchApp')}</span>
                    </>
                  ) : listing.downloadUrl ? (
                    <>
                      <Download className="w-4 h-4" />
                      <span>{t('action.download')}</span>
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4" />
                      <span>{t('action.visitWebsite')}</span>
                    </>
                  )}
                </a>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toggleFavorite(listing, 'favorite')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    isFavorited
                      ? 'border-orange-400 bg-orange-500/15 text-orange-300'
                      : 'border-slate-700 bg-slate-900/80 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" fill={isFavorited ? 'currentColor' : 'none'} />
                  <span>{isFavorited ? t('action.favorited') : t('action.favorite')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleFavorite(listing, 'wishlist')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    isWishlisted
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                      : 'border-slate-700 bg-slate-900/80 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" fill={isWishlisted ? 'currentColor' : 'none'} />
                  <span>{isWishlisted ? t('action.wishlisted') : t('action.wishlist')}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs pt-1">
                <button
                  type="button"
                  onClick={handleFollowDeveloper}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-cyan-300 font-medium"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isFollowingDev ? t('action.following') : t('action.follow')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReportTarget({ type: 'listing', id: listing.id })}
                  className="inline-flex items-center gap-1 text-rose-400 hover:underline font-medium"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{t('action.report')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Section Navigation Strip */}
      <div className="sticky top-16 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#060B17]/95 backdrop-blur-md">
        <nav
          aria-label="Product detail sections"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 overflow-x-auto text-xs font-semibold"
        >
          {SECTION_NAV.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-700 dark:hover:text-cyan-300 whitespace-nowrap shrink-0 transition-colors"
            >
              {sec.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content + Technical & Download Sidebar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* 1. OVERVIEW */}
          <RevealSection>
            <section
              id="sec-overview"
              className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {t('detail.overview')}
              </h2>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {language === 'si' && listing.longDescSi ? listing.longDescSi : listing.longDesc}
              </p>
            </section>
          </RevealSection>

          {/* 2. MAIN FEATURES */}
          <RevealSection>
            <section
              id="sec-features"
              className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Main Features &amp; Capabilities
              </h2>
              {listing.features && listing.features.length > 0 ? (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700 dark:text-slate-300">
                  {listing.features.map((feat, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-[#060B17] border border-slate-200/80 dark:border-slate-800"
                    >
                      <Check className="w-4 h-4 text-blue-600 dark:text-cyan-400 mt-0.5 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Core capabilities are outlined in the product overview above.
                </p>
              )}
            </section>
          </RevealSection>

          {/* 3. SCREENSHOT GALLERY + LIGHTBOX */}
          <RevealSection>
            <section
              id="sec-screenshots"
              className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 sm:p-8 space-y-4"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Screenshots
                </h2>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {screenshotsList.length} media item{screenshotsList.length === 1 ? '' : 's'}
                </span>
              </div>
              <ScreenshotGallery title={listing.name} screenshots={screenshotsList} />
            </section>
          </RevealSection>

          {/* 4. VIDEO / ANIMATED PREVIEW */}
          <RevealSection>
            <section
              id="sec-preview"
              className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Film className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
                <span>Interactive Product Preview</span>
              </h2>
              {listing.previewVideoUrl && isSafeHttpUrl(listing.previewVideoUrl) ? (
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black aspect-[16/9]">
                  <video
                    src={listing.previewVideoUrl}
                    poster={listing.coverUrl || undefined}
                    controls
                    playsInline
                    muted
                    preload="metadata"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : listing.previewGifUrl && isValidMediaSource(listing.previewGifUrl) ? (
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                  <MediaFrame
                    src={listing.previewGifUrl}
                    alt={`${listing.name} animated demonstration`}
                    className="aspect-[16/9]"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#060B17] p-6 text-xs text-slate-500 dark:text-slate-400">
                  No walkthrough video or animated GIF preview attached for this release. Inspect the verified screenshots above or launch the official project repository.
                </div>
              )}
            </section>
          </RevealSection>

          {/* 5. SYSTEM REQUIREMENTS & INSTALL */}
          <RevealSection>
            <section
              id="sec-requirements"
              className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Cpu className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
                <span>{t('detail.requirements')}</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#060B17] border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    System Requirements
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {listing.systemRequirements ||
                      'Runs smoothly on modern 64-bit desktop systems or up-to-date browsers.'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#060B17] border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Installation Instructions
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {listing.installInstructions ||
                      'Verify the SHA-256 hash when provided before running downloaded binaries.'}
                  </p>
                </div>
              </div>
            </section>
          </RevealSection>

          {/* 6. SUPPORTED PLATFORMS */}
          <RevealSection>
            <section
              id="sec-platforms"
              className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Supported Platforms
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {listing.platforms.map((plat) => (
                  <PlatformDetailCard key={plat} platform={plat} />
                ))}
              </div>
            </section>
          </RevealSection>

          {/* 7 & 8. PRICING & LICENSE */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section
              id="sec-pricing"
              className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-2.5"
            >
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Pricing &amp; Access Model
              </h2>
              <p className="text-sm font-semibold text-blue-700 dark:text-cyan-400">
                {t(`pricing.${listing.pricingModel}`)}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                FREETOOL enforces transparent distribution labeling so teams know upfront whether software is completely free, open-source, freeware, freemium, or paid.
              </p>
            </section>

            <section
              id="sec-license"
              className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-2.5"
            >
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                <span>License</span>
              </h2>
              <p className="text-sm font-mono font-semibold text-slate-900 dark:text-white">
                {listing.license || 'Developer Standard License'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Distribution rights confirmed by {listing.ownerName || listing.ownerUsername || 'author'}.
              </p>
            </section>
          </div>

          {/* 9. DEVELOPER INFO */}
          <section
            id="sec-developer"
            className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Publisher &amp; Maintainer
              </p>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {listing.ownerName || listing.ownerUsername || 'FREETOOL Contributor'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                @{listing.ownerUsername || listing.ownerId}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={`/u/${listing.ownerUsername || listing.ownerId}`}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-blue-500"
              >
                View Profile
              </Link>
              <button
                type="button"
                onClick={handleFollowDeveloper}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold"
              >
                {isFollowingDev ? t('action.following') : t('action.follow')}
              </button>
            </div>
          </section>

          {/* 10. DOWNLOAD EXPERIENCE PANEL + 11. VERSION HISTORY + 12. CHANGELOG */}
          <section
            id="sec-download"
            className="scroll-mt-32 rounded-2xl border border-blue-200 dark:border-cyan-900/50 bg-white dark:bg-[#0D1526] p-6 sm:p-8 space-y-6 shadow-sm"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  <span>{t('detail.releases')} &amp; Download Options</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Inspect release provenance, checksums, and platform builds before launching.
                </p>
              </div>
              {primaryActionUrl && isSafeHttpUrl(primaryActionUrl) && (
                <a
                  href={primaryActionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => triggerDownload(listing.latestVersion, listing.platforms[0])}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold transition-colors shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {downloadInitiated
                      ? 'Opening verified source...'
                      : listing.downloadUrl
                      ? 'Download Latest Release'
                      : 'Open Release / Project Source'}
                  </span>
                </a>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#060B17] border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block">Version</span>
                <strong className="font-mono text-slate-900 dark:text-white mt-0.5 block">
                  v{listing.latestVersion || '1.0.0'}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#060B17] border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block">Package Size</span>
                <strong className="font-mono text-slate-900 dark:text-white mt-0.5 block">
                  {listing.fileSizeLabel || (listing.type === 'web_app' ? 'Web Zero-Install' : 'See Release')}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#060B17] border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block">Target OS</span>
                <strong className="text-slate-900 dark:text-white mt-0.5 block truncate">
                  {listing.platforms.join(', ')}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#060B17] border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block">Release Date</span>
                <strong className="text-slate-900 dark:text-white mt-0.5 block tabular-nums">
                  {formatLocalizedDate(listing.updatedAt, language)}
                </strong>
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{t('detail.disclaimer')}</span>
            </div>

            {listing.checksumSha256 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-[#060B17] border border-slate-200 dark:border-slate-800">
                <div className="min-w-0">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                    Verified SHA-256 Checksum ({listing.latestVersion || 'Current'})
                  </span>
                  <code className="text-xs font-mono text-slate-800 dark:text-cyan-300 break-all">
                    {listing.checksumSha256}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopySha(listing.checksumSha256!)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-cyan-400 shrink-0"
                >
                  {copiedHash ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedHash ? 'Copied' : 'Copy SHA-256'}</span>
                </button>
              </div>
            )}

            {/* 11. Version History */}
            <div id="sec-versions" className="scroll-mt-32 pt-2 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                <span>Version History</span>
              </h3>

              {releases.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 pr-4">Version</th>
                        <th className="py-2.5 pr-4">Platform</th>
                        <th className="py-2.5 pr-4">Security State</th>
                        <th className="py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {releases.map((rel) => {
                        const canDownload = isReleaseDownloadable(rel.scanState, rel.downloadMethod);
                        const scanMeta = getScanStatusLabel(rel.scanState);
                        return (
                          <tr key={rel.id}>
                            <td className="py-3 pr-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                              {rel.version}
                            </td>
                            <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                              {rel.platform}
                            </td>
                            <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                              {scanMeta.label}
                            </td>
                            <td className="py-3 text-right">
                              {canDownload && rel.downloadUrl && isSafeHttpUrl(rel.downloadUrl) ? (
                                <a
                                  href={rel.downloadUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => triggerDownload(rel.version, rel.platform)}
                                  className="inline-flex items-center gap-1 text-blue-700 dark:text-cyan-400 font-semibold hover:underline"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  Download
                                </a>
                              ) : (
                                <span className="text-amber-700 dark:text-amber-400 font-medium">
                                  Quarantined
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Current public release: <span className="font-mono font-semibold">v{listing.latestVersion || '1.0.0'}</span>. Additional archived builds published by the maintainer will appear here.
                </p>
              )}
            </div>

            {/* 12. Changelog */}
            <div id="sec-changelog" className="scroll-mt-32 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Changelog
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">
                {listing.changelog || 'Initial release package documented above.'}
              </p>
            </div>
          </section>

          {/* 13. USER REVIEWS & COMMENTS */}
          <section
            id="sec-reviews"
            className="scroll-mt-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 sm:p-8 space-y-6"
          >
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {t('detail.reviews')}
            </h2>

            <form onSubmit={handleSubmitReview} className="space-y-3 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="review-rating" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Rating:
                </label>
                <select
                  id="review-rating"
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-xs"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Review headline (optional)"
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-sm"
                />
              </div>
              <textarea
                rows={3}
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                placeholder={user ? 'Share your practical experience with this tool...' : 'Sign in to leave a review'}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-sm"
              />
              <button
                type="submit"
                disabled={submittingReview || !user}
                className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-600 disabled:opacity-50"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>

            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No user reviews yet. Be the first to review {listing.name}.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.userId} className="pb-4 border-b border-slate-100 dark:border-slate-800 last:border-0">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {rev.displayName} · {rev.rating}/5 Stars
                      </span>
                      <button
                        type="button"
                        onClick={() => setReportTarget({ type: 'review', id: rev.userId })}
                        className="hover:text-rose-600"
                      >
                        Report
                      </button>
                    </div>
                    {rev.title && (
                      <h4 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {rev.title}
                      </h4>
                    )}
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{rev.body}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {t('detail.comments')}
              </h3>
              <form onSubmit={handleSubmitComment} className="space-y-3">
                <textarea
                  rows={2}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder={user ? 'Ask a question or share installation notes...' : 'Sign in to comment'}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-sm"
                />
                <button
                  type="submit"
                  disabled={submittingComment || !user}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold disabled:opacity-50"
                >
                  {submittingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </form>

              {comments.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No comments yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {comments.map((com) => (
                    <div key={com.id} className="pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {com.displayName}
                        </span>
                        <div className="flex items-center gap-3">
                          {(user?.uid === com.userId || isModerator) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(com.id)}
                              className="text-rose-600 hover:underline inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setReportTarget({ type: 'comment', id: com.id })}
                            className="hover:text-rose-600"
                          >
                            Report
                          </button>
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{com.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Sidebar Quick Specifications & External Sources */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="sticky top-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-5 text-sm">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Technical Summary
            </h2>
            <dl className="space-y-3 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Category</dt>
                <dd className="font-semibold text-blue-700 dark:text-cyan-400 text-right">
                  {category ? (language === 'si' ? category.nameSi : category.nameEn) : listing.categoryId}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Pricing Model</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100">
                  {t(`pricing.${listing.pricingModel}`)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Platforms</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                  {listing.platforms.join(', ')}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">License</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {listing.license || 'Unspecified'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Tags</dt>
                <dd className="font-medium text-slate-700 dark:text-slate-300 text-right">
                  {listing.tags.join(' · ')}
                </dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
              {listing.officialUrl && isSafeHttpUrl(listing.officialUrl) && (
                <a
                  href={listing.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 font-medium text-slate-800 dark:text-slate-200"
                >
                  <span>Official Website</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {listing.githubUrl && isSafeHttpUrl(listing.githubUrl) && (
                <a
                  href={listing.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 font-medium text-slate-800 dark:text-slate-200"
                >
                  <span>Source Repository</span>
                  <Github className="w-3.5 h-3.5" />
                </a>
              )}
              {listing.docsUrl && isSafeHttpUrl(listing.docsUrl) && (
                <a
                  href={listing.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 font-medium text-slate-800 dark:text-slate-200"
                >
                  <span>Documentation</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
              {t('detail.externalNotice')}
            </p>
          </div>
        </aside>
      </div>

      {/* 14. RELATED TOOLS */}
      {relatedTools.length > 0 && (
        <section id="sec-related" className="scroll-mt-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Related Tools &amp; Alternatives
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Similar software and utilities in the same directory ecosystem.
              </p>
            </div>
            {category && (
              <Link
                to={`/categories/${category.slug}`}
                className="text-xs font-semibold text-blue-700 dark:text-cyan-400 hover:underline"
              >
                Explore {language === 'si' ? category.nameSi : category.nameEn}
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedTools.map((relItem) => (
              <ListingCard key={relItem.id} listing={relItem} />
            ))}
          </div>
        </section>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Submit Moderation Report
            </h3>
            <div>
              <label htmlFor="report-reason" className="block text-xs font-medium mb-1">
                Reason
              </label>
              <select
                id="report-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-sm"
              >
                <option value="Broken or deceptive link">Broken or deceptive link</option>
                <option value="Suspected malware or phishing">Suspected malware or phishing</option>
                <option value="Copyright / DMCA infringement">Copyright / DMCA infringement</option>
                <option value="Misleading pricing label">Misleading pricing label</option>
                <option value="Spam or abuse">Spam or abuse</option>
              </select>
            </div>
            <div>
              <label htmlFor="report-details" className="block text-xs font-medium mb-1">
                Details
              </label>
              <textarea
                id="report-details"
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Provide evidence or context for moderators..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060B17] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
