export type LanguageCode = 'en' | 'si';
export type ThemeMode = 'light' | 'dark' | 'system';

export type UserRole =
  | 'visitor'
  | 'user'
  | 'trusted_contributor'
  | 'moderator'
  | 'admin'
  | 'owner';

export type AccountStatus = 'active' | 'suspended' | 'banned';

export type ListingType =
  | 'ai_tool'
  | 'software'
  | 'application'
  | 'web_app'
  | 'open_source';

export type PricingModel =
  | 'completely_free'
  | 'open_source'
  | 'freeware'
  | 'freemium'
  | 'paid';

export type ListingStatus =
  | 'published'
  | 'flagged'
  | 'hidden'
  | 'rejected'
  | 'draft';

export type ScanState =
  | 'not_required'
  | 'quarantined'
  | 'scanning'
  | 'clean'
  | 'flagged'
  | 'manual_review'
  | 'rejected'
  | 'manual_approved';

export type DownloadMethod = 'hosted' | 'github' | 'external';

export interface UserPrivate {
  uid: string;
  email?: string;
  role: Exclude<UserRole, 'visitor'>;
  accountStatus: AccountStatus;
  preferredLanguage?: LanguageCode;
  preferredTheme?: ThemeMode;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProfile {
  uid: string;
  username: string;
  displayName: string;
  photoURL?: string;
  bio?: string;
  location?: string;
  website?: string;
  githubUrl?: string;
  publishedCount?: number;
  followerCount?: number;
  isVerifiedContributor?: boolean;
  joinedAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameSi: string;
  descriptionEn?: string;
  descriptionSi?: string;
  iconName?: string;
  imageUrl?: string;
  parentId?: string;
  order: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Listing {
  id: string;
  slug: string;
  type: ListingType;
  name: string;
  shortDesc: string;
  shortDescSi?: string;
  longDesc: string;
  longDescSi?: string;
  categoryId: string;
  subcategoryId?: string;
  tags: string[];
  platforms: string[];
  pricingModel: PricingModel;
  license?: string;
  ownerId: string;
  ownerUsername?: string;
  ownerName?: string;
  logoUrl?: string;
  coverUrl?: string;
  screenshots?: string[];
  previewVideoUrl?: string;
  previewGifUrl?: string;
  features?: string[];
  officialUrl?: string;
  githubUrl?: string;
  docsUrl?: string;
  demoUrl?: string;
  downloadUrl?: string;
  latestVersion?: string;
  fileSizeLabel?: string;
  checksumSha256?: string;
  systemRequirements?: string;
  installInstructions?: string;
  changelog?: string;
  status: ListingStatus;
  moderationNote?: string;
  isFeatured?: boolean;
  isSponsored?: boolean;
  sponsorLabel?: string;
  viewCount: number;
  downloadCount: number;
  ratingAvg: number;
  ratingCount: number;
  favoriteCount: number;
  likeCount: number;
  rightConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Release {
  id: string;
  ownerId: string;
  version: string;
  notes?: string;
  platform: string;
  downloadMethod: DownloadMethod;
  downloadUrl?: string;
  fileName?: string;
  fileSizeBytes?: number;
  checksumSha256?: string;
  scanState: ScanState;
  scanProvider?: string;
  createdAt: string;
}

export interface Review {
  userId: string;
  displayName: string;
  rating: number;
  title?: string;
  body: string;
  status: 'published' | 'hidden';
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  displayName: string;
  body: string;
  parentId?: string;
  status: 'published' | 'hidden';
  createdAt: string;
  updatedAt: string;
}

export interface FavoriteItem {
  listingId: string;
  listType: 'favorite' | 'wishlist';
  listingName?: string;
  listingSlug?: string;
  createdAt: string;
}

export interface DownloadHistoryEntry {
  id: string;
  listingId: string;
  listingName: string;
  listingSlug?: string;
  version?: string;
  platform?: string;
  downloadedAt: string;
}

export interface AppNotification {
  id: string;
  type: 'release' | 'comment' | 'review' | 'moderation' | 'announcement' | 'security';
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ReportItem {
  id: string;
  targetType: 'listing' | 'comment' | 'review' | 'user';
  targetId: string;
  listingId?: string;
  reporterId: string;
  reason: string;
  details?: string;
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UploadedFileRecord {
  id: string;
  ownerId: string;
  listingId?: string;
  releaseId?: string;
  fileName: string;
  mimeType?: string;
  sizeBytes: number;
  storagePath?: string;
  checksumSha256?: string;
  scanState: ScanState;
  scanDetails?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrandingConfig {
  id: 'branding';
  siteName: string;
  taglineEn: string;
  taglineSi: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  defaultTheme: ThemeMode;
  defaultLanguage: LanguageCode;
  maintenanceMode: boolean;
  maintenanceMessageEn: string;
  maintenanceMessageSi: string;
  allowRegistrations: boolean;
  maxUploadMb: number;
  announcementEnabled: boolean;
  announcementTextEn: string;
  announcementTextSi: string;
  announcementLink: string;
  updatedAt: string;
}

export interface HomepageSectionConfig {
  id: string;
  type:
    | 'hero'
    | 'categories'
    | 'ai_tools'
    | 'software'
    | 'open_source'
    | 'web_apps'
    | 'apps'
    | 'trending'
    | 'latest'
    | 'featured'
    | 'community'
    | 'promo'
    | 'donations';
  titleEn: string;
  titleSi: string;
  subtitleEn: string;
  subtitleSi: string;
  enabled: boolean;
  order: number;
  maxItems: number;
}

export interface HomepageConfig {
  id: 'homepage';
  sections: HomepageSectionConfig[];
  promoTitleEn: string;
  promoTitleSi: string;
  promoDescEn: string;
  promoDescSi: string;
  promoButtonUrl: string;
  updatedAt: string;
}

export interface NavLinkItem {
  id: string;
  labelEn: string;
  labelSi: string;
  path: string;
  external?: boolean;
  enabled: boolean;
}

export interface NavigationConfig {
  id: 'navigation';
  headerItems: NavLinkItem[];
  footerItems: NavLinkItem[];
  contactEmail: string;
  githubOrgUrl: string;
  footerNoteEn?: string;
  footerNoteSi?: string;
  updatedAt: string;
}

export interface SeoConfig {
  id: 'seo';
  globalTitle: string;
  metaDescription: string;
  ogImageUrl: string;
  canonicalBaseUrl: string;
  robotsAllow: boolean;
  sitemapEnabled: boolean;
  updatedAt: string;
}

export interface DonationConfig {
  id: 'donations';
  enabled: boolean;
  titleEn: string;
  titleSi: string;
  messageEn: string;
  messageSi: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  branch: string;
  transferInstructions: string;
  contactDetails: string;
  updatedAt: string;
}

export interface Advertisement {
  id: string;
  title: string;
  placement: 'hero_banner' | 'directory_inline' | 'sidebar' | 'footer';
  sponsorName: string;
  imageUrl?: string;
  targetUrl: string;
  enabled: boolean;
  impressions: number;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface SearchFilters {
  query?: string;
  type?: ListingType | 'all';
  categoryId?: string;
  subcategoryId?: string;
  pricingModel?: PricingModel | 'all';
  platform?: string;
  sortBy?: 'trending' | 'latest' | 'most_downloaded' | 'highest_rated';
  featuredOnly?: boolean;
  sponsoredOnly?: boolean;
  page?: number;
  pageSize?: number;
}
