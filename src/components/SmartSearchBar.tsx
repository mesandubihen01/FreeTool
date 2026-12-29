import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Clock, Folder, Loader2, Search, Sparkles, Trash2 } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import {
  buildSearchSuggestions,
  clearRecentSearches,
  loadRecentSearches,
  recordRecentSearch,
} from '../lib/searchSuggest.ts';

interface SmartSearchBarProps {
  initialValue?: string;
  placeholder?: string;
  actionLabel?: string;
  onSearchSubmit?: (query: string) => void;
  variant?: 'hero' | 'compact';
}

export function SmartSearchBar({
  initialValue = '',
  placeholder,
  actionLabel,
  onSearchSubmit,
  variant = 'hero',
}: SmartSearchBarProps) {
  const { listings, categories, language, t } = usePlatform();
  const navigate = useNavigate();

  const [query, setQuery] = useState(initialValue);
  const [debouncedQuery, setDebouncedQuery] = useState(initialValue);
  const [isTyping, setIsTyping] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());

  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery(initialValue);
    setDebouncedQuery(initialValue);
  }, [initialValue]);

  useEffect(() => {
    if (query === debouncedQuery) {
      setIsTyping(false);
      return;
    }
    setIsTyping(true);
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
      setIsTyping(false);
    }, 110);
    return () => window.clearTimeout(timer);
  }, [query, debouncedQuery]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const suggestions = useMemo(
    () => buildSearchSuggestions(debouncedQuery, listings, categories, language, 8),
    [debouncedQuery, listings, categories, language]
  );

  const commitQuerySearch = (rawQuery: string) => {
    const clean = rawQuery.trim();
    if (clean) {
      setRecentSearches((prev) => recordRecentSearch(clean, prev));
    }
    setOpen(false);
    setActiveIndex(-1);
    if (onSearchSubmit) {
      onSearchSubmit(clean);
    } else {
      navigate(clean ? `/search?q=${encodeURIComponent(clean)}` : '/explore');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      setOpen(false);
      navigate(suggestions[activeIndex].to);
      return;
    }
    commitQuerySearch(query);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const hasQuery = debouncedQuery.trim().length > 0;
    const total = hasQuery ? suggestions.length : recentSearches.length;

    if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      return;
    }

    if (total === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % total);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? total - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      if (hasQuery && suggestions[activeIndex]) {
        setOpen(false);
        navigate(suggestions[activeIndex].to);
      } else if (!hasQuery && recentSearches[activeIndex]) {
        setQuery(recentSearches[activeIndex]);
        commitQuerySearch(recentSearches[activeIndex]);
      }
    }
  };

  const showDropdown = open && (query.trim().length > 0 || recentSearches.length > 0);
  const inputId = variant === 'hero' ? 'home-search' : 'directory-search';

  return (
    <div ref={wrapperRef} className="relative">
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <label htmlFor={inputId} className="sr-only">
          {placeholder || t('hero.searchPlaceholder')}
        </label>
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id={inputId}
            type="search"
            role="combobox"
            aria-expanded={showDropdown}
            aria-autocomplete="list"
            aria-controls={`${inputId}-listbox`}
            value={query}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            placeholder={placeholder || t('hero.searchPlaceholder')}
            className={`w-full pl-12 pr-10 rounded-xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#060B17] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-cyan-400 ${
              variant === 'hero' ? 'py-3.5 text-sm sm:text-base' : 'py-2.5 text-sm'
            }`}
          />
          {isTyping && (
            <Loader2
              aria-hidden="true"
              className="w-4 h-4 text-cyan-500 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2"
            />
          )}
        </div>
        {variant === 'hero' && (
          <button
            type="submit"
            className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-600 hover:brightness-110 text-white text-sm font-semibold shadow-md shadow-blue-700/20 transition-all whitespace-nowrap shrink-0"
          >
            {actionLabel || t('hero.searchAction')}
          </button>
        )}
      </form>

      {showDropdown && (
        <div
          id={`${inputId}-listbox`}
          role="listbox"
          className="absolute left-0 right-0 mt-2 z-50 rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#0B1221] shadow-2xl shadow-slate-950/20 overflow-hidden"
        >
          {query.trim().length > 0 ? (
            suggestions.length > 0 ? (
              <div className="p-2 space-y-1">
                <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Matching Tools &amp; Categories
                </p>
                {suggestions.map((item, idx) => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={activeIndex === idx}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setOpen(false);
                      navigate(item.to);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                      activeIndex === idx
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-cyan-300'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-900 flex items-center justify-center shrink-0 text-blue-700 dark:text-cyan-400">
                        {item.kind === 'category' ? (
                          <Folder className="w-4 h-4" />
                        ) : (
                          <Sparkles className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {item.label}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.badge && (
                        <span className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                          {item.badge}
                        </span>
                      )}
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-5 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No direct matches for &ldquo;{query.trim()}&rdquo;.
                </p>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commitQuerySearch(query);
                  }}
                  className="text-xs font-semibold text-blue-700 dark:text-cyan-400 hover:underline"
                >
                  Search full directory instead
                </button>
              </div>
            )
          ) : (
            <div className="p-2 space-y-1">
              <div className="flex items-center justify-between px-3 py-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Recent Searches
                </span>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setRecentSearches(clearRecentSearches());
                  }}
                  className="text-[11px] text-slate-500 hover:text-rose-500 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              </div>
              {recentSearches.map((term, idx) => (
                <button
                  key={term}
                  type="button"
                  role="option"
                  aria-selected={activeIndex === idx}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setQuery(term);
                    commitQuerySearch(term);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-sm transition-colors ${
                    activeIndex === idx
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-cyan-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/70'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{term}</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
