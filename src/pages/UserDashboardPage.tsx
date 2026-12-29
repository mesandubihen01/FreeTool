import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  Download,
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
  Shield,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { usePlatform } from '../context/PlatformContext.tsx';
import {
  db,
  deleteCurrentAccount,
  handleFirestoreError,
  logoutUser,
  OperationType,
  sendResetEmail,
} from '../lib/firebase.ts';
import { formatLocalizedDate } from '../lib/i18n.ts';
import { SeoHead } from '../components/PlatformUI.tsx';
import type { Listing } from '../types/index.ts';

type DashboardTab =
  | 'overview'
  | 'profile'
  | 'submissions'
  | 'favorites'
  | 'downloads'
  | 'notifications'
  | 'security';

export function UserDashboardPage() {
  const {
    user,
    publicProfile,
    role,
    isAdmin,
    listings,
    favorites,
    downloadHistory,
    notifications,
    language,
    updateMyProfile,
    markNotificationRead,
    markAllNotificationsRead,
    refreshCatalog,
    notifyToast,
  } = usePlatform();
  const navigate = useNavigate();

  const [tab, setTab] = useState<DashboardTab>('overview');
  const [displayName, setDisplayName] = useState(publicProfile?.displayName || '');
  const [username, setUsername] = useState(publicProfile?.username || '');
  const [bio, setBio] = useState(publicProfile?.bio || '');
  const [location, setLocation] = useState(publicProfile?.location || '');
  const [website, setWebsite] = useState(publicProfile?.website || '');
  const [githubUrl, setGithubUrl] = useState(publicProfile?.githubUrl || '');

  // New release modal for owned listing
  const [releaseListing, setReleaseListing] = useState<Listing | null>(null);
  const [relVersion, setRelVersion] = useState('');
  const [relPlatform, setRelPlatform] = useState('Windows');
  const [relUrl, setRelUrl] = useState('');
  const [relSha, setRelSha] = useState('');
  const [relNotes, setRelNotes] = useState('');

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <SeoHead title="Dashboard" noIndex />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Sign in to access your dashboard
        </h1>
        <Link
          to="/auth"
          className="inline-block px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const myListings = listings.filter((l) => l.ownerId === user.uid);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    await updateMyProfile({
      displayName,
      username,
      bio,
      location,
      website,
      githubUrl,
    });
  };

  const handleDeleteListing = async (item: Listing) => {
    try {
      await deleteDoc(doc(db, 'listings', item.id));
      await refreshCatalog();
      notifyToast(`Removed ${item.name}.`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `listings/${item.id}`);
    }
  };

  const handlePublishRelease = async (e: FormEvent) => {
    e.preventDefault();
    if (!releaseListing || !relVersion.trim()) return;
    const relId = `rel_${Date.now().toString(36)}`;
    try {
      await setDoc(doc(db, 'listings', releaseListing.id, 'releases', relId), {
        id: relId,
        ownerId: user.uid,
        version: relVersion.trim().slice(0, 32),
        platform: relPlatform,
        downloadMethod: relUrl.includes('github.com') ? 'github' : 'external',
        downloadUrl: relUrl.trim(),
        checksumSha256: relSha.trim(),
        notes: relNotes.trim(),
        scanState: 'not_required',
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'listings', releaseListing.id), {
        latestVersion: relVersion.trim().slice(0, 32),
        changelog: relNotes.trim() || releaseListing.changelog || '',
        checksumSha256: relSha.trim() || releaseListing.checksumSha256 || '',
        updatedAt: serverTimestamp(),
      });
      setReleaseListing(null);
      setRelVersion('');
      setRelNotes('');
      await refreshCatalog();
      notifyToast('New release published.', 'success');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `listings/${releaseListing.id}/releases/${relId}`
      );
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate('/');
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteDoc(doc(db, 'users', user.uid)).catch(() => {});
      await deleteDoc(doc(db, 'publicProfiles', user.uid)).catch(() => {});
      await deleteCurrentAccount();
      notifyToast('Account deleted.', 'info');
      navigate('/');
    } catch (err) {
      notifyToast(
        err instanceof Error
          ? err.message
          : 'Please sign in again before deleting your account.',
        'error'
      );
    }
  };

  const navItems: { id: DashboardTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'submissions', label: 'Developer Center', icon: Package },
    { id: 'favorites', label: 'Favorites & Wishlist', icon: Bookmark },
    { id: 'downloads', label: 'Download History', icon: Download },
    { id: 'notifications', label: `Notifications (${unreadCount})`, icon: Bell },
    { id: 'security', label: 'Account & Security', icon: Shield },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SeoHead title="Dashboard" noIndex />
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-68 shrink-0 space-y-2">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-4 space-y-4 shadow-sm">
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                {publicProfile?.displayName || user.displayName || 'Developer'}
              </p>
              <p className="text-xs text-blue-700 dark:text-cyan-400 font-medium capitalize mt-0.5">
                {role.replace('_', ' ')} Account
              </p>
            </div>
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition-colors ${
                      tab === item.id
                        ? 'bg-blue-700 text-white shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/30"
                >
                  <Shield className="w-4 h-4" />
                  Admin Studio
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="rounded-2xl ft-tech-grid bg-[#071124] border border-cyan-500/20 p-6 sm:p-8 text-white flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                    Creator &amp; Community Workspace
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-1">
                    Welcome back, {publicProfile?.displayName || user.displayName || 'Developer'}
                  </h1>
                </div>
                <Link
                  to="/submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-bold shadow-md hover:brightness-110 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  Submit New Tool
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-5">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Published Listings</span>
                  <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {myListings.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-5">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Saved Favorites</span>
                  <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {favorites.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-5">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Recorded Downloads</span>
                  <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {downloadHistory.length}
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Public Developer Profile
                </h2>
                {publicProfile?.username && (
                  <Link
                    to={`/u/${publicProfile.username}`}
                    className="text-xs font-semibold text-sky-600 hover:underline"
                  >
                    View Public Profile
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-medium mb-1">Display Name</label>
                  <input
                    id="prof-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prof-user" className="block text-xs font-medium mb-1">Username</label>
                  <input
                    id="prof-user"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="prof-loc" className="block text-xs font-medium mb-1">Location</label>
                  <input
                    id="prof-loc"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prof-web" className="block text-xs font-medium mb-1">Website</label>
                  <input
                    id="prof-web"
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="prof-gh" className="block text-xs font-medium mb-1">GitHub URL</label>
                <input
                  id="prof-gh"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-bio" className="block text-xs font-medium mb-1">Biography</label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
              >
                Save Profile
              </button>
            </form>
          )}

          {tab === 'submissions' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  My Submissions & Releases
                </h2>
                <Link
                  to="/submit"
                  className="px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold"
                >
                  Publish New
                </Link>
              </div>
              {myListings.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  You have not published any tools, software, or projects yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {myListings.map((item) => (
                    <div key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <Link
                          to={`/tool/${item.slug}`}
                          className="font-semibold text-sm text-slate-900 dark:text-white hover:underline"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          v{item.latestVersion || '1.0'} · Status: {item.status} · {item.downloadCount} downloads
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReleaseListing(item)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                        >
                          Add Release
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteListing(item)}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'favorites' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Favorites & Wishlist
              </h2>
              {favorites.length === 0 ? (
                <p className="text-sm text-slate-500">No saved tools yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {favorites.map((fav) => (
                    <div key={`${fav.listingId}-${fav.listType}`} className="py-3 flex items-center justify-between text-sm">
                      <Link to={`/tool/${fav.listingSlug || fav.listingId}`} className="font-medium text-sky-600 hover:underline">
                        {fav.listingName || fav.listingId}
                      </Link>
                      <span className="text-xs text-slate-500 capitalize">{fav.listType}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'downloads' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Download History
              </h2>
              {downloadHistory.length === 0 ? (
                <p className="text-sm text-slate-500">No recorded downloads yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {downloadHistory.map((dl) => (
                    <div key={dl.id} className="py-3 flex items-center justify-between">
                      <div>
                        <Link to={`/tool/${dl.listingSlug || dl.listingId}`} className="text-sm font-medium text-slate-900 dark:text-white hover:underline">
                          {dl.listingName}
                        </Link>
                        <p className="text-slate-500">v{dl.version} · {dl.platform}</p>
                      </div>
                      <span className="text-slate-400 tabular-nums">
                        {formatLocalizedDate(dl.downloadedAt, language)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'notifications' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-semibold text-sky-600 hover:underline"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-500">No notifications yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-3 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {n.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          {n.message}
                        </p>
                      </div>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className="text-xs text-sky-600 hover:underline shrink-0"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'security' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Account & Security Settings
              </h2>
              <div className="space-y-2 text-sm">
                <p>
                  Email: <strong className="font-mono">{user.email}</strong>
                </p>
                <p>
                  Verification Status:{' '}
                  <strong>{user.emailVerified ? 'Verified' : 'Unverified'}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {user.email && (
                  <button
                    type="button"
                    onClick={() =>
                      sendResetEmail(user.email!).then(() =>
                        notifyToast('Password reset email dispatched.', 'success')
                      )
                    }
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    Send Password Reset Email
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                >
                  Delete My Account
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add Release Modal */}
      {releaseListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handlePublishRelease}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold">
              Publish New Version — {releaseListing.name}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rel-ver" className="block text-xs font-medium mb-1">Version *</label>
                <input
                  id="rel-ver"
                  type="text"
                  required
                  value={relVersion}
                  onChange={(e) => setRelVersion(e.target.value)}
                  placeholder="1.2.0"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
                />
              </div>
              <div>
                <label htmlFor="rel-plat" className="block text-xs font-medium mb-1">Platform</label>
                <select
                  id="rel-plat"
                  value={relPlatform}
                  onChange={(e) => setRelPlatform(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                >
                  <option value="Windows">Windows</option>
                  <option value="Linux">Linux</option>
                  <option value="macOS">macOS</option>
                  <option value="Android">Android</option>
                  <option value="Web">Web</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="rel-url" className="block text-xs font-medium mb-1">Download / GitHub Release URL</label>
              <input
                id="rel-url"
                type="url"
                required
                value={relUrl}
                onChange={(e) => setRelUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rel-sha" className="block text-xs font-medium mb-1">SHA-256 Checksum</label>
              <input
                id="rel-sha"
                type="text"
                value={relSha}
                onChange={(e) => setRelSha(e.target.value)}
                placeholder="Optional 64-char hex checksum"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="rel-notes" className="block text-xs font-medium mb-1">Release Notes</label>
              <textarea
                id="rel-notes"
                rows={3}
                value={relNotes}
                onChange={(e) => setRelNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReleaseListing(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold"
              >
                Publish Release
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
