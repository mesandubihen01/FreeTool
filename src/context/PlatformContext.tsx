import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase.ts';
import {
  DEFAULT_BRANDING,
  DEFAULT_DONATION,
  DEFAULT_HOMEPAGE,
  DEFAULT_NAVIGATION,
  DEFAULT_SEO,
  INITIAL_CATEGORIES,
  INITIAL_LISTINGS,
} from '../data/seedCatalog.ts';
import { DEFAULT_TRANSLATIONS } from '../lib/i18n.ts';
import type {
  Advertisement,
  AppNotification,
  AuditLogEntry,
  BrandingConfig,
  Category,
  Comment,
  DonationConfig,
  DownloadHistoryEntry,
  FavoriteItem,
  HomepageConfig,
  LanguageCode,
  Listing,
  NavigationConfig,
  PublicProfile,
  ReportItem,
  Review,
  SeoConfig,
  ThemeMode,
  UploadedFileRecord,
  UserPrivate,
  UserRole,
} from '../types/index.ts';

interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  message: string;
}

export interface SitePreviewDraft {
  branding?: BrandingConfig;
  homepage?: HomepageConfig;
  navigation?: NavigationConfig;
  seo?: SeoConfig;
  donations?: DonationConfig;
}

export interface ModeratedReviewItem extends Review {
  listingId: string;
  listingName: string;
}

export interface ModeratedCommentItem extends Comment {
  listingId: string;
  listingName: string;
}

interface PlatformContextValue {
  authReady: boolean;
  firebaseConnected: boolean;
  user: User | null;
  userPrivate: UserPrivate | null;
  publicProfile: PublicProfile | null;
  role: UserRole;
  isAdmin: boolean;
  isModerator: boolean;
  secretModalOpen: boolean;
  setSecretModalOpen: (open: boolean) => void;
  adminGateToken: string | null;
  setAdminGateToken: (token: string | null) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  resolvedTheme: 'light' | 'dark';
  t: (key: string) => string;
  customTranslations: { en: Record<string, string>; si: Record<string, string> };
  saveCustomTranslations: (en: Record<string, string>, si: Record<string, string>) => Promise<void>;
  branding: BrandingConfig;
  homepage: HomepageConfig;
  navigation: NavigationConfig;
  seo: SeoConfig;
  donations: DonationConfig;
  publishedConfig: {
    branding: BrandingConfig;
    homepage: HomepageConfig;
    navigation: NavigationConfig;
    seo: SeoConfig;
    donations: DonationConfig;
  };
  previewDraft: SitePreviewDraft | null;
  isPreviewMode: boolean;
  setPreviewSection: <K extends keyof SitePreviewDraft>(
    key: K,
    draft: SitePreviewDraft[K]
  ) => void;
  discardPreview: () => void;
  advertisements: Advertisement[];
  categories: Category[];
  listings: Listing[];
  loadingCatalog: boolean;
  favorites: FavoriteItem[];
  downloadHistory: DownloadHistoryEntry[];
  notifications: AppNotification[];
  toasts: ToastMessage[];
  notifyToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  refreshCatalog: () => Promise<void>;
  seedInitialCatalogToFirestore: () => Promise<void>;
  purgeApplicationListings: () => Promise<number>;
  fetchAllListingsAdmin: () => Promise<Listing[]>;
  saveListingAdmin: (listing: Partial<Listing> & { id: string }) => Promise<void>;
  deleteListingAdmin: (listingId: string) => Promise<void>;
  toggleFavorite: (listing: Listing, listType: 'favorite' | 'wishlist') => Promise<void>;
  recordDownload: (listing: Listing, version?: string, platform?: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateMyProfile: (updates: Partial<PublicProfile>) => Promise<void>;
  saveSiteConfig: (
    configId: 'branding' | 'homepage' | 'navigation' | 'seo' | 'donations',
    payload: Record<string, unknown>,
    auditSummary: string
  ) => Promise<void>;
  saveCategory: (cat: Partial<Category> & { id: string }) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  saveAdvertisement: (ad: Partial<Advertisement> & { id: string }) => Promise<void>;
  deleteAdvertisement: (adId: string) => Promise<void>;
  logAdminAudit: (action: string, targetType: string, targetId: string, summary: string) => Promise<void>;
  fetchAdminData: () => Promise<{
    reports: ReportItem[];
    files: UploadedFileRecord[];
    users: UserPrivate[];
    developers: PublicProfile[];
    auditLogs: AuditLogEntry[];
  }>;
  fetchAllReviewsAndComments: (
    sourceListings: Listing[]
  ) => Promise<{ reviews: ModeratedReviewItem[]; comments: ModeratedCommentItem[] }>;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const OWNER_EMAIL = 'mesandub@gmail.com';
const LEGACY_REMOVED_APP_IDS = new Set(['lanka-unicode-kit']);

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseConnected, setFirebaseConnected] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivate | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null);
  const [adminRole, setAdminRole] = useState<UserRole | null>(null);

  // Hidden Admin Modal & In-Memory Gate Token (never persisted to localStorage)
  const [secretModalOpen, setSecretModalOpen] = useState(false);
  const [adminGateToken, setAdminGateToken] = useState<string | null>(null);

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('freetool_lang');
    return saved === 'si' ? 'si' : 'en';
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('freetool_theme');
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  });

  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  const [brandingState, setBranding] = useState<BrandingConfig>(DEFAULT_BRANDING);
  const [homepageState, setHomepage] = useState<HomepageConfig>(DEFAULT_HOMEPAGE);
  const [navigationState, setNavigation] = useState<NavigationConfig>(DEFAULT_NAVIGATION);
  const [seoState, setSeo] = useState<SeoConfig>(DEFAULT_SEO);
  const [donationsState, setDonations] = useState<DonationConfig>(DEFAULT_DONATION);
  const [previewDraft, setPreviewDraft] = useState<SitePreviewDraft | null>(null);

  const [advertisements, setAdvertisements] = useState<Advertisement[]>([]);
  const [customTranslations, setCustomTranslations] = useState<{
    en: Record<string, string>;
    si: Record<string, string>;
  }>({ en: {}, si: {} });

  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [listings, setListings] = useState<Listing[]>(INITIAL_LISTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [downloadHistory, setDownloadHistory] = useState<DownloadHistoryEntry[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Active site configuration respects live Preview Before Publish when enabled by an Admin
  const branding = previewDraft?.branding ?? brandingState;
  const homepage = previewDraft?.homepage ?? homepageState;
  const navigation = previewDraft?.navigation ?? navigationState;
  const seo = previewDraft?.seo ?? seoState;
  const donations = previewDraft?.donations ?? donationsState;
  const isPreviewMode = Boolean(previewDraft && Object.keys(previewDraft).length > 0);

  const publishedConfig = useMemo(
    () => ({
      branding: brandingState,
      homepage: homepageState,
      navigation: navigationState,
      seo: seoState,
      donations: donationsState,
    }),
    [brandingState, homepageState, navigationState, seoState, donationsState]
  );

  const setPreviewSection = useCallback(
    <K extends keyof SitePreviewDraft>(key: K, draft: SitePreviewDraft[K]) => {
      setPreviewDraft((prev) => ({ ...(prev || {}), [key]: draft }));
    },
    []
  );

  const discardPreview = useCallback(() => {
    setPreviewDraft(null);
  }, []);

  const notifyToast = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, tone, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const effective: 'light' | 'dark' =
        theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      setResolvedTheme(effective);
      document.documentElement.classList.toggle('dark', effective === 'dark');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--ft-primary', branding.primaryColor || '#1d4ed8');
    document.documentElement.style.setProperty('--ft-secondary', branding.secondaryColor || '#0b1221');
    document.documentElement.style.setProperty('--ft-accent', branding.accentColor || '#f97316');

    if (branding.faviconUrl) {
      const iconEl = document.querySelector('link[rel="icon"]');
      if (iconEl) {
        iconEl.setAttribute('href', branding.faviconUrl);
      }
    }
  }, [branding.primaryColor, branding.secondaryColor, branding.accentColor, branding.faviconUrl]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem('freetool_lang', lang);
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    localStorage.setItem('freetool_theme', mode);
  }, []);

  const t = useCallback(
    (key: string) => {
      const override = customTranslations[language]?.[key];
      if (override) return override;
      return (
        DEFAULT_TRANSLATIONS[language]?.[key] ||
        DEFAULT_TRANSLATIONS.en[key] ||
        key
      );
    },
    [language, customTranslations]
  );

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [catSnap, listSnap] = await Promise.all([
        getDocs(query(collection(db, 'categories'), orderBy('order', 'asc'), limit(100))),
        getDocs(
          query(
            collection(db, 'listings'),
            where('status', '==', 'published'),
            limit(120)
          )
        ),
      ]);

      if (!catSnap.empty) {
        setCategories(
          catSnap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as Category),
              id: d.id,
              createdAt: toIso(data.createdAt),
              updatedAt: toIso(data.updatedAt),
            };
          })
        );
      }

      if (!listSnap.empty) {
        const loaded = listSnap.docs
          .filter((d) => !LEGACY_REMOVED_APP_IDS.has(d.id))
          .map((d) => {
            const data = d.data();
            return {
              ...(data as Listing),
              id: d.id,
              createdAt: toIso(data.createdAt),
              updatedAt: toIso(data.updatedAt),
            };
          });
        setListings(loaded);
      }
    } catch (err) {
      console.warn('Using bundled initial catalog while Firestore initializes:', err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const loadSiteConfigs = useCallback(async () => {
    try {
      const configIds = ['branding', 'homepage', 'navigation', 'seo', 'donations', 'translations'] as const;
      const results = await Promise.allSettled(
        configIds.map((id) => getDoc(doc(db, 'siteConfig', id)))
      );

      results.forEach((res, idx) => {
        if (res.status === 'fulfilled' && res.value.exists()) {
          const id = configIds[idx];
          const data = res.value.data();
          if (id === 'branding') setBranding({ ...DEFAULT_BRANDING, ...data, id: 'branding', updatedAt: toIso(data.updatedAt) });
          if (id === 'homepage') {
            const savedSections = Array.isArray(data.sections) ? data.sections : [];
            const mergedSections = [
              ...savedSections,
              ...DEFAULT_HOMEPAGE.sections.filter(
                (def) => !savedSections.some((s: { type?: string }) => s.type === def.type)
              ),
            ];
            setHomepage({
              ...DEFAULT_HOMEPAGE,
              ...data,
              sections: mergedSections,
              id: 'homepage',
              updatedAt: toIso(data.updatedAt),
            });
          }
          if (id === 'navigation') setNavigation({ ...DEFAULT_NAVIGATION, ...data, id: 'navigation', updatedAt: toIso(data.updatedAt) });
          if (id === 'seo') setSeo({ ...DEFAULT_SEO, ...data, id: 'seo', updatedAt: toIso(data.updatedAt) });
          if (id === 'donations') setDonations({ ...DEFAULT_DONATION, ...data, id: 'donations', updatedAt: toIso(data.updatedAt) });
          if (id === 'translations') {
            setCustomTranslations({
              en: (data.en as Record<string, string>) || {},
              si: (data.si as Record<string, string>) || {},
            });
          }
        }
      });

      const adsSnap = await getDocs(
        query(collection(db, 'advertisements'), where('enabled', '==', true), limit(20))
      );
      if (!adsSnap.empty) {
        setAdvertisements(
          adsSnap.docs.map((d) => ({
            ...(d.data() as Advertisement),
            id: d.id,
            createdAt: toIso(d.data().createdAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        );
      }
    } catch {
      // Fall back silently to defaults
    }
  }, []);

  useEffect(() => {
    testConnection().then((ok) => setFirebaseConnected(ok));
    loadSiteConfigs();
    refreshCatalog();
  }, [loadSiteConfigs, refreshCatalog]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserPrivate(null);
        setPublicProfile(null);
        setAdminRole(null);
        setFavorites([]);
        setDownloadHistory([]);
        setNotifications([]);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const pubRef = doc(db, 'publicProfiles', firebaseUser.uid);
        const adminRef = doc(db, 'admins', firebaseUser.uid);

        const [userSnap, pubSnap, adminSnap] = await Promise.all([
          getDoc(userRef),
          getDoc(pubRef),
          getDoc(adminRef).catch(() => null),
        ]);

        if (!userSnap.exists()) {
          const newUser = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            role: 'user' as const,
            accountStatus: 'active' as const,
            preferredLanguage: language,
            preferredTheme: theme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newUser);
          setUserPrivate({
            ...newUser,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        } else {
          const d = userSnap.data();
          setUserPrivate({
            ...(d as UserPrivate),
            createdAt: toIso(d.createdAt),
            updatedAt: toIso(d.updatedAt),
          });
        }

        if (!pubSnap.exists()) {
          const baseName =
            firebaseUser.displayName?.trim() ||
            firebaseUser.email?.split('@')[0] ||
            'developer';
          const safeUsername = `${baseName
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, '')
            .slice(0, 24) || 'dev'}-${firebaseUser.uid.slice(0, 5)}`;
          const newPub = {
            uid: firebaseUser.uid,
            username: safeUsername,
            displayName: baseName.slice(0, 80),
            photoURL: firebaseUser.photoURL || '',
            bio: '',
            location: '',
            website: '',
            githubUrl: '',
            publishedCount: 0,
            followerCount: 0,
            isVerifiedContributor: false,
            joinedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(pubRef, newPub);
          setPublicProfile({
            ...newPub,
            joinedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        } else {
          const p = pubSnap.data();
          setPublicProfile({
            ...(p as PublicProfile),
            joinedAt: toIso(p.joinedAt),
            updatedAt: toIso(p.updatedAt),
          });
        }

        if (firebaseUser.email === OWNER_EMAIL && firebaseUser.emailVerified) {
          setAdminRole('owner');
        } else if (adminSnap && adminSnap.exists()) {
          setAdminRole((adminSnap.data().role as UserRole) || 'user');
        } else {
          setAdminRole('user');
        }

        const [favSnap, dlSnap, notifSnap] = await Promise.all([
          getDocs(query(collection(db, `users/${firebaseUser.uid}/favorites`), limit(100))),
          getDocs(
            query(
              collection(db, `users/${firebaseUser.uid}/downloadHistory`),
              orderBy('downloadedAt', 'desc'),
              limit(50)
            )
          ),
          getDocs(
            query(
              collection(db, `users/${firebaseUser.uid}/notifications`),
              orderBy('createdAt', 'desc'),
              limit(30)
            )
          ),
        ]);

        setFavorites(
          favSnap.docs.map((d) => ({
            ...(d.data() as FavoriteItem),
            listingId: d.id,
            createdAt: toIso(d.data().createdAt),
          }))
        );
        setDownloadHistory(
          dlSnap.docs.map((d) => ({
            ...(d.data() as DownloadHistoryEntry),
            id: d.id,
            downloadedAt: toIso(d.data().downloadedAt),
          }))
        );
        setNotifications(
          notifSnap.docs.map((d) => ({
            ...(d.data() as AppNotification),
            id: d.id,
            createdAt: toIso(d.data().createdAt),
          }))
        );
      } catch (err) {
        console.error('Auth hydration error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [language, theme]);

  const role: UserRole = useMemo(() => {
    if (!user) return 'visitor';
    if (adminRole) return adminRole;
    return userPrivate?.role || 'user';
  }, [user, adminRole, userPrivate]);

  const isAdmin = role === 'admin' || role === 'owner';
  const isModerator = isAdmin || role === 'moderator';

  const logAdminAudit = useCallback(
    async (action: string, targetType: string, targetId: string, summary: string) => {
      if (!user) return;
      const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const path = `auditLogs/${logId}`;
      try {
        await setDoc(doc(db, 'auditLogs', logId), {
          id: logId,
          actorId: user.uid,
          actorEmail: user.email || '',
          action: action.slice(0, 80),
          targetType: targetType.slice(0, 64),
          targetId: targetId.slice(0, 128),
          summary: summary.slice(0, 500),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user]
  );

  // Clean up any legacy seeded application record when an authenticated admin connects
  useEffect(() => {
    if (!isAdmin || !user) return;
    deleteDoc(doc(db, 'listings', 'lanka-unicode-kit')).catch(() => {});
  }, [isAdmin, user]);

  const purgeApplicationListings = useCallback(async () => {
    if (!isAdmin) {
      notifyToast('Only administrators can purge application listings.', 'error');
      return 0;
    }
    try {
      const appSnap = await getDocs(
        query(collection(db, 'listings'), where('type', '==', 'application'))
      );
      let count = 0;
      for (const appDoc of appSnap.docs) {
        await deleteDoc(doc(db, 'listings', appDoc.id));
        count += 1;
      }
      await deleteDoc(doc(db, 'listings', 'lanka-unicode-kit')).catch(() => {});
      setListings((prev) => prev.filter((item) => item.type !== 'application'));
      await logAdminAudit(
        'PURGE_APPLICATIONS',
        'listings',
        'application',
        `Cleared ${count} existing application listing(s) from Firestore.`
      );
      notifyToast(
        count > 0
          ? `Removed ${count} existing application listing(s) from Firestore.`
          : 'Applications collection is already clean.',
        'success'
      );
      return count;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'listings');
      return 0;
    }
  }, [isAdmin, logAdminAudit, notifyToast]);

  const fetchAllListingsAdmin = useCallback(async (): Promise<Listing[]> => {
    try {
      const snap = await getDocs(query(collection(db, 'listings'), limit(200)));
      if (snap.empty) return listings;
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Listing),
          id: d.id,
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      });
    } catch {
      return listings;
    }
  }, [listings]);

  const saveListingAdmin = useCallback(
    async (listingData: Partial<Listing> & { id: string }) => {
      if (!isModerator || !user) throw new Error('Administrator privileges required');
      const existing = listings.find((l) => l.id === listingData.id);
      const slug = (listingData.slug || listingData.id)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '');

      const payload: Record<string, unknown> = {
        id: listingData.id,
        slug: slug || listingData.id,
        type: listingData.type || existing?.type || 'application',
        name: listingData.name || existing?.name || 'Untitled',
        shortDesc: listingData.shortDesc ?? existing?.shortDesc ?? '',
        shortDescSi: listingData.shortDescSi ?? existing?.shortDescSi ?? '',
        longDesc: listingData.longDesc ?? existing?.longDesc ?? '',
        longDescSi: listingData.longDescSi ?? existing?.longDescSi ?? '',
        categoryId: listingData.categoryId || existing?.categoryId || categories[0]?.id || 'office-productivity',
        tags: listingData.tags ?? existing?.tags ?? [],
        platforms: listingData.platforms ?? existing?.platforms ?? ['Web'],
        pricingModel: listingData.pricingModel || existing?.pricingModel || 'completely_free',
        license: listingData.license ?? existing?.license ?? 'MIT',
        ownerId: existing?.ownerId || user.uid,
        ownerUsername: existing?.ownerUsername || publicProfile?.username || 'freetool-admin',
        ownerName: existing?.ownerName || publicProfile?.displayName || 'FREETOOL Admin',
        logoUrl: listingData.logoUrl ?? existing?.logoUrl ?? '',
        coverUrl: listingData.coverUrl ?? existing?.coverUrl ?? '/src/assets/images/showcase_open_source_1798549526025.jpg',
        screenshots: listingData.screenshots ?? existing?.screenshots ?? [],
        previewVideoUrl: listingData.previewVideoUrl ?? existing?.previewVideoUrl ?? '',
        previewGifUrl: listingData.previewGifUrl ?? existing?.previewGifUrl ?? '',
        features: listingData.features ?? existing?.features ?? [],
        officialUrl: listingData.officialUrl ?? existing?.officialUrl ?? '',
        githubUrl: listingData.githubUrl ?? existing?.githubUrl ?? '',
        docsUrl: listingData.docsUrl ?? existing?.docsUrl ?? '',
        demoUrl: listingData.demoUrl ?? existing?.demoUrl ?? '',
        downloadUrl: listingData.downloadUrl ?? existing?.downloadUrl ?? '',
        latestVersion: listingData.latestVersion ?? existing?.latestVersion ?? '1.0.0',
        fileSizeLabel: listingData.fileSizeLabel ?? existing?.fileSizeLabel ?? '',
        checksumSha256: listingData.checksumSha256 ?? existing?.checksumSha256 ?? '',
        systemRequirements: listingData.systemRequirements ?? existing?.systemRequirements ?? '',
        installInstructions: listingData.installInstructions ?? existing?.installInstructions ?? '',
        changelog: listingData.changelog ?? existing?.changelog ?? '',
        status: listingData.status || existing?.status || 'published',
        isFeatured: listingData.isFeatured ?? existing?.isFeatured ?? false,
        isSponsored: listingData.isSponsored ?? existing?.isSponsored ?? false,
        sponsorLabel: listingData.sponsorLabel ?? existing?.sponsorLabel ?? '',
        viewCount: existing?.viewCount ?? 0,
        downloadCount: existing?.downloadCount ?? 0,
        ratingAvg: existing?.ratingAvg ?? 0,
        ratingCount: existing?.ratingCount ?? 0,
        favoriteCount: existing?.favoriteCount ?? 0,
        likeCount: existing?.likeCount ?? 0,
        rightConfirmed: true,
        updatedAt: serverTimestamp(),
      };
      if (!existing) {
        payload.createdAt = serverTimestamp();
      }
      await setDoc(doc(db, 'listings', listingData.id), payload, { merge: true });
      await logAdminAudit(
        existing ? 'UPDATE_LISTING' : 'CREATE_LISTING',
        'listing',
        listingData.id,
        `${existing ? 'Updated' : 'Created'} ${payload.type}: ${payload.name}`
      );
      await refreshCatalog();
      notifyToast(`${payload.name} saved.`, 'success');
    },
    [isModerator, user, listings, categories, publicProfile, logAdminAudit, refreshCatalog, notifyToast]
  );

  const deleteListingAdmin = useCallback(
    async (listingId: string) => {
      if (!isAdmin) throw new Error('Administrator privileges required');
      await deleteDoc(doc(db, 'listings', listingId));
      setListings((prev) => prev.filter((l) => l.id !== listingId));
      await logAdminAudit('DELETE_LISTING', 'listing', listingId, `Deleted listing ${listingId}`);
      notifyToast('Listing deleted permanently.', 'info');
    },
    [isAdmin, logAdminAudit, notifyToast]
  );

  const seedInitialCatalogToFirestore = useCallback(async () => {
    if (!isAdmin || !user) {
      notifyToast('Only administrators can seed Firestore catalog.', 'error');
      return;
    }
    try {
      for (const cat of INITIAL_CATEGORIES) {
        await setDoc(doc(db, 'categories', cat.id), {
          id: cat.id,
          slug: cat.slug,
          nameEn: cat.nameEn,
          nameSi: cat.nameSi,
          descriptionEn: cat.descriptionEn || '',
          descriptionSi: cat.descriptionSi || '',
          iconName: cat.iconName || 'Folder',
          order: cat.order,
          enabled: cat.enabled,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const item of INITIAL_LISTINGS) {
        await setDoc(doc(db, 'listings', item.id), {
          ...item,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await logAdminAudit('SEED_CATALOG', 'system', 'initial_catalog', 'Synced categories and starter non-app listings to Firestore.');
      await refreshCatalog();
      notifyToast('Categories and starter non-app listings synced to Firestore.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'categories/listings');
    }
  }, [isAdmin, user, logAdminAudit, refreshCatalog, notifyToast]);

  const toggleFavorite = useCallback(
    async (listing: Listing, listType: 'favorite' | 'wishlist') => {
      if (!user) {
        notifyToast('Please sign in to save favorites or wishlist items.', 'info');
        return;
      }
      const existing = favorites.find((f) => f.listingId === listing.id && f.listType === listType);
      const favPath = `users/${user.uid}/favorites/${listing.id}`;
      try {
        if (existing) {
          await deleteDoc(doc(db, 'users', user.uid, 'favorites', listing.id));
          setFavorites((prev) => prev.filter((f) => !(f.listingId === listing.id && f.listType === listType)));
          notifyToast('Removed from your saved list.', 'info');
        } else {
          await setDoc(doc(db, 'users', user.uid, 'favorites', listing.id), {
            listingId: listing.id,
            listType,
            listingName: listing.name.slice(0, 120),
            listingSlug: listing.slug.slice(0, 120),
            createdAt: serverTimestamp(),
          });
          setFavorites((prev) => [
            ...prev.filter((f) => f.listingId !== listing.id),
            {
              listingId: listing.id,
              listType,
              listingName: listing.name,
              listingSlug: listing.slug,
              createdAt: new Date().toISOString(),
            },
          ]);
          if (listType === 'favorite') {
            await updateDoc(doc(db, 'listings', listing.id), {
              favoriteCount: increment(1),
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
          notifyToast(
            listType === 'favorite' ? 'Added to Favorites.' : 'Added to Wishlist.',
            'success'
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, favPath);
      }
    },
    [user, favorites, notifyToast]
  );

  const recordDownload = useCallback(
    async (listing: Listing, version?: string, platform?: string) => {
      setListings((prev) =>
        prev.map((item) =>
          item.id === listing.id
            ? { ...item, downloadCount: item.downloadCount + 1 }
            : item
        )
      );
      if (!user) return;
      const entryId = `dl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'downloadHistory', entryId), {
          listingId: listing.id,
          listingName: listing.name.slice(0, 120),
          listingSlug: listing.slug.slice(0, 120),
          version: (version || listing.latestVersion || '1.0').slice(0, 32),
          platform: (platform || listing.platforms[0] || 'Web').slice(0, 32),
          downloadedAt: serverTimestamp(),
        });
        setDownloadHistory((prev) => [
          {
            id: entryId,
            listingId: listing.id,
            listingName: listing.name,
            listingSlug: listing.slug,
            version: version || listing.latestVersion || '1.0',
            platform: platform || listing.platforms[0] || 'Web',
            downloadedAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        await updateDoc(doc(db, 'listings', listing.id), {
          downloadCount: increment(1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      } catch {
        // Non-fatal
      }
    },
    [user]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'notifications', id), { isRead: true });
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/notifications/${id}`);
      }
    },
    [user]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return;
    const unread = notifications.filter((n) => !n.isRead);
    await Promise.all(
      unread.map((n) =>
        updateDoc(doc(db, 'users', user.uid, 'notifications', n.id), { isRead: true }).catch(() => {})
      )
    );
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, [user, notifications]);

  const updateMyProfile = useCallback(
    async (updates: Partial<PublicProfile>) => {
      if (!user) throw new Error('Authentication required');
      const path = `publicProfiles/${user.uid}`;
      try {
        const cleanUpdates = {
          username: (updates.username || publicProfile?.username || 'developer')
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, '')
            .slice(0, 40),
          displayName: (updates.displayName || publicProfile?.displayName || 'Developer').slice(0, 80),
          photoURL: (updates.photoURL ?? publicProfile?.photoURL ?? '').slice(0, 512),
          bio: (updates.bio ?? publicProfile?.bio ?? '').slice(0, 600),
          location: (updates.location ?? publicProfile?.location ?? '').slice(0, 80),
          website: (updates.website ?? publicProfile?.website ?? '').slice(0, 300),
          githubUrl: (updates.githubUrl ?? publicProfile?.githubUrl ?? '').slice(0, 300),
          updatedAt: serverTimestamp(),
        };
        await updateDoc(doc(db, 'publicProfiles', user.uid), cleanUpdates);
        setPublicProfile((prev) =>
          prev
            ? { ...prev, ...cleanUpdates, updatedAt: new Date().toISOString() }
            : null
        );
        notifyToast('Profile updated successfully.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, publicProfile, notifyToast]
  );

  const saveSiteConfig = useCallback(
    async (
      configId: 'branding' | 'homepage' | 'navigation' | 'seo' | 'donations',
      payload: Record<string, unknown>,
      auditSummary: string
    ) => {
      if (!isAdmin) throw new Error('Administrator privileges required');
      const path = `siteConfig/${configId}`;
      try {
        await setDoc(doc(db, 'siteConfig', configId), {
          ...payload,
          id: configId,
          updatedAt: serverTimestamp(),
        });
        const now = new Date().toISOString();
        if (configId === 'branding') setBranding({ ...DEFAULT_BRANDING, ...payload, id: 'branding', updatedAt: now } as BrandingConfig);
        if (configId === 'homepage') setHomepage({ ...DEFAULT_HOMEPAGE, ...payload, id: 'homepage', updatedAt: now } as HomepageConfig);
        if (configId === 'navigation') setNavigation({ ...DEFAULT_NAVIGATION, ...payload, id: 'navigation', updatedAt: now } as NavigationConfig);
        if (configId === 'seo') setSeo({ ...DEFAULT_SEO, ...payload, id: 'seo', updatedAt: now } as SeoConfig);
        if (configId === 'donations') setDonations({ ...DEFAULT_DONATION, ...payload, id: 'donations', updatedAt: now } as DonationConfig);
        setPreviewDraft((prev) => {
          if (!prev) return null;
          const next = { ...prev };
          delete next[configId];
          return Object.keys(next).length > 0 ? next : null;
        });
        await logAdminAudit(`UPDATE_${configId.toUpperCase()}`, 'siteConfig', configId, auditSummary);
        notifyToast('Configuration published live.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [isAdmin, logAdminAudit, notifyToast]
  );

  const saveCustomTranslations = useCallback(
    async (en: Record<string, string>, si: Record<string, string>) => {
      if (!isAdmin) throw new Error('Administrator privileges required');
      await setDoc(doc(db, 'siteConfig', 'translations'), {
        id: 'translations',
        en,
        si,
        updatedAt: serverTimestamp(),
      });
      setCustomTranslations({ en, si });
      await logAdminAudit('UPDATE_TRANSLATIONS', 'siteConfig', 'translations', 'Updated English/Sinhala translation overrides.');
      notifyToast('Translations saved.', 'success');
    },
    [isAdmin, logAdminAudit, notifyToast]
  );

  const saveCategory = useCallback(
    async (cat: Partial<Category> & { id: string }) => {
      if (!isAdmin) throw new Error('Administrator privileges required');
      const existing = categories.find((c) => c.id === cat.id);
      const docPayload = {
        id: cat.id,
        slug: (cat.slug || cat.id).toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        nameEn: cat.nameEn || existing?.nameEn || 'Category',
        nameSi: cat.nameSi || existing?.nameSi || 'ප්‍රවර්ගය',
        descriptionEn: cat.descriptionEn ?? existing?.descriptionEn ?? '',
        descriptionSi: cat.descriptionSi ?? existing?.descriptionSi ?? '',
        iconName: cat.iconName || existing?.iconName || 'Folder',
        imageUrl: cat.imageUrl ?? existing?.imageUrl ?? '',
        parentId: cat.parentId ?? existing?.parentId ?? '',
        order: cat.order ?? existing?.order ?? categories.length + 1,
        enabled: cat.enabled ?? existing?.enabled ?? true,
        updatedAt: serverTimestamp(),
      };
      if (existing) {
        await setDoc(doc(db, 'categories', cat.id), { ...docPayload, createdAt: serverTimestamp() }, { merge: true });
      } else {
        await setDoc(doc(db, 'categories', cat.id), { ...docPayload, createdAt: serverTimestamp() });
      }
      await logAdminAudit(existing ? 'UPDATE_CATEGORY' : 'CREATE_CATEGORY', 'category', cat.id, `Saved category ${docPayload.nameEn}`);
      await refreshCatalog();
      notifyToast('Category saved.', 'success');
    },
    [isAdmin, categories, logAdminAudit, refreshCatalog, notifyToast]
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      if (!isAdmin) throw new Error('Administrator privileges required');
      await deleteDoc(doc(db, 'categories', categoryId));
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      await logAdminAudit('DELETE_CATEGORY', 'category', categoryId, `Deleted category ${categoryId}`);
      notifyToast('Category removed.', 'info');
    },
    [isAdmin, logAdminAudit, notifyToast]
  );

  const saveAdvertisement = useCallback(
    async (ad: Partial<Advertisement> & { id: string }) => {
      if (!isAdmin) throw new Error('Administrator privileges required');
      const payload = {
        id: ad.id,
        title: ad.title || 'Sponsored Placement',
        placement: ad.placement || 'directory_inline',
        sponsorName: ad.sponsorName || 'Partner',
        imageUrl: ad.imageUrl || '',
        targetUrl: ad.targetUrl || 'https://freetool.example.com',
        enabled: ad.enabled ?? true,
        impressions: ad.impressions ?? 0,
        clicks: ad.clicks ?? 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'advertisements', ad.id), payload, { merge: true });
      await loadSiteConfigs();
      await logAdminAudit('SAVE_AD', 'advertisement', ad.id, `Saved advertisement ${payload.title}`);
      notifyToast('Advertisement campaign saved.', 'success');
    },
    [isAdmin, loadSiteConfigs, logAdminAudit, notifyToast]
  );

  const deleteAdvertisement = useCallback(
    async (adId: string) => {
      if (!isAdmin) throw new Error('Administrator privileges required');
      await deleteDoc(doc(db, 'advertisements', adId));
      setAdvertisements((prev) => prev.filter((a) => a.id !== adId));
      await logAdminAudit('DELETE_AD', 'advertisement', adId, `Deleted advertisement ${adId}`);
      notifyToast('Advertisement deleted.', 'info');
    },
    [isAdmin, logAdminAudit, notifyToast]
  );

  const fetchAdminData = useCallback(async () => {
    const [repSnap, fileSnap, userSnap, devSnap, auditSnap] = await Promise.all([
      getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'uploadedFiles'), orderBy('createdAt', 'desc'), limit(50))),
      isAdmin
        ? getDocs(query(collection(db, 'users'), limit(100)))
        : Promise.resolve(null),
      getDocs(query(collection(db, 'publicProfiles'), limit(100))).catch(() => null),
      isAdmin
        ? getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(80)))
        : Promise.resolve(null),
    ]);

    return {
      reports: repSnap.docs.map((d) => ({
        ...(d.data() as ReportItem),
        id: d.id,
        createdAt: toIso(d.data().createdAt),
        updatedAt: toIso(d.data().updatedAt),
      })),
      files: fileSnap.docs.map((d) => ({
        ...(d.data() as UploadedFileRecord),
        id: d.id,
        createdAt: toIso(d.data().createdAt),
        updatedAt: toIso(d.data().updatedAt),
      })),
      users: userSnap
        ? userSnap.docs.map((d) => ({
            ...(d.data() as UserPrivate),
            uid: d.id,
            createdAt: toIso(d.data().createdAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        : [],
      developers: devSnap
        ? devSnap.docs.map((d) => ({
            ...(d.data() as PublicProfile),
            uid: d.id,
            joinedAt: toIso(d.data().joinedAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        : [],
      auditLogs: auditSnap
        ? auditSnap.docs.map((d) => ({
            ...(d.data() as AuditLogEntry),
            id: d.id,
            createdAt: toIso(d.data().createdAt),
          }))
        : [],
    };
  }, [isAdmin]);

  const fetchAllReviewsAndComments = useCallback(async (sourceListings: Listing[]) => {
    const reviews: ModeratedReviewItem[] = [];
    const comments: ModeratedCommentItem[] = [];
    const targetListings = sourceListings.slice(0, 25);

    await Promise.all(
      targetListings.map(async (item) => {
        try {
          const [revSnap, comSnap] = await Promise.all([
            getDocs(query(collection(db, `listings/${item.id}/reviews`), limit(25))),
            getDocs(query(collection(db, `listings/${item.id}/comments`), limit(25))),
          ]);
          revSnap.docs.forEach((d) => {
            const data = d.data();
            reviews.push({
              ...(data as Review),
              userId: d.id,
              listingId: item.id,
              listingName: item.name,
              createdAt: toIso(data.createdAt),
              updatedAt: toIso(data.updatedAt),
            });
          });
          comSnap.docs.forEach((d) => {
            const data = d.data();
            comments.push({
              ...(data as Comment),
              id: d.id,
              listingId: item.id,
              listingName: item.name,
              createdAt: toIso(data.createdAt),
              updatedAt: toIso(data.updatedAt),
            });
          });
        } catch {
          // Skip unseeded listings
        }
      })
    );
    return { reviews, comments };
  }, []);

  return (
    <PlatformContext.Provider
      value={{
        authReady,
        firebaseConnected,
        user,
        userPrivate,
        publicProfile,
        role,
        isAdmin,
        isModerator,
        secretModalOpen,
        setSecretModalOpen,
        adminGateToken,
        setAdminGateToken,
        language,
        setLanguage,
        theme,
        setTheme,
        resolvedTheme,
        t,
        customTranslations,
        saveCustomTranslations,
        branding,
        homepage,
        navigation,
        seo,
        donations,
        publishedConfig,
        previewDraft,
        isPreviewMode,
        setPreviewSection,
        discardPreview,
        advertisements,
        categories,
        listings,
        loadingCatalog,
        favorites,
        downloadHistory,
        notifications,
        toasts,
        notifyToast,
        dismissToast,
        refreshCatalog,
        seedInitialCatalogToFirestore,
        purgeApplicationListings,
        fetchAllListingsAdmin,
        saveListingAdmin,
        deleteListingAdmin,
        toggleFavorite,
        recordDownload,
        markNotificationRead,
        markAllNotificationsRead,
        updateMyProfile,
        saveSiteConfig,
        saveCategory,
        deleteCategory,
        saveAdvertisement,
        deleteAdvertisement,
        logAdminAudit,
        fetchAdminData,
        fetchAllReviewsAndComments,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
