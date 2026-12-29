import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { usePlatform } from '../context/PlatformContext.tsx';
import { db } from '../lib/firebase.ts';
import { ListingCard } from '../components/ListingCard.tsx';
import { SeoHead } from '../components/PlatformUI.tsx';
import { defaultSearchAdapter } from '../lib/search.ts';
import type { PublicProfile } from '../types/index.ts';

export function CommunityPage() {
  const { listings } = usePlatform();
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);

  useEffect(() => {
    getDocs(query(collection(db, 'publicProfiles'), limit(12)))
      .then((snap) => {
        if (!snap.empty) {
          setProfiles(snap.docs.map((d) => d.data() as PublicProfile));
        }
      })
      .catch(() => {});
  }, []);

  const recentlyUpdated = defaultSearchAdapter.search(listings, {
    sortBy: 'latest',
    pageSize: 6,
  }).items;

  const topContributions = defaultSearchAdapter.search(listings, {
    sortBy: 'most_downloaded',
    pageSize: 3,
  }).items;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <SeoHead
        title="Developer Community"
        description="Connect with open-source builders, inspect recent project updates, and explore community contributions."
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            FREETOOL Developer Community
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Builders, open-source maintainers, and recent software updates across the platform.
          </p>
        </div>
        <Link
          to="/submit"
          className="px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 whitespace-nowrap"
        >
          Publish Contribution
        </Link>
      </div>

      {/* Popular Community Contributions */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Popular Community Contributions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {topContributions.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      </section>

      {/* Active Builders */}
      {profiles.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Community Contributors
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {profiles.map((prof) => (
              <Link
                key={prof.uid}
                to={`/u/${prof.username}`}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-500 transition-colors"
              >
                <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                  {prof.displayName}
                </p>
                <p className="text-xs font-mono text-slate-500 truncate">@{prof.username}</p>
                {prof.bio && (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {prof.bio}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recently Updated */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Recently Updated Projects
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentlyUpdated.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
