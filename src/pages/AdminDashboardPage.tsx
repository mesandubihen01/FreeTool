import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AppWindow,
  BarChart3,
  Bot,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  Database,
  Download,
  FileArchive,
  FileText,
  FolderTree,
  Globe,
  HeartHandshake,
  History,
  KeyRound,
  Languages,
  Layout,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  Palette,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  usePlatform,
  type ModeratedCommentItem,
  type ModeratedReviewItem,
} from '../context/PlatformContext.tsx';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { SeoHead } from '../components/PlatformUI.tsx';
import { CatalogDistributionChart } from '../components/AnalyticsCharts.tsx';
import { AccessDeniedPage } from './StaticPages.tsx';
import { ConfirmDialog } from '../components/admin/ConfirmDialog.tsx';
import { AdminListingModal } from '../components/admin/AdminListingModal.tsx';
import {
  AdminCatalogTable,
  AdminCommentsPanel,
  AdminDownloadsPanel,
  AdminReviewsPanel,
  AdminSubmissionsBanner,
} from '../components/admin/AdminCatalogPanels.tsx';
import {
  AdminAdsAndSponsoredPanel,
  AdminBrandingPanel,
  AdminCustomizationOverview,
  AdminDonationsAndSeoPanel,
  AdminHomepageBuilderPanel,
  AdminLanguagesAndGeneralPanel,
} from '../components/admin/AdminCustomizationPanels.tsx';
import type {
  Advertisement,
  AuditLogEntry,
  BrandingConfig,
  Category,
  DonationConfig,
  HomepageConfig,
  Listing,
  ListingStatus,
  ListingType,
  NavigationConfig,
  PublicProfile,
  ReportItem,
  SeoConfig,
  UploadedFileRecord,
  UserPrivate,
} from '../types/index.ts';

type AdminTab =
  | 'overview'
  | 'applications'
  | 'ai_tools'
  | 'software'
  | 'projects'
  | 'categories'
  | 'users'
  | 'developers'
  | 'submissions'
  | 'moderation'
  | 'reviews'
  | 'comments'
  | 'downloads'
  | 'files'
  | 'customization'
  | 'homepage_builder'
  | 'branding'
  | 'advertisements'
  | 'sponsored'
  | 'donations'
  | 'seo'
  | 'languages'
  | 'security'
  | 'analytics'
  | 'audit_logs'
  | 'general_settings';

interface SecurityStatusPayload {
  secretConfigured: boolean;
  maxAttempts: number;
  lockoutMinutes: number;
  activeLockouts: { ipMasked: string; retryAfterSeconds: number; failures: number }[];
}

interface PendingConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  action: () => Promise<void>;
}

const SIDEBAR_GROUPS: {
  group: string;
  items: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[];
}[] = [
  {
    group: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'applications', label: 'Applications', icon: AppWindow },
      { id: 'ai_tools', label: 'AI Tools', icon: Bot },
      { id: 'software', label: 'Software', icon: Cpu },
      { id: 'projects', label: 'Projects', icon: Code2 },
      { id: 'categories', label: 'Categories', icon: FolderTree },
    ],
  },
  {
    group: 'Community & Safety',
    items: [
      { id: 'users', label: 'Users', icon: Users },
      { id: 'developers', label: 'Developers', icon: Sparkles },
      { id: 'submissions', label: 'Submissions', icon: FileText },
      { id: 'moderation', label: 'Moderation', icon: ShieldAlert },
      { id: 'reviews', label: 'Reviews', icon: Star },
      { id: 'comments', label: 'Comments', icon: MessageSquare },
      { id: 'downloads', label: 'Downloads', icon: Download },
      { id: 'files', label: 'File Management', icon: FileArchive },
    ],
  },
  {
    group: 'Website Studio',
    items: [
      { id: 'customization', label: 'Website Customization', icon: Sliders },
      { id: 'homepage_builder', label: 'Homepage Builder', icon: Layout },
      { id: 'branding', label: 'Branding', icon: Palette },
      { id: 'advertisements', label: 'Advertisements', icon: Megaphone },
      { id: 'sponsored', label: 'Sponsored Listings', icon: Activity },
      { id: 'donations', label: 'Donations', icon: HeartHandshake },
      { id: 'seo', label: 'SEO Settings', icon: Globe },
      { id: 'languages', label: 'Language Settings', icon: Languages },
    ],
  },
  {
    group: 'Security & System',
    items: [
      { id: 'security', label: 'Security Settings', icon: KeyRound },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'audit_logs', label: 'Audit Logs', icon: History },
      { id: 'general_settings', label: 'General Settings', icon: Settings },
    ],
  },
];

export function AdminDashboardPage() {
  const {
    authReady,
    user,
    isAdmin,
    adminGateToken,
    listings,
    categories,
    publishedConfig,
    previewDraft,
    isPreviewMode,
    setPreviewSection,
    discardPreview,
    advertisements,
    customTranslations,
    saveCustomTranslations,
    saveSiteConfig,
    saveCategory,
    deleteCategory,
    saveAdvertisement,
    deleteAdvertisement,
    seedInitialCatalogToFirestore,
    purgeApplicationListings,
    fetchAllListingsAdmin,
    saveListingAdmin,
    deleteListingAdmin,
    refreshCatalog,
    logAdminAudit,
    fetchAdminData,
    fetchAllReviewsAndComments,
    notifyToast,
  } = usePlatform();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [allListings, setAllListings] = useState<Listing[]>(listings);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [files, setFiles] = useState<UploadedFileRecord[]>([]);
  const [usersList, setUsersList] = useState<UserPrivate[]>([]);
  const [developersList, setDevelopersList] = useState<PublicProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [reviewsList, setReviewsList] = useState<ModeratedReviewItem[]>([]);
  const [commentsList, setCommentsList] = useState<ModeratedCommentItem[]>([]);
  const [securityStatus, setSecurityStatus] = useState<SecurityStatusPayload | null>(null);

  const [userSearch, setUserSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  // Modal & Confirmation State
  const [listingModalOpen, setListingModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [modalDefaultType, setModalDefaultType] = useState<ListingType>('application');
  const [confirmState, setConfirmState] = useState<PendingConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Customization Drafts
  const [brandDraft, setBrandDraft] = useState<BrandingConfig>(publishedConfig.branding);
  const [homeDraft, setHomeDraft] = useState<HomepageConfig>(publishedConfig.homepage);
  const [navDraft, setNavDraft] = useState<NavigationConfig>(publishedConfig.navigation);
  const [seoDraft, setSeoDraft] = useState<SeoConfig>(publishedConfig.seo);
  const [donDraft, setDonDraft] = useState<DonationConfig>(publishedConfig.donations);

  // Category Form State
  const [catId, setCatId] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameSi, setCatNameSi] = useState('');
  const [catDescEn, setCatDescEn] = useState('');
  const [catParentId, setCatParentId] = useState('');
  const [catOrder, setCatOrder] = useState(21);

  useEffect(() => setBrandDraft(publishedConfig.branding), [publishedConfig.branding]);
  useEffect(() => setHomeDraft(publishedConfig.homepage), [publishedConfig.homepage]);
  useEffect(() => setNavDraft(publishedConfig.navigation), [publishedConfig.navigation]);
  useEffect(() => setSeoDraft(publishedConfig.seo), [publishedConfig.seo]);
  useEffect(() => setDonDraft(publishedConfig.donations), [publishedConfig.donations]);
  useEffect(() => setAllListings(listings), [listings]);

  const loadWorkspaceData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [data, fullListings, secRes] = await Promise.all([
        fetchAdminData(),
        fetchAllListingsAdmin(),
        fetch('/api/admin/security-status').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      setReports(data.reports);
      setFiles(data.files);
      setUsersList(data.users);
      setDevelopersList(data.developers);
      setAuditLogs(data.auditLogs);
      setAllListings(fullListings);
      if (secRes) setSecurityStatus(secRes as SecurityStatusPayload);

      const feedback = await fetchAllReviewsAndComments(fullListings);
      setReviewsList(feedback.reviews);
      setCommentsList(feedback.comments);
    } catch {
      // ignore non-fatal initial empty collections
    }
  }, [isAdmin, fetchAdminData, fetchAllListingsAdmin, fetchAllReviewsAndComments]);

  useEffect(() => {
    if (isAdmin) {
      void loadWorkspaceData();
    }
  }, [isAdmin, loadWorkspaceData]);

  const stats = useMemo(() => {
    const apps = allListings.filter((l) => l.type === 'application');
    const aiTools = allListings.filter((l) => l.type === 'ai_tool');
    const software = allListings.filter((l) => l.type === 'software');
    const projects = allListings.filter((l) => l.type === 'open_source' || l.type === 'web_app');
    const submissions = allListings.filter((l) => l.status !== 'published');
    const pendingReports = reports.filter((r) => r.status === 'pending').length;
    const quarantinedFiles = files.filter(
      (f) => f.scanState === 'quarantined' || f.scanState === 'manual_review'
    ).length;
    return {
      apps,
      aiTools,
      software,
      projects,
      submissions,
      pendingReports,
      quarantinedFiles,
      totalModeration: pendingReports + quarantinedFiles,
    };
  }, [allListings, reports, files]);

  // Show loading check cleanly while auth initializes
  if (!authReady) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center text-sm text-slate-500">
        Verifying administrator credentials...
      </div>
    );
  }

  // Strictly block direct unauthorized access to /admin with an attractive Access Denied page
  if (!user || !isAdmin) {
    return <AccessDeniedPage signedInEmail={user?.email} />;
  }

  const runConfirmed = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.action();
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const openAddListing = (defaultType: ListingType) => {
    setEditingListing(null);
    setModalDefaultType(defaultType);
    setListingModalOpen(true);
  };

  const openEditListing = (item: Listing) => {
    setEditingListing(item);
    setModalDefaultType(item.type);
    setListingModalOpen(true);
  };

  const handleToggleListingFlag = async (
    listingId: string,
    field: 'isFeatured' | 'isSponsored',
    value: boolean
  ) => {
    try {
      await updateDoc(doc(db, 'listings', listingId), {
        [field]: value,
        sponsorLabel: field === 'isSponsored' && value ? 'Sponsored' : '',
        updatedAt: serverTimestamp(),
      });
      await logAdminAudit('TOGGLE_LISTING_FLAG', 'listing', listingId, `Set ${field}=${value}`);
      await refreshCatalog();
      await loadWorkspaceData();
      notifyToast('Listing updated.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
    }
  };

  const handleListingStatus = async (listingId: string, status: ListingStatus) => {
    try {
      await updateDoc(doc(db, 'listings', listingId), {
        status,
        updatedAt: serverTimestamp(),
      });
      await logAdminAudit('MODERATE_LISTING', 'listing', listingId, `Changed status to ${status}`);
      await refreshCatalog();
      await loadWorkspaceData();
      notifyToast(`Listing marked as ${status}.`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
    }
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catNameEn.trim()) return;
    const id = (catId || catNameEn)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');
    await saveCategory({
      id,
      slug: id,
      nameEn: catNameEn.trim(),
      nameSi: catNameSi.trim() || catNameEn.trim(),
      descriptionEn: catDescEn.trim(),
      parentId: catParentId.trim(),
      order: Number(catOrder) || categories.length + 1,
      enabled: true,
    });
    setCatId('');
    setCatNameEn('');
    setCatNameSi('');
    setCatDescEn('');
    setCatParentId('');
  };

  const handleReportAction = async (report: ReportItem, status: 'resolved' | 'dismissed') => {
    try {
      await updateDoc(doc(db, 'reports', report.id), {
        status,
        reviewedBy: user.uid,
        resolutionNote: `Reviewed by ${user.email || user.uid}`,
        updatedAt: serverTimestamp(),
      });
      await logAdminAudit('RESOLVE_REPORT', 'report', report.id, `Marked report ${status}`);
      await loadWorkspaceData();
      notifyToast(`Report marked ${status}.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reports/${report.id}`);
    }
  };

  const handleFileReview = async (
    file: UploadedFileRecord,
    scanState: 'manual_approved' | 'rejected'
  ) => {
    try {
      await updateDoc(doc(db, 'uploadedFiles', file.id), {
        scanState,
        scanDetails: `Reviewed by administrator (${user.email || user.uid})`,
        updatedAt: serverTimestamp(),
      });
      if (file.listingId && file.releaseId) {
        await updateDoc(doc(db, 'listings', file.listingId, 'releases', file.releaseId), {
          scanState: scanState === 'manual_approved' ? 'manual_approved' : 'flagged',
        }).catch(() => {});
      }
      await logAdminAudit('REVIEW_FILE', 'uploadedFile', file.id, `Set scanState=${scanState}`);
      await loadWorkspaceData();
      notifyToast(`File updated to ${scanState}.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `uploadedFiles/${file.id}`);
    }
  };

  const handleUserStatus = async (targetUser: UserPrivate, accountStatus: UserPrivate['accountStatus']) => {
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        accountStatus,
        updatedAt: serverTimestamp(),
      });
      await logAdminAudit('USER_STATUS', 'user', targetUser.uid, `Set accountStatus=${accountStatus}`);
      await loadWorkspaceData();
      notifyToast(`User status updated to ${accountStatus}.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const handleAssignAdminRole = async (targetUid: string, roleName: 'moderator' | 'admin') => {
    try {
      await setDoc(doc(db, 'admins', targetUid), {
        uid: targetUid,
        role: roleName,
        assignedBy: user.uid,
        assignedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', targetUid), {
        role: roleName,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      await logAdminAudit('ASSIGN_ROLE', 'admin', targetUid, `Assigned role=${roleName}`);
      await loadWorkspaceData();
      notifyToast(`Assigned ${roleName} role.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${targetUid}`);
    }
  };

  const handleToggleVerifiedDev = async (dev: PublicProfile) => {
    try {
      const next = !dev.isVerifiedContributor;
      await updateDoc(doc(db, 'publicProfiles', dev.uid), {
        isVerifiedContributor: next,
        updatedAt: serverTimestamp(),
      });
      await logAdminAudit('VERIFY_DEVELOPER', 'publicProfile', dev.uid, `Verified=${next}`);
      await loadWorkspaceData();
      notifyToast(next ? 'Developer verified.' : 'Verification badge removed.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${dev.uid}`);
    }
  };

  const handleClearLockouts = async () => {
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/clear-lockouts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          ...(adminGateToken ? { 'x-admin-gate-token': adminGateToken } : {}),
        },
      });
      if (res.ok) {
        notifyToast('Temporary entry lockouts cleared.', 'success');
        await loadWorkspaceData();
      } else {
        notifyToast('Could not clear lockouts.', 'error');
      }
    } catch {
      notifyToast('Security service unreachable.', 'error');
    }
  };

  const activeTabLabel =
    SIDEBAR_GROUPS.flatMap((g) => g.items).find((i) => i.id === tab)?.label || 'Overview';

  return (
    <div className="min-h-[calc(100vh-4rem)] flex bg-[#F8FAFC] dark:bg-[#060B17]">
      <SeoHead title="Admin Dashboard" noIndex />

      {/* Desktop Collapsible Sidebar (26 Sections) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B1221] transition-all duration-200 ${
          sidebarCollapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-orange-500 shrink-0" />
              <span className="font-display text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                Admin Studio
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white mx-auto lg:mx-0"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav
          aria-label="Admin dashboard sections"
          className="flex-1 overflow-y-auto p-3 space-y-5"
        >
          {SIDEBAR_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              {!sidebarCollapsed && (
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {grp.group}
                </p>
              )}
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={item.label}
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                      active
                        ? 'bg-blue-700 text-white shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0B1221] h-full overflow-y-auto p-4 space-y-5 border-r border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-sm font-extrabold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-orange-500" />
                Admin Studio
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close admin sidebar"
                className="p-1.5 rounded-lg text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {SIDEBAR_GROUPS.map((grp) => (
              <div key={grp.group} className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {grp.group}
                </p>
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium ${
                        tab === item.id
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Responsive Admin Header */}
        <header className="h-14 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B1221]/95 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              {activeTabLabel}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0 text-xs">
            {isPreviewMode && (
              <Link
                to="/"
                className="px-3 py-1.5 rounded-lg bg-orange-500 text-slate-950 font-bold"
              >
                Live Draft Preview Active
              </Link>
            )}
            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <span className="hidden md:inline text-slate-500 truncate max-w-[180px]">
              {user.email}
            </span>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl w-full">
          {/* 1. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                    FREETOOL Control Overview
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real-time inventory, moderation status, and Firestore operations.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        title: 'Purge Legacy Application Listings',
                        description:
                          'Delete all existing application records from Firestore without affecting AI tools, software, users, or auth records?',
                        confirmLabel: 'Purge Applications',
                        action: async () => {
                          await purgeApplicationListings();
                          await loadWorkspaceData();
                        },
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clean Legacy App Listings
                  </button>

                  <button
                    type="button"
                    onClick={() => void seedInitialCatalogToFirestore()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold"
                  >
                    <Database className="w-3.5 h-3.5" />
                    Sync Categories & Starter Catalog
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-5">
                  <span className="text-xs text-slate-500">Applications</span>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                    {stats.apps.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-5">
                  <span className="text-xs text-slate-500">AI Tools &amp; Software</span>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                    {stats.aiTools.length + stats.software.length + stats.projects.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-5">
                  <span className="text-xs text-slate-500">Registered Users</span>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                    {usersList.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-5">
                  <span className="text-xs text-slate-500">Pending Moderation</span>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-orange-500">
                    {stats.totalModeration}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => openAddListing('application')}
                  className="text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] hover:border-blue-500 transition-colors space-y-1"
                >
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    + Publish New Application
                  </p>
                  <p className="text-slate-500">Add a mobile or desktop app with screenshots &amp; checksums.</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('customization')}
                  className="text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] hover:border-blue-500 transition-colors space-y-1"
                >
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Website Customization Studio
                  </p>
                  <p className="text-slate-500">Edit homepage sections, colors, logos, and preview live.</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('security')}
                  className="text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] hover:border-blue-500 transition-colors space-y-1"
                >
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Admin Gate &amp; Lockout Status
                  </p>
                  <p className="text-slate-500">
                    Entry secret: {securityStatus?.secretConfigured ? 'Env Secret Active' : 'Server Digest Active'}
                  </p>
                </button>
              </div>

              <CatalogDistributionChart listings={allListings} categories={categories} />
            </div>
          )}

          {/* 2. APPLICATIONS */}
          {tab === 'applications' && (
            <AdminCatalogTable
              title="Applications Management"
              subtitle="Add, edit, feature, hide, restore, or delete applications with screenshots, versions, and download links."
              items={stats.apps}
              emptyMessage="No applications yet. Add your first verified application or keep the public empty state clean."
              addLabel="Add Application"
              defaultType="application"
              showPurgeApps
              onPurgeApps={() =>
                setConfirmState({
                  title: 'Purge All Application Listings',
                  description:
                    'This removes all application documents from Firestore without touching AI tools, software, projects, or user accounts.',
                  confirmLabel: 'Delete All Apps',
                  action: async () => {
                    await purgeApplicationListings();
                    await loadWorkspaceData();
                  },
                })
              }
              onAddNew={openAddListing}
              onEdit={openEditListing}
              onToggleField={handleToggleListingFlag}
              onChangeStatus={handleListingStatus}
              onRequestDelete={(item) =>
                setConfirmState({
                  title: `Delete "${item.name}"?`,
                  description: 'This permanently deletes the application record from Firestore.',
                  confirmLabel: 'Delete Permanently',
                  action: async () => {
                    await deleteListingAdmin(item.id);
                    await loadWorkspaceData();
                  },
                })
              }
            />
          )}

          {/* 3. AI TOOLS */}
          {tab === 'ai_tools' && (
            <AdminCatalogTable
              title="AI Tools Management"
              subtitle="Manage local LLMs, AI coding copilots, image enhancers, and automation utilities."
              items={stats.aiTools}
              emptyMessage="No AI tools found."
              addLabel="Add AI Tool"
              defaultType="ai_tool"
              onAddNew={openAddListing}
              onEdit={openEditListing}
              onToggleField={handleToggleListingFlag}
              onChangeStatus={handleListingStatus}
              onRequestDelete={(item) =>
                setConfirmState({
                  title: `Delete "${item.name}"?`,
                  description: 'Permanently delete this AI tool listing?',
                  confirmLabel: 'Delete',
                  action: async () => {
                    await deleteListingAdmin(item.id);
                    await loadWorkspaceData();
                  },
                })
              }
            />
          )}

          {/* 4. SOFTWARE */}
          {tab === 'software' && (
            <AdminCatalogTable
              title="Software Management"
              subtitle="Manage native Windows, macOS, and Linux utilities."
              items={stats.software}
              emptyMessage="No desktop software found."
              addLabel="Add Software"
              defaultType="software"
              onAddNew={openAddListing}
              onEdit={openEditListing}
              onToggleField={handleToggleListingFlag}
              onChangeStatus={handleListingStatus}
              onRequestDelete={(item) =>
                setConfirmState({
                  title: `Delete "${item.name}"?`,
                  description: 'Permanently delete this software listing?',
                  confirmLabel: 'Delete',
                  action: async () => {
                    await deleteListingAdmin(item.id);
                    await loadWorkspaceData();
                  },
                })
              }
            />
          )}

          {/* 5. PROJECTS (Open Source & Web Apps) */}
          {tab === 'projects' && (
            <AdminCatalogTable
              title="Open-Source & Web App Projects"
              subtitle="Manage open-source repositories and isolated web applications."
              items={stats.projects}
              emptyMessage="No projects found."
              addLabel="Add Project"
              defaultType="open_source"
              onAddNew={openAddListing}
              onEdit={openEditListing}
              onToggleField={handleToggleListingFlag}
              onChangeStatus={handleListingStatus}
              onRequestDelete={(item) =>
                setConfirmState({
                  title: `Delete "${item.name}"?`,
                  description: 'Permanently delete this project listing?',
                  confirmLabel: 'Delete',
                  action: async () => {
                    await deleteListingAdmin(item.id);
                    await loadWorkspaceData();
                  },
                })
              }
            />
          )}

          {/* 6. CATEGORIES */}
          {tab === 'categories' && (
            <div className="space-y-6 text-xs">
              <form
                onSubmit={handleSaveCategory}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Add / Edit Category
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    placeholder="English Name"
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                  <input
                    type="text"
                    value={catNameSi}
                    onChange={(e) => setCatNameSi(e.target.value)}
                    placeholder="Sinhala Name (සිංහල)"
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                  <input
                    type="number"
                    value={catOrder}
                    onChange={(e) => setCatOrder(Number(e.target.value))}
                    placeholder="Display Order"
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={catDescEn}
                    onChange={(e) => setCatDescEn(e.target.value)}
                    placeholder="Category description"
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                  <select
                    value={catParentId}
                    onChange={(e) => setCatParentId(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  >
                    <option value="">Top-level Category</option>
                    {categories.filter((c) => !c.parentId).map((c) => (
                      <option key={c.id} value={c.id}>Subcategory of {c.nameEn}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="px-4 py-2 rounded-xl bg-blue-700 text-white font-semibold">
                  Save Category
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-3">
                <h3 className="font-display text-base font-bold">Configured Categories ({categories.length})</h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {categories.map((cat: Category) => (
                    <div key={cat.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">{cat.nameEn}</span>
                        <span className="text-slate-400"> · {cat.nameSi}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void saveCategory({ ...cat, enabled: !cat.enabled })}
                          className="text-blue-600 dark:text-cyan-400 font-semibold hover:underline"
                        >
                          {cat.enabled ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Delete category "${cat.nameEn}"?`,
                              description: 'Listings assigned to this category will need reassignment.',
                              confirmLabel: 'Delete Category',
                              action: async () => {
                                await deleteCategory(cat.id);
                              },
                            })
                          }
                          className="text-rose-600 font-semibold hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. USERS */}
          {tab === 'users' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Users &amp; Role Management ({usersList.length})
                </h2>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search email or UID..."
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {usersList
                  .filter(
                    (u) =>
                      !userSearch ||
                      (u.email || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                      u.uid.includes(userSearch)
                  )
                  .map((u) => (
                    <div key={u.uid} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{u.email || u.uid}</p>
                        <p className="text-slate-500">
                          Role: <strong className="text-slate-700 dark:text-slate-300">{u.role}</strong> · Status: {u.accountStatus}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleAssignAdminRole(u.uid, 'moderator')}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
                        >
                          Make Moderator
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAssignAdminRole(u.uid, 'admin')}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
                        >
                          Make Admin
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleUserStatus(u, u.accountStatus === 'active' ? 'suspended' : 'active')
                          }
                          className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold"
                        >
                          {u.accountStatus === 'active' ? 'Suspend' : 'Restore'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Ban user ${u.email || u.uid}?`,
                              description: 'Banned accounts lose publishing and review privileges.',
                              confirmLabel: 'Ban Account',
                              action: async () => {
                                await handleUserStatus(u, 'banned');
                              },
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold"
                        >
                          Ban
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 8. DEVELOPERS */}
          {tab === 'developers' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4 text-xs">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Developer &amp; Contributor Profiles ({developersList.length})
              </h2>
              {developersList.length === 0 ? (
                <p className="text-slate-500">No public developer profiles loaded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {developersList.map((dev) => (
                    <div key={dev.uid} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <Link
                          to={`/u/${dev.username}`}
                          className="font-bold text-slate-900 dark:text-white hover:underline"
                        >
                          {dev.displayName} (@{dev.username})
                        </Link>
                        <p className="text-slate-500">
                          {dev.isVerifiedContributor ? 'Verified Contributor' : 'Standard Contributor'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleToggleVerifiedDev(dev)}
                        className={`px-3 py-1.5 rounded-lg font-semibold ${
                          dev.isVerifiedContributor
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {dev.isVerifiedContributor ? 'Verified' : 'Verify Contributor'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 9. SUBMISSIONS */}
          {tab === 'submissions' && (
            <AdminSubmissionsBanner
              submissions={stats.submissions}
              onApprove={(id) => void handleListingStatus(id, 'published')}
              onReject={(id) => void handleListingStatus(id, 'rejected')}
              onEdit={openEditListing}
            />
          )}

          {/* 10. MODERATION */}
          {tab === 'moderation' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4 text-xs">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Moderation &amp; Community Reports ({reports.length})
              </h2>
              {reports.length === 0 ? (
                <p className="text-slate-500">No community reports submitted.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reports.map((rep) => (
                    <div key={rep.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          [{rep.targetType}] {rep.reason} — Status: {rep.status}
                        </p>
                        <p className="text-slate-500">{rep.details || 'No additional details supplied.'}</p>
                      </div>
                      {rep.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleReportAction(rep, 'resolved')}
                            className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleReportAction(rep, 'dismissed')}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 11. REVIEWS */}
          {tab === 'reviews' && (
            <AdminReviewsPanel
              reviews={reviewsList}
              onToggleStatus={async (rev) => {
                const nextStatus = rev.status === 'hidden' ? 'published' : 'hidden';
                await updateDoc(doc(db, 'listings', rev.listingId, 'reviews', rev.userId), {
                  status: nextStatus,
                  updatedAt: serverTimestamp(),
                });
                await loadWorkspaceData();
                notifyToast(`Review ${nextStatus}.`, 'info');
              }}
              onDelete={(rev) =>
                setConfirmState({
                  title: 'Delete Review?',
                  description: `Remove review by ${rev.displayName} on ${rev.listingName}?`,
                  confirmLabel: 'Delete Review',
                  action: async () => {
                    await deleteDoc(doc(db, 'listings', rev.listingId, 'reviews', rev.userId));
                    await loadWorkspaceData();
                    notifyToast('Review deleted.', 'info');
                  },
                })
              }
            />
          )}

          {/* 12. COMMENTS */}
          {tab === 'comments' && (
            <AdminCommentsPanel
              comments={commentsList}
              onToggleStatus={async (com) => {
                const nextStatus = com.status === 'hidden' ? 'published' : 'hidden';
                await updateDoc(doc(db, 'listings', com.listingId, 'comments', com.id), {
                  status: nextStatus,
                  updatedAt: serverTimestamp(),
                });
                await loadWorkspaceData();
                notifyToast(`Comment ${nextStatus}.`, 'info');
              }}
              onDelete={(com) =>
                setConfirmState({
                  title: 'Delete Comment?',
                  description: `Remove comment by ${com.displayName}?`,
                  confirmLabel: 'Delete Comment',
                  action: async () => {
                    await deleteDoc(doc(db, 'listings', com.listingId, 'comments', com.id));
                    await loadWorkspaceData();
                    notifyToast('Comment deleted.', 'info');
                  },
                })
              }
            />
          )}

          {/* 13. DOWNLOADS */}
          {tab === 'downloads' && <AdminDownloadsPanel listings={allListings} />}

          {/* 14. FILE MANAGEMENT */}
          {tab === 'files' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4 text-xs">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Quarantined &amp; Uploaded Files ({files.length})
              </h2>
              {files.length === 0 ? (
                <p className="text-slate-500">No binary packages uploaded to quarantine yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {files.map((f) => (
                    <div key={f.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {f.fileName} ({(f.sizeBytes / 1024).toFixed(1)} KB)
                        </p>
                        <p className="text-slate-500 font-mono">
                          State: {f.scanState} · SHA-256: {f.checksumSha256?.slice(0, 18) || 'none'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleFileReview(f, 'manual_approved')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                        >
                          Approve Release
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleFileReview(f, 'rejected')}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 15. WEBSITE CUSTOMIZATION OVERVIEW */}
          {tab === 'customization' && (
            <AdminCustomizationOverview
              isPreviewMode={isPreviewMode}
              onNavigateTab={(target) => setTab(target)}
              onDiscardPreview={discardPreview}
            />
          )}

          {/* 16. HOMEPAGE BUILDER */}
          {tab === 'homepage_builder' && (
            <AdminHomepageBuilderPanel
              draft={homeDraft}
              setDraft={setHomeDraft}
              isPreviewActive={Boolean(previewDraft?.homepage)}
              onPreview={(d) => setPreviewSection('homepage', d)}
              onDiscard={discardPreview}
              onSave={() =>
                saveSiteConfig(
                  'homepage',
                  homeDraft as unknown as Record<string, unknown>,
                  'Published updated homepage section order and headings.'
                )
              }
            />
          )}

          {/* 17. BRANDING */}
          {tab === 'branding' && (
            <AdminBrandingPanel
              draft={brandDraft}
              setDraft={setBrandDraft}
              isPreviewActive={Boolean(previewDraft?.branding)}
              onPreview={(d) => setPreviewSection('branding', d)}
              onDiscard={discardPreview}
              onSave={() =>
                saveSiteConfig(
                  'branding',
                  brandDraft as unknown as Record<string, unknown>,
                  'Published branding, logo, favicon, and color palette updates.'
                )
              }
            />
          )}

          {/* 18 & 19. ADVERTISEMENTS & SPONSORED LISTINGS */}
          {(tab === 'advertisements' || tab === 'sponsored') && (
            <AdminAdsAndSponsoredPanel
              mode={tab}
              advertisements={advertisements}
              listings={allListings}
              onSaveAd={saveAdvertisement}
              onDeleteAd={(ad) =>
                setConfirmState({
                  title: `Delete advertisement "${ad.title}"?`,
                  description: 'Remove this advertisement campaign permanently?',
                  confirmLabel: 'Delete Campaign',
                  action: async () => {
                    await deleteAdvertisement(ad.id);
                  },
                })
              }
              onToggleListingFlag={handleToggleListingFlag}
              onUpdateSponsorLabel={async (id, label) => {
                await updateDoc(doc(db, 'listings', id), {
                  sponsorLabel: label,
                  updatedAt: serverTimestamp(),
                });
                await loadWorkspaceData();
                notifyToast('Sponsor label updated.', 'success');
              }}
            />
          )}

          {/* 20 & 21. DONATIONS & SEO */}
          {(tab === 'donations' || tab === 'seo') && (
            <AdminDonationsAndSeoPanel
              mode={tab}
              donDraft={donDraft}
              setDonDraft={setDonDraft}
              seoDraft={seoDraft}
              setSeoDraft={setSeoDraft}
              previewDraft={previewDraft}
              onPreview={setPreviewSection}
              onDiscard={discardPreview}
              onSaveDonations={() =>
                saveSiteConfig(
                  'donations',
                  donDraft as unknown as Record<string, unknown>,
                  'Published donation & bank support settings.'
                )
              }
              onSaveSeo={() =>
                saveSiteConfig(
                  'seo',
                  seoDraft as unknown as Record<string, unknown>,
                  'Published SEO metadata and indexing rules.'
                )
              }
            />
          )}

          {/* 22 & 26. LANGUAGES & GENERAL SETTINGS */}
          {(tab === 'languages' || tab === 'general_settings') && (
            <AdminLanguagesAndGeneralPanel
              mode={tab === 'languages' ? 'languages' : 'general_settings'}
              brandDraft={brandDraft}
              setBrandDraft={setBrandDraft}
              navDraft={navDraft}
              setNavDraft={setNavDraft}
              customTranslations={customTranslations}
              previewDraft={previewDraft}
              onPreview={setPreviewSection}
              onDiscard={discardPreview}
              onSaveTranslations={saveCustomTranslations}
              onSaveGeneral={async () => {
                await saveSiteConfig(
                  'branding',
                  brandDraft as unknown as Record<string, unknown>,
                  'Published general theme, announcement, and maintenance settings.'
                );
                await saveSiteConfig(
                  'navigation',
                  navDraft as unknown as Record<string, unknown>,
                  'Published navigation and footer link configuration.'
                );
              }}
            />
          )}

          {/* 23. SECURITY SETTINGS */}
          {tab === 'security' && (
            <div className="space-y-6 text-xs">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <KeyRound className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
                      Secret Admin Gate &amp; Access Security
                    </h2>
                    <p className="text-slate-500 mt-0.5">
                      Server-side 4-digit entry validation protected by rate limiting and temporary IP lockouts.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleClearLockouts()}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-900"
                  >
                    Clear Temporary Lockouts
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500">FREETOOL_ADMIN_ENTRY_CODE</span>
                    <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                      {securityStatus?.secretConfigured
                        ? 'Configured via Server Environment'
                        : 'Using Server-Side Initial Owner Digest'}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500">Rate Limit Threshold</span>
                    <p className="mt-1 font-semibold text-slate-900 dark:text-white tabular-nums">
                      {securityStatus?.maxAttempts || 5} attempts / {securityStatus?.lockoutMinutes || 15} min lockout
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500">Firebase Owner Verification</span>
                    <p className="mt-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      Required (Role + Claims Enforced)
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={brandDraft.allowRegistrations}
                      onChange={(e) =>
                        setBrandDraft({ ...brandDraft, allowRegistrations: e.target.checked })
                      }
                    />
                    Allow New Public Account Registrations
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="font-semibold">Max Release Upload Size (MB):</label>
                    <input
                      type="number"
                      min={5}
                      max={500}
                      value={brandDraft.maxUploadMb}
                      onChange={(e) =>
                        setBrandDraft({ ...brandDraft, maxUploadMb: Number(e.target.value) || 100 })
                      }
                      className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void saveSiteConfig(
                          'branding',
                          brandDraft as unknown as Record<string, unknown>,
                          'Updated registration and upload security policy.'
                        )
                      }
                      className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
                    >
                      Save Policy
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 24. ANALYTICS */}
          {tab === 'analytics' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-5 text-xs">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
                  Authentic Catalog Analytics
                </h2>
                <p className="text-slate-500 mt-0.5">
                  Computed directly from live Firestore records — zero simulated traffic or inflated metrics.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'AI Tools', count: stats.aiTools.length },
                  { label: 'Software', count: stats.software.length },
                  { label: 'Applications', count: stats.apps.length },
                  { label: 'Web Apps', count: allListings.filter((l) => l.type === 'web_app').length },
                  { label: 'Open Source', count: allListings.filter((l) => l.type === 'open_source').length },
                ].map((metric) => (
                  <div key={metric.label} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500">{metric.label}</span>
                    <p className="mt-1 font-display text-xl font-extrabold tabular-nums">
                      {metric.count}
                    </p>
                  </div>
                ))}
              </div>

              <CatalogDistributionChart listings={allListings} categories={categories} />
            </div>
          )}

          {/* 25. AUDIT LOGS */}
          {tab === 'audit_logs' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <History className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
                  Administrator Audit Logs ({auditLogs.length})
                </h2>
                <input
                  type="search"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter actions or actor..."
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>

              {auditLogs.length === 0 ? (
                <p className="text-slate-500">No audit log records yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {auditLogs
                    .filter(
                      (log) =>
                        !auditSearch ||
                        log.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
                        log.summary.toLowerCase().includes(auditSearch.toLowerCase())
                    )
                    .map((log) => (
                      <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-blue-700 dark:text-cyan-400">
                            {log.action}
                          </span>{' '}
                          <span className="text-slate-700 dark:text-slate-300">— {log.summary}</span>
                        </div>
                        <span className="text-slate-400 shrink-0 font-mono">
                          {log.actorEmail || log.actorId}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Full Application & Tool Add/Edit Modal */}
      <AdminListingModal
        open={listingModalOpen}
        initialListing={editingListing}
        defaultType={modalDefaultType}
        categories={categories}
        onClose={() => setListingModalOpen(false)}
        onSave={async (payload) => {
          await saveListingAdmin(payload);
          await loadWorkspaceData();
        }}
      />

      {/* Destructive Action Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        busy={confirmBusy}
        onConfirm={runConfirmed}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
