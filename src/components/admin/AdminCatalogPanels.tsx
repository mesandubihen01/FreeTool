import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import type {
  ModeratedCommentItem,
  ModeratedReviewItem,
} from '../../context/PlatformContext.tsx';
import type { Listing, ListingStatus, ListingType } from '../../types/index.ts';

interface CatalogTableProps {
  title: string;
  subtitle: string;
  items: Listing[];
  emptyMessage: string;
  addLabel: string;
  defaultType: ListingType;
  showPurgeApps?: boolean;
  onPurgeApps?: () => void;
  onAddNew: (type: ListingType) => void;
  onEdit: (item: Listing) => void;
  onToggleField: (id: string, field: 'isFeatured' | 'isSponsored', value: boolean) => void;
  onChangeStatus: (id: string, status: ListingStatus) => void;
  onRequestDelete: (item: Listing) => void;
}

export function AdminCatalogTable({
  title,
  subtitle,
  items,
  emptyMessage,
  addLabel,
  defaultType,
  showPurgeApps,
  onPurgeApps,
  onAddNew,
  onEdit,
  onToggleField,
  onChangeStatus,
  onRequestDelete,
}: CatalogTableProps) {
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filtered = items.filter((item) => {
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const q = searchText.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.categoryId.toLowerCase().includes(q) ||
      (item.ownerName || '').toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {showPurgeApps && onPurgeApps && (
            <button
              type="button"
              onClick={onPurgeApps}
              className="px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              Purge Legacy App Records
            </button>
          )}
          <button
            type="button"
            onClick={() => onAddNew(defaultType)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{addLabel}</span>
          </button>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, category, or maintainer..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="hidden">Hidden</option>
          <option value="flagged">Flagged</option>
          <option value="draft">Draft</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {paged.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{emptyMessage}</p>
          <button
            type="button"
            onClick={() => onAddNew(defaultType)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-600"
          >
            <Plus className="w-4 h-4" />
            <span>{addLabel}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Data Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4 font-semibold">Name & Version</th>
                  <th className="py-3 pr-4 font-semibold">Category</th>
                  <th className="py-3 pr-4 font-semibold">Visibility</th>
                  <th className="py-3 pr-4 font-semibold">Featured</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {paged.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <td className="py-3 pr-4">
                      <Link
                        to={`/tool/${item.slug}`}
                        className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-cyan-400"
                      >
                        {item.name}
                      </Link>
                      <p className="text-[11px] text-slate-500 font-mono">
                        v{item.latestVersion || '1.0'} · {item.platforms.join(', ')}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {item.categoryId}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`font-semibold ${
                          item.status === 'published'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.status === 'hidden'
                            ? 'text-slate-500'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => onToggleField(item.id, 'isFeatured', !item.isFeatured)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                          item.isFeatured
                            ? 'bg-orange-500 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        {item.isFeatured ? 'Featured' : 'Standard'}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          title="Edit details, screenshots, versions, links"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeStatus(item.id, item.status === 'hidden' ? 'published' : 'hidden')
                          }
                          title={item.status === 'hidden' ? 'Restore listing' : 'Hide listing'}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {item.status === 'hidden' ? (
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(item)}
                          title="Delete listing permanently"
                          className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Alternatives */}
          <div className="md:hidden space-y-3">
            {paged.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{item.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.categoryId} · {item.status} · v{item.latestVersion || '1.0'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleField(item.id, 'isFeatured', !item.isFeatured)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold ${
                      item.isFeatured ? 'bg-orange-500 text-white' : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  >
                    {item.isFeatured ? 'Featured' : 'Feature'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeStatus(item.id, item.status === 'hidden' ? 'published' : 'hidden')
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    {item.status === 'hidden' ? 'Restore' : 'Hide'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDelete(item)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
              <span>
                Page {page} of {totalPages} ({filtered.length} records)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function AdminDownloadsPanel({ listings }: { listings: Listing[] }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Download className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
          Downloads & Release Verification
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Active release endpoints, SHA-256 verification status, and authentic recorded download counts.
        </p>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {listings.map((item) => (
          <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                {item.name} <span className="font-mono text-slate-500">v{item.latestVersion || '1.0'}</span>
              </p>
              <p className="text-[11px] text-slate-500 font-mono truncate max-w-xl">
                SHA-256: {item.checksumSha256 || 'Not supplied'}
              </p>
            </div>
            <div className="flex items-center gap-4 tabular-nums">
              <span>{item.downloadCount} recorded downloads</span>
              {item.downloadUrl && (
                <a
                  href={item.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-cyan-400 font-semibold hover:underline"
                >
                  Release URL
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminReviewsPanel({
  reviews,
  onToggleStatus,
  onDelete,
}: {
  reviews: ModeratedReviewItem[];
  onToggleStatus: (rev: ModeratedReviewItem) => void;
  onDelete: (rev: ModeratedReviewItem) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Star className="w-5 h-5 text-amber-500" />
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Reviews Moderation ({reviews.length})
        </h2>
      </div>
      {reviews.length === 0 ? (
        <p className="text-xs text-slate-500">No user reviews recorded across catalog listings yet.</p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {reviews.map((r) => (
            <div key={`${r.listingId}-${r.userId}`} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {r.listingName} · {r.rating}/5 ★ by {r.displayName} ({r.status})
                </p>
                <p className="text-slate-600 dark:text-slate-300">{r.body}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleStatus(r)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  {r.status === 'hidden' ? 'Restore' : 'Hide'}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(r)}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminCommentsPanel({
  comments,
  onToggleStatus,
  onDelete,
}: {
  comments: ModeratedCommentItem[];
  onToggleStatus: (com: ModeratedCommentItem) => void;
  onDelete: (com: ModeratedCommentItem) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Comments Moderation ({comments.length})
        </h2>
      </div>
      {comments.length === 0 ? (
        <p className="text-xs text-slate-500">No discussion comments posted yet.</p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {comments.map((c) => (
            <div key={`${c.listingId}-${c.id}`} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {c.listingName} · {c.displayName} ({c.status})
                </p>
                <p className="text-slate-600 dark:text-slate-300">{c.body}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleStatus(c)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  {c.status === 'hidden' ? 'Restore' : 'Hide'}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(c)}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminSubmissionsBanner({
  submissions,
  onApprove,
  onReject,
  onEdit,
}: {
  submissions: Listing[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onEdit: (item: Listing) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-4">
      <div className="flex items-center gap-2">
        <FileText className="w-5 h-5 text-orange-500" />
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Submissions Queue ({submissions.length})
        </h2>
      </div>
      {submissions.length === 0 ? (
        <p className="text-xs text-slate-500">
          All submitted listings are currently reviewed. Flagged or draft submissions appear here automatically.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {submissions.map((item) => (
            <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  {item.name} ({item.type} · {item.status})
                </p>
                <p className="text-slate-500">{item.moderationNote || item.shortDesc}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  Inspect
                </button>
                <button
                  type="button"
                  onClick={() => onApprove(item.id)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                >
                  Approve & Publish
                </button>
                <button
                  type="button"
                  onClick={() => onReject(item.id)}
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
  );
}
