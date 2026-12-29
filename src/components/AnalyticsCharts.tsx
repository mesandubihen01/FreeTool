import { useState } from 'react';
import type { Category, Listing } from '../types/index.ts';

interface ChartSegment {
  label: string;
  count: number;
  color: string;
}

export function CatalogDistributionChart({
  listings,
  categories,
}: {
  listings: Listing[];
  categories: Category[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const typeSegments: ChartSegment[] = [
    { label: 'AI Tools', count: listings.filter((l) => l.type === 'ai_tool').length, color: '#06B6D4' },
    { label: 'Software', count: listings.filter((l) => l.type === 'software').length, color: '#1D4ED8' },
    { label: 'Applications', count: listings.filter((l) => l.type === 'application').length, color: '#F97316' },
    { label: 'Web Apps', count: listings.filter((l) => l.type === 'web_app').length, color: '#10B981' },
    { label: 'Open Source', count: listings.filter((l) => l.type === 'open_source').length, color: '#6366F1' },
  ];

  const maxTypeCount = Math.max(1, ...typeSegments.map((s) => s.count));
  const totalCount = Math.max(1, listings.length);

  const topCategories = categories
    .filter((c) => c.enabled && !c.parentId)
    .map((cat) => ({
      name: cat.nameEn,
      count: listings.filter((l) => l.categoryId === cat.id).length,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Type Breakdown Interactive SVG Bar Chart */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Catalog Composition by Type
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live distribution across {listings.length} verified records
            </p>
          </div>
          {hoveredIdx !== null && typeSegments[hoveredIdx] && (
            <span className="text-xs font-mono font-semibold text-blue-700 dark:text-cyan-400 tabular-nums">
              {typeSegments[hoveredIdx].label}: {typeSegments[hoveredIdx].count} (
              {Math.round((typeSegments[hoveredIdx].count / totalCount) * 100)}%)
            </span>
          )}
        </div>

        <svg
          viewBox="0 0 420 175"
          role="img"
          aria-label="Bar chart of catalog listings by type"
          className="w-full h-44 overflow-visible"
        >
          {typeSegments.map((seg, idx) => {
            const barWidth = 46;
            const gap = 34;
            const x = 18 + idx * (barWidth + gap);
            const maxH = 120;
            const barH = Math.max(seg.count > 0 ? 12 : 4, Math.round((seg.count / maxTypeCount) * maxH));
            const y = 136 - barH;
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={seg.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={16}
                  width={barWidth}
                  height={maxH}
                  rx={8}
                  fill="currentColor"
                  className="text-slate-100 dark:text-slate-800/70"
                />
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx={8}
                  fill={seg.color}
                  opacity={hoveredIdx === null || isHovered ? 1 : 0.45}
                />
                <text
                  x={x + barWidth / 2}
                  y={y - 6}
                  textAnchor="middle"
                  className="fill-slate-700 dark:fill-slate-200 text-[11px] font-mono font-bold"
                >
                  {seg.count}
                </text>
                <text
                  x={x + barWidth / 2}
                  y={158}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px] font-medium"
                >
                  {seg.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Category Coverage Horizontal Meter */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 space-y-5">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Active Category Coverage
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Categories with published software and AI tools
          </p>
        </div>

        {topCategories.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-8">
            No published category records available yet.
          </p>
        ) : (
          <div className="space-y-3">
            {topCategories.map((cat) => {
              const pct = Math.round((cat.count / totalCount) * 100);
              return (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-200 truncate pr-2">
                      {cat.name}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {cat.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-300"
                      style={{ width: `${Math.max(8, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
