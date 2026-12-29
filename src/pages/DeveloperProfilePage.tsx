import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { ExternalLink, Github, MapPin } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import { db } from '../lib/firebase.ts';
import { ListingCard } from '../components/ListingCard.tsx';
import { SeoHead } from '../components/PlatformUI.tsx';
import type { PublicProfile } from '../types/index.ts';

export function DeveloperProfilePage() {
  const { username } = useParams();
  const { listings } = usePlatform();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const snap = await getDocs(
          query(collection(db, 'publicProfiles'), where('username', '==', username), limit(1))
        );
        if (!active) return;
        if (!snap.empty) {
          setProfile(snap.docs[0].data() as PublicProfile);
        }
      } catch {
        // fallback if local curator
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [username]);

  const devListings = listings.filter(
    (l) =>
      l.status === 'published' &&
      (l.ownerUsername === username || l.ownerId === username || (profile && l.ownerId === profile.uid))
  );

  const displayName = profile?.displayName || devListings[0]?.ownerName || username || 'Developer';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SeoHead title={displayName} />

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col sm:flex-row items-start justify-between gap-6">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            {displayName}
          </h1>
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
            @{profile?.username || username}
          </p>
          {profile?.bio && (
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl pt-1">
              {profile.bio}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-500 dark:text-slate-400">
            {profile?.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {profile.location}
              </span>
            )}
            {profile?.website && (
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sky-600 hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Website
              </a>
            )}
            {profile?.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sky-600 hover:underline"
              >
                <Github className="w-3.5 h-3.5" /> GitHub
              </a>
            )}
          </div>
        </div>

        <div className="text-right tabular-nums">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">Published Projects</span>
          <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {devListings.length}
          </span>
        </div>
      </div>

      {loading && devListings.length === 0 ? (
        <p className="text-sm text-slate-500">Loading developer contributions...</p>
      ) : devListings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No public listings found for this contributor yet.
          </p>
          <Link to="/explore" className="text-sm font-semibold text-sky-600 hover:underline">
            Browse Directory
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {devListings.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      )}
    </div>
  );
}
